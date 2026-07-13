import { NodeContext } from '@effect/platform-node';
import { Effect } from 'effect';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import type { DiffbookConfig } from '../config/schema.js';
import type { SlotName } from '../contracts/index.js';
import { loadSiteData } from '../content/loader.js';
import { buildThemeStylesCss } from './theme.js';

export interface DiffbookVirtualOptions {
  readonly config: DiffbookConfig;
  readonly cwd: string;
  /** Pre-resolved absolute path to the component provider package root (e.g. diffbook-svelte).
   *  Required because the virtual plugin runs inside diffbook-core's Vite context, where
   *  pnpm strict isolation prevents resolving the provider as a bare specifier.
   *  The CLI resolves this from its own node_modules before calling the driver. */
  readonly providerRoot?: string;
  /** Pre-resolved absolute path to the diffbook-themes package root. Used to build
   *  absolute `@import` paths for theme CSS files in the virtual styles.css module,
   *  since bare `diffbook-themes/<name>.css` specifiers cannot be resolved from a
   *  \0-virtual CSS module (no importer directory) under pnpm strict isolation. */
  readonly themesRoot?: string;
}

const PREFIX = 'virtual:diffbook/';
const RESOLVED = '\0virtual:diffbook/';

// Absolute path to diffbook-core's `app` directory. This module lives at
// dist/integration/virtual.js -> package root is two levels up, then /app.
const HERE = dirname(fileURLToPath(import.meta.url));
const APP_DIR = resolve(HERE, '..', '..', 'app');
/** The Tailwind v4 entry (@import 'tailwindcss'; @theme inline; ...). */
const GLOBALS_CSS = resolve(APP_DIR, 'styles', 'globals.css');

/** Hardcoded fallback list of built-in theme names (when themesRoot is undefined). */
const BUILTIN_THEME_NAMES = [
  'default',
  'slate',
  'rose',
  'green',
  'graphite',
  'vitepress',
  'anthropic',
  'claude',
  'openai',
  'lambda',
  'anycloud',
  'supabase',
];

/** List `.css` basenames (without extension) in a directory, empty when it doesn't exist. */
function listCssNames(dir: string): string[] {
  try {
    return readdirSync(dir)
      .filter((f) => f.endsWith('.css'))
      .map((f) => f.slice(0, -'.css'.length));
  } catch {
    return [];
  }
}

/**
 * Compute the theme name list for the client: built-in theme CSS files from the
 * diffbook-themes package (or the hardcoded fallback) plus any `.diffbook/themes/*.css`
 * overrides, deduped, with `default` sorted first. `existsFn`/`listFn` are injectable
 * for testing.
 */
export function resolveThemeNames(
  cwd: string,
  themesRoot?: string,
  listFn: (dir: string) => string[] = listCssNames,
): string[] {
  const builtin = themesRoot ? listFn(resolve(themesRoot, 'src')) : [...BUILTIN_THEME_NAMES];
  const overrides = listFn(resolve(cwd, '.diffbook', 'themes'));
  const seen = new Set<string>();
  const names: string[] = [];
  for (const name of [...builtin, ...overrides]) {
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  }
  // `default` first, rest in discovered order.
  names.sort((a, b) => (a === 'default' ? -1 : b === 'default' ? 1 : 0));
  return names;
}

/** Overridable component slots (shared contract -- Core contracts SlotName). */
export const SLOTS: SlotName[] = ['Sidebar', 'Navbar', 'Hero', 'Card', 'TableOfContent', 'CodeBlock', 'Search'];

/** True when a name is a known overridable component slot. */
export function isSlot(name: string): name is SlotName {
  return (SLOTS as string[]).includes(name);
}

/**
 * Resolve the absolute path to a component .svelte file from the configured provider.
 * Prefers the pre-resolved providerRoot when available (required under pnpm strict isolation).
 * Falls back to createRequire as a best-effort for non-workspace or published-package scenarios.
 */
function resolveProviderComponent(provider: string, name: string, providerRoot?: string): string {
  if (providerRoot) {
    return resolve(providerRoot, 'src', `${name}.svelte`);
  }
  // Fallback: try createRequire from this module (works when provider is in our node_modules).
  const require = createRequire(import.meta.url);
  const pkgJsonPath = require.resolve(`${provider}/package.json`);
  const pkgRoot = dirname(pkgJsonPath);
  return resolve(pkgRoot, 'src', `${name}.svelte`);
}

/**
 * Resolve a component slot to the user's override if present, else the
 * configured provider's component. `existsFn` is injectable for testing.
 * Returns an ABSOLUTE path suitable for a re-export module.
 */
export function resolveComponent(
  name: SlotName,
  cwd: string,
  provider: string = 'diffbook-svelte',
  existsFn: (p: string) => boolean = existsSync,
  providerRoot?: string,
): string {
  const userPath = resolve(cwd, '.diffbook', 'components', `${name}.svelte`);
  if (existsFn(userPath)) return userPath;
  return resolveProviderComponent(provider, name, providerRoot);
}

export function diffbookVirtual({ config, cwd, providerRoot, themesRoot }: DiffbookVirtualOptions): Plugin {
  const docsDir = resolve(cwd, config.docs);
  const yamlPath = resolve(cwd, 'diffbook.yaml');
  const diffbookDir = resolve(cwd, '.diffbook');
  const cacheDir = resolve(diffbookDir, '.cache');
  const cacheCssPath = resolve(cacheDir, 'diffbook.css');

  // Compose + write the generated theme/tailwind stylesheet to a REAL file on disk.
  // A real file (not a \0-virtual module) is required so Tailwind's `@source` globs resolve
  // and Astro injects the stylesheet into <head>. Written once in buildStart and again on
  // watched changes (HMR). Kept out of resolveId so resolution stays a pure, side-effect-free
  // path lookup (testable without a filesystem).
  const writeThemeCss = (): void => {
    const sourceDirs = [APP_DIR, ...(providerRoot ? [resolve(providerRoot, 'src')] : [])];
    const css = buildThemeStylesCss(config, cwd, GLOBALS_CSS, sourceDirs, themesRoot);
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(cacheCssPath, css, 'utf-8');
  };

  return {
    name: 'diffbook:virtual',
    // Generate the real theme CSS file before any module loads (dev server start / build).
    buildStart() {
      writeThemeCss();
    },
    // HMR: content/nav/pages + the generated theme CSS are computed once from the
    // filesystem, so Vite has no dependency edge to the user's docs / diffbook.yaml /
    // .diffbook overrides. Watch them and, on change, invalidate the derived virtual
    // modules (their `load` re-reads the fs) + full-reload the page. Edits to component
    // .svelte / doc .md bodies already HMR natively (they're real modules in the graph).
    configureServer(server) {
      server.watcher.add([docsDir, yamlPath, diffbookDir]);
      const derivedIds = [`${RESOLVED}content`, `${RESOLVED}pages`, `${RESOLVED}config`, `${RESOLVED}themes`];
      const isWatched = (f: string): boolean =>
        f === yamlPath ||
        f === docsDir ||
        f.startsWith(docsDir + sep) ||
        // .diffbook overrides (components/themes/public) — but NOT the generated .cache
        // dir, or writing diffbook.css would retrigger the watcher in a loop.
        (f.startsWith(diffbookDir + sep) && !f.startsWith(cacheDir + sep));
      const onChange = (file: string): void => {
        if (!isWatched(file)) return;
        writeThemeCss(); // regenerate theme CSS (theme selection / .diffbook overrides / styles)
        for (const id of [...derivedIds, cacheCssPath]) {
          const mod = server.moduleGraph.getModuleById(id);
          if (mod) server.moduleGraph.invalidateModule(mod);
        }
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
      server.watcher.on('change', onChange);
    },
    resolveId(id) {
      if (id === `${PREFIX}config`) return `${RESOLVED}config`;
      if (id === `${PREFIX}content`) return `${RESOLVED}content`;
      if (id === `${PREFIX}pages`) return `${RESOLVED}pages`;
      if (id === `${PREFIX}themes`) return `${RESOLVED}themes`;
      // The theme/tailwind stylesheet. Resolve to a REAL generated CSS file on disk
      // (NOT a \0-virtual module) for two reasons: (1) Tailwind's `@source` globs only
      // resolve against a real base directory, and (2) Astro only injects real CSS
      // imports into the page <head>. The file composes globals.css (tailwind entry) +
      // the selected theme tokens + config.styles, with @source globs at the provider
      // components so utilities emit. (Fixes unstyled dev/build output.)
      if (id === `${PREFIX}styles.css`) {
        // Pure — return the real generated CSS file path. The file itself is written in
        // buildStart (and regenerated on HMR), so resolution does no filesystem I/O.
        return cacheCssPath;
      }
      if (id.startsWith(`${PREFIX}components/`)) {
        // FIX 4 — resolve component slots to their REAL absolute .svelte file path
        // (override in .diffbook/components else provider src/) so @astrojs/svelte
        // compiles them as normal client-loadable islands. A \0-virtual id cannot be
        // fetched by the browser during hydration.
        const name = id.slice(`${PREFIX}components/`.length);
        if (!isSlot(name)) {
          throw new Error(`diffbook: unknown component slot "${name}"`);
        }
        return resolveComponent(name, cwd, config.componentProvider, existsSync, providerRoot);
      }
      return null;
    },
    async load(id) {
      if (id === `${RESOLVED}config`) {
        return `export default ${JSON.stringify(config)};`;
      }

      if (id === `${RESOLVED}themes`) {
        // Theme list for the client-side picker island. Discovered from the
        // diffbook-themes package src (or a hardcoded fallback) plus any
        // .diffbook/themes overrides. `active` seeds the picker's current selection.
        const payload = {
          names: resolveThemeNames(cwd, themesRoot),
          active: config.theme,
          enabled: config.themePicker,
        };
        return `export default ${JSON.stringify(payload)};`;
      }

      if (id === `${RESOLVED}content`) {
        // Boundary bridge: run the content-loading Effect and surface failures as a
        // rejected promise (Vite reports it as a build error). effect-patterns.md S4.
        const site = await Effect.runPromise(loadSiteData({ config, cwd }).pipe(Effect.provide(NodeContext.layer)));
        return `export default ${JSON.stringify(site)};`;
      }

      if (id === `${RESOLVED}pages`) {
        // Build a module that dynamically imports each doc markdown file keyed by slug.
        // Astro's Vite pipeline processes .md/.mdx imports into renderable components.
        const site = await Effect.runPromise(loadSiteData({ config, cwd }).pipe(Effect.provide(NodeContext.layer)));
        const docsDir = resolve(cwd, config.docs);
        const imports: string[] = [];
        const entries: string[] = [];
        for (let i = 0; i < site.routes.length; i++) {
          const route = site.routes[i]!;
          const slug = route.slug;
          // Find the source file: try slug.md, slug.mdx, slug/index.md, slug/index.mdx
          const candidates =
            slug === ''
              ? [resolve(docsDir, 'index.md'), resolve(docsDir, 'index.mdx')]
              : [
                  resolve(docsDir, `${slug}.md`),
                  resolve(docsDir, `${slug}.mdx`),
                  resolve(docsDir, slug, 'index.md'),
                  resolve(docsDir, slug, 'index.mdx'),
                ];
          const found = candidates.find((c) => existsSync(c));
          if (found) {
            imports.push(`import * as _p${i} from ${JSON.stringify(found)};`);
            entries.push(`${JSON.stringify(slug)}: _p${i}`);
          }
        }
        return [...imports, `export default { ${entries.join(', ')} };`].join('\n');
      }

      return null;
    },
  };
}
