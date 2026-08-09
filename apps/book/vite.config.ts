import { readdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { loadBookConfig, readRegistry } from 'diffbook-core'
import { defineConfig, normalizePath, type Plugin } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const require = createRequire(import.meta.url)
const appRoot = fileURLToPath(new URL('.', import.meta.url))
const uiRoot = path.dirname(require.resolve('diffbook-ui/package.json'))
const manimWebEntry = require.resolve('manim-web', { paths: [uiRoot] })
const MANIM_SCENES_MODULE = 'virtual:diffbook/manim-scenes'
const RESOLVED_MANIM_SCENES_MODULE = `\0${MANIM_SCENES_MODULE}`
const SCENE_EXTENSIONS = new Set(['.js', '.mjs', '.ts'])

async function filesIn(directory: string, recursive = false): Promise<string[]> {
  try {
    const entries = await readdir(directory, { withFileTypes: true })
    const files: string[] = []
    for (const entry of entries) {
      const entryPath = path.join(directory, entry.name)
      if (entry.isFile() && SCENE_EXTENSIONS.has(path.extname(entry.name))) files.push(entryPath)
      if (recursive && entry.isDirectory()) files.push(...(await filesIn(entryPath, true)))
    }
    return files
  } catch {
    return []
  }
}

async function legacyAnimationFiles(docsDirectory: string): Promise<string[]> {
  try {
    const entries = await readdir(docsDirectory, { withFileTypes: true, recursive: true })
    return entries
      .filter((entry) => entry.isFile() && entry.parentPath.endsWith(`${path.sep}_animations`))
      .map((entry) => path.join(entry.parentPath, entry.name))
      .filter((file) => SCENE_EXTENSIONS.has(path.extname(file)))
  } catch {
    return []
  }
}

/** Collect all Manim scene files for a single book root, keyed by scene name. */
async function scenesForRoot(root: string): Promise<Map<string, string>> {
  const scenes = new Map<string, string>()
  try {
    const config = await loadBookConfig(root)
    const docsDirectory = path.resolve(root, config.docs)
    const candidateFiles = [
      ...(await filesIn(path.join(root, '.diffbook', 'assets'))),
      ...(await filesIn(path.join(root, '.diffbook', 'public'))),
      ...(await filesIn(path.join(docsDirectory, '.assets'))),
      ...(await legacyAnimationFiles(docsDirectory)),
    ]
    for (const file of candidateFiles) {
      const name = path.basename(file, path.extname(file))
      if (!scenes.has(name)) scenes.set(name, file)
    }
  } catch {
    // Unreadable book (missing config, gone from disk) — contributes no scenes.
  }
  return scenes
}

function manimScenes(): Plugin {
  return {
    name: 'diffbook-manim-scenes',
    resolveId(id) {
      return id === MANIM_SCENES_MODULE ? RESOLVED_MANIM_SCENES_MODULE : undefined
    },
    async load(id) {
      if (id !== RESOLVED_MANIM_SCENES_MODULE) return undefined

      const scenes = new Map<string, string>()
      const root = process.env.DIFFBOOK_PROJECT_ROOT
      if (root) {
        // Project/static mode: a single book at a known root.
        for (const [name, file] of await scenesForRoot(root)) if (!scenes.has(name)) scenes.set(name, file)
      } else {
        // Registry (`up`) mode: no single root — scan every registered local book
        // so Manim scenes resolve for whichever book is being viewed.
        const registry = await readRegistry()
        for (const book of Object.values(registry.books)) {
          if (book.source.type !== 'local') continue
          for (const [name, file] of await scenesForRoot(book.source.root)) if (!scenes.has(name)) scenes.set(name, file)
        }
      }

      return `export const scenes = {\n${[...scenes]
        .map(([name, file]) => `  ${JSON.stringify(name)}: () => import(${JSON.stringify(normalizePath(file))}),`)
        .join('\n')}\n};`
    },
  }
}

const config = defineConfig({
  base: process.env.DIFFBOOK_BASE || '/',
  resolve: {
    alias: {
      'virtual:diffbook/themes': fileURLToPath(new URL('./src/lib/ui-themes.ts', import.meta.url)),
      'virtual:diffbook/content': fileURLToPath(new URL('./src/lib/ui-content.ts', import.meta.url)),
      'virtual:diffbook/config': fileURLToPath(new URL('./src/lib/ui-config.ts', import.meta.url)),
      'manim-web': manimWebEntry,
    },
    tsconfigPaths: true,
  },
  optimizeDeps: {
    // diffbook-ui and diffbook-core are workspace packages we actively edit and
    // rebuild during dev. Left in Vite's dependency pre-bundling, their `dist`
    // is frozen behind an immutable, `?v=<hash>`-cached prebundle that only
    // refreshes when the hash changes — so a rebuild appears to have "no effect"
    // until `.vite` is cleared. Excluding them serves their `dist` directly, so
    // rebuilds are picked up (and HMR-reflected) without a cache dance.
    exclude: ['diffbook-ui', 'diffbook-core'],
  },
  server: {
    // Accept both hostnames so the app is reachable at http://localhost:<port>
    // as well as http://127.0.0.1:<port>. Serving via `localhost` matters for
    // embeds like the YouTube IFrame API, whose origin check rejects raw-IP
    // http origins but trusts `localhost`. Without this, a `localhost` Host
    // header is rejected by Vite's DNS-rebinding guard and 500s.
    allowedHosts: ['localhost', '127.0.0.1'],
    ...(process.env.DIFFBOOK_PROJECT_ROOT
      ? { fs: { allow: [appRoot, path.resolve(process.env.DIFFBOOK_PROJECT_ROOT)] } }
      : {}),
  },
  plugins: [
    ...(process.env.NODE_ENV !== 'production' ? [devtools()] : []),
    manimScenes(),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})

export default config
