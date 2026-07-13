import mdx from '@astrojs/mdx';
import type { AstroInlineConfig } from 'astro';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { DiffbookConfig } from '../config/schema.js';
import { diffbook } from '../integration/index.js';
import { diffbookVirtual } from '../integration/virtual.js';

// diffbook-core's built root: dist/astro/driver.js -> package root is two levels up.
// The injected app lives at <pkgRoot>/app.
const HERE = dirname(fileURLToPath(import.meta.url));
export const CORE_APP_ROOT = resolve(HERE, '..', '..');
const APP_DIR = resolve(CORE_APP_ROOT, 'app');

export interface BuildInlineConfigOptions {
  readonly cwd: string;
  readonly config: DiffbookConfig;
  readonly mode: 'build' | 'dev';
  /** Pre-resolved absolute path to the component provider package root.
   *  The CLI resolves this from its own node_modules to bridge pnpm strict isolation. */
  readonly providerRoot?: string;
  /** Absolute path to the CLI package's node_modules so Vite can resolve svelte, @astrojs/svelte,
   *  and other CLI-owned deps that pnpm strict isolation hides from diffbook-core's root. */
  readonly callerNodeModules?: string;
  /** Extra Vite plugins injected by the CLI (e.g. @tailwindcss/vite). Kept out of
   *  diffbook-core's hard deps for the same reason @astrojs/svelte is injected from
   *  the CLI: the CLI owns the Tailwind + provider deps under pnpm strict isolation. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly vitePlugins?: any[];
  /** Extra absolute paths Vite's dev server is allowed to serve files from. Needed so
   *  the real provider .svelte island paths + user .diffbook/ overrides resolve. */
  readonly fsAllow?: readonly string[];
  /** Pre-resolved diffbook-themes package root (for absolute theme CSS @imports).
   *  The CLI resolves it from its own node_modules to bridge pnpm strict isolation. */
  readonly themesRoot?: string;
}

/**
 * Pure function: synthesize the AstroInlineConfig that drives an opaque build/dev.
 * configFile:false → no user astro.config; root = diffbook-core package; content is
 * loaded from the user's cwd via the diffbook integration + virtual modules.
 * _shared-contract.md §Programmatic Astro driver; astro-encapsulation.md.
 *
 * NOTE: `svelte()` is intentionally NOT imported here to keep diffbook-core free of a
 * hard @astrojs/svelte dependency; Phase 3 injects the svelte integration from the CLI
 * (which owns the provider) by merging it into `integrations`.
 */
export function buildInlineConfig({
  cwd,
  config,
  mode,
  providerRoot,
  callerNodeModules,
  vitePlugins = [],
  fsAllow = [],
  themesRoot,
}: BuildInlineConfigOptions): AstroInlineConfig {
  // Pass the docs directory to the content config via env var (the content config
  // runs before virtual modules are available, so we can't use a virtual import).
  const docsDir = resolve(cwd, config.docs);
  process.env.DIFFBOOK_DOCS_DIR = docsDir;

  // Ensure SSR chunks generated in the output dir can still resolve all packages.
  // Under pnpm, modules are only available from package-specific node_modules dirs.
  // Setting NODE_PATH lets the ESM loader find them from any cwd (e.g. the output dir).
  const extraPaths = [resolve(CORE_APP_ROOT, 'node_modules'), ...(callerNodeModules ? [callerNodeModules] : [])];
  const existingNodePath = process.env.NODE_PATH ?? '';
  process.env.NODE_PATH = [...extraPaths, ...existingNodePath.split(':').filter(Boolean)].join(':');
  // Refresh the CJS module path cache so NODE_PATH takes effect immediately.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Module = createRequire(import.meta.url)('node:module') as any;
  if (typeof Module._initPaths === 'function') Module._initPaths();

  return {
    configFile: false,
    root: CORE_APP_ROOT,
    srcDir: APP_DIR,
    outDir: resolve(cwd, 'dist'),
    // FIX 3 — serve the user's committed assets (.diffbook/public/{logo,favicon}.svg)
    // at `<base>/<name>`. publicDir differs from root/srcDir, so Astro accepts it.
    publicDir: resolve(cwd, '.diffbook', 'public'),
    cacheDir: resolve(cwd, '.diffbook', '.cache'),
    base: config.base,
    mode: mode === 'dev' ? 'development' : 'production',
    integrations: [mdx(), diffbook({ config, cwd, providerRoot, themesRoot })],
    markdown: {
      shikiConfig: {
        // Dual themes: light code blocks in light mode, dark in dark mode. Shiki
        // emits both palettes as CSS variables; globals.css activates the dark set
        // under `html.dark`.
        themes: {
          light: 'github-light',
          dark: 'github-dark',
        },
        wrap: true,
      },
    },
    vite: {
      // Ensure a SINGLE svelte instance across the SSR + client graphs so the browser
      // hydration path resolves svelte's client build (`hydrate()`), not the server build
      // (`lifecycle_function_unavailable: hydrate() is not available on the server`). Under
      // pnpm the provider's svelte can otherwise resolve to a second copy / wrong condition.
      resolve: { dedupe: ['svelte'] },
      // @lucide/svelte ships raw `.svelte` icon files; Node's ESM loader can't handle
      // that extension during SSR, so Vite must transform them (noExternal). Same for
      // bits-ui (used by the shadcn-svelte ui components).
      ssr: { noExternal: ['@lucide/svelte', 'bits-ui'] },
      plugins: [
        // CLI-injected plugins (e.g. @tailwindcss/vite). Placed first so Tailwind's
        // pipeline processes the virtual styles.css module. (FIX 1)
        ...vitePlugins,
        diffbookVirtual({ config, cwd, providerRoot, themesRoot }),
        // Dev-only: stub `/pagefind/pagefind.js` (only generated by a full build) so the
        // Search island loads without Vite import-analysis erroring in `dev`. In `build`
        // it stays external (rollupOptions.external below) → the real file at runtime.
        pagefindDevStub(),
        // When the CLI provides its node_modules path, inject a resolver plugin so Vite
        // can find svelte, @astrojs/svelte, and other CLI-owned deps that pnpm strict
        // isolation hides from diffbook-core's own root.
        ...(callerNodeModules ? [pnpmBridgePlugin(callerNodeModules)] : []),
      ],
      // FIX 4 — allow Vite's dev server to serve the real provider .svelte island files
      // and the user's .diffbook/ overrides (outside the Astro root).
      server: {
        fs: {
          allow: [
            // The user's project root — covers its node_modules/.pnpm store, where the
            // @astrojs/svelte hydration client + svelte runtime live. Without this the
            // island renderer-url 403s and components never hydrate. (Restores Vite's
            // default project-root allowance that an explicit `allow` array overrides.)
            cwd,
            CORE_APP_ROOT,
            resolve(cwd, '.diffbook'),
            ...(providerRoot ? [providerRoot] : []),
            ...fsAllow,
          ],
        },
      },
      build: {
        rollupOptions: {
          // /pagefind/pagefind.js is a runtime-only script injected by the Pagefind
          // post-build step. It does not exist at build time and must be external.
          external: ['/pagefind/pagefind.js'],
        },
      },
    },
  };
}

/**
 * Dev-only Vite plugin that resolves `/pagefind/pagefind.js` to a no-op stub. Pagefind's
 * runtime bundle is produced by the post-build indexing step and does not exist during
 * `dev`, so Vite's import-analysis would otherwise throw on the Search island's dynamic
 * import. In `build` this plugin is inactive (`apply:'serve'`) and the specifier stays
 * external (see rollupOptions.external) → the real file loads at runtime.
 */
function pagefindDevStub(): Plugin {
  const STUB = '\0diffbook:pagefind-stub';
  return {
    name: 'diffbook:pagefind-dev-stub',
    apply: 'serve',
    enforce: 'pre',
    resolveId(id) {
      return id === '/pagefind/pagefind.js' ? STUB : null;
    },
    load(id) {
      if (id !== STUB) return null;
      return [
        'export async function search() { return { results: [] }; }',
        'export async function options() {}',
        'export async function init() {}',
        'export async function destroy() {}',
        'export default { search, options, init, destroy };',
      ].join('\n');
    },
  };
}

/**
 * Tiny Vite plugin that bridges pnpm strict isolation by providing a fallback
 * resolution mechanism for bare-specifier imports that Vite cannot find from
 * the Astro root (diffbook-core). The CLI passes its own node_modules path
 * so packages like svelte and @astrojs/svelte can be resolved.
 */
function pnpmBridgePlugin(callerNodeModules: string): Plugin {
  // createRequire scoped to the caller's (CLI's) node_modules for fallback resolution.
  const callerRequire = createRequire(resolve(callerNodeModules, '_virtual.js'));

  return {
    name: 'diffbook:pnpm-bridge',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      // Only intercept bare specifiers (not relative/absolute paths or virtual modules).
      if (
        !source ||
        source.startsWith('.') ||
        source.startsWith('/') ||
        source.startsWith('\0') ||
        source.startsWith('virtual:')
      ) {
        return null;
      }
      // Let Vite's normal resolution run first.
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (resolved) return resolved;
      // Fallback: resolve from the CLI's node_modules.
      try {
        return { id: callerRequire.resolve(source) };
      } catch {
        return null;
      }
    },
  };
}
