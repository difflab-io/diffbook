import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type PluginOption } from 'vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const appRoot = fileURLToPath(new URL('.', import.meta.url))
const monorepoUiEntry = path.resolve(appRoot, '../../libs/ui/src/index.ts')
const vendoredUiEntry = path.resolve(appRoot, 'vendor/ui/index.ts')
const diffbookUiEntry = existsSync(monorepoUiEntry) ? monorepoUiEntry : vendoredUiEntry

const config = defineConfig(async () => {
  const devtoolsPlugins: PluginOption[] = []
  if (process.env.NODE_ENV !== 'production') {
    try {
      const { devtools } = await import('@tanstack/devtools-vite')
      devtoolsPlugins.push(devtools())
    } catch {
      // Optional dev-only dependency not installed in standalone package mode.
    }
  }

  return {
    base: process.env.DIFFBOOK_BASE || '/',
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '#': fileURLToPath(new URL('./src', import.meta.url)),
        '@diffbook/ui': diffbookUiEntry,
        'virtual:diffbook/themes': fileURLToPath(new URL('./src/lib/ui-themes.ts', import.meta.url)),
        'virtual:diffbook/content': fileURLToPath(new URL('./src/lib/ui-content.ts', import.meta.url)),
        'virtual:diffbook/config': fileURLToPath(new URL('./src/lib/ui-config.ts', import.meta.url)),
      },
      tsconfigPaths: true,
    },
    optimizeDeps: {
      exclude: ['diffbook-core'],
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
    plugins: [...devtoolsPlugins, tailwindcss(), tanstackStart(), viteReact()],
  }
})

export default config
