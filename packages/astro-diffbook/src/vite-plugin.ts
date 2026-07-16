import { NodeContext } from '@effect/platform-node';
import { Effect } from 'effect';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { loadSiteData } from './content.js';
import type { DiffbookOptions } from './options.js';
import { buildThemeStylesCss, resolveThemeNames } from './theme.js';
import type { SlotName } from './types/index.js';

// Resolve diffbook-ui's built component modules through the real dependency graph
// (works under pnpm's symlinked node_modules). Each dist/components/<Name>.js
// default-exports its React component — exactly what the virtual `import X` needs.
const require = createRequire(import.meta.url);

const PREFIX = 'virtual:diffbook/';
const RESOLVED = '\0virtual:diffbook/';

// This module builds to dist/vite-plugin.js; the shipped app dir is ../src/app.
const HERE = dirname(fileURLToPath(import.meta.url));
const APP_DIR = resolve(HERE, '..', 'src', 'app');
const GLOBALS_CSS = resolve(APP_DIR, 'styles', 'globals.css');

export const SLOTS: SlotName[] = ['Sidebar', 'Navbar', 'Hero', 'Card', 'TableOfContent', 'CodeBlock', 'Search'];
export function isSlot(name: string): name is SlotName {
  return (SLOTS as string[]).includes(name);
}

/**
 * Resolve a component slot to the user's `.tsx` override else the packaged
 * diffbook-ui React component. Absolute path. The packaged default is diffbook-ui's
 * per-component built module (`dist/components/<Name>.js`), located via the real
 * dependency graph so it works under pnpm strict isolation.
 */
export function resolveComponent(name: SlotName, cwd: string, existsFn: (p: string) => boolean = existsSync): string {
  const userPath = resolve(cwd, '.diffbook', 'components', `${name}.tsx`);
  if (existsFn(userPath)) return userPath;
  const uiRoot = dirname(require.resolve('diffbook-ui/package.json'));
  return resolve(uiRoot, 'dist', 'components', `${name}.js`);
}

/**
 * Dev-only Vite plugin that resolves `/pagefind/pagefind.js` to a no-op stub. Pagefind's
 * runtime bundle is produced by the post-build indexing step and does not exist during
 * `dev`, so Vite's import-analysis would otherwise throw on the Search island's dynamic
 * import. In `build` this plugin is inactive (`apply:'serve'`) and the specifier stays
 * external (see the integration's `build.rollupOptions.external`) → the real file loads
 * at runtime.
 */
export function pagefindDevStub(): Plugin {
  const STUB = '\0diffbook:pagefind-stub';
  return {
    name: 'diffbook:pagefind-dev-stub',
    apply: 'serve',
    enforce: 'pre',
    resolveId(id) {
      // Match by suffix so the base-prefixed path Search.svelte builds at runtime
      // (e.g. /diffbook/pagefind/pagefind.js) is stubbed too, not just the root path.
      return id.endsWith('/pagefind/pagefind.js') ? STUB : null;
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

export interface DiffbookVitePluginOptions {
  readonly config: DiffbookOptions;
  readonly cwd: string;
}

export function diffbookVitePlugin({ config, cwd }: DiffbookVitePluginOptions): Plugin {
  const docsDir = resolve(cwd, config.docs);
  const yamlPath = resolve(cwd, 'diffbook.yaml');
  const diffbookDir = resolve(cwd, '.diffbook');
  const cacheDir = resolve(diffbookDir, '.cache');
  const cacheCssPath = resolve(cacheDir, 'diffbook.css');

  const writeThemeCss = (): void => {
    const sourceDirs = [APP_DIR];
    const css = buildThemeStylesCss(config, cwd, GLOBALS_CSS, sourceDirs);
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(cacheCssPath, css, 'utf-8');
  };

  const loadSite = () => Effect.runPromise(loadSiteData({ config, cwd }).pipe(Effect.provide(NodeContext.layer)));

  return {
    name: 'diffbook:vite',
    buildStart() {
      writeThemeCss();
    },
    configureServer(server) {
      server.watcher.add([docsDir, yamlPath, diffbookDir]);
      const derivedIds = [`${RESOLVED}content`, `${RESOLVED}config`, `${RESOLVED}themes`];
      const isWatched = (f: string): boolean =>
        f === yamlPath ||
        f === docsDir ||
        f.startsWith(docsDir + sep) ||
        (f.startsWith(diffbookDir + sep) && !f.startsWith(cacheDir + sep));
      const onChange = (file: string): void => {
        if (!isWatched(file)) return;
        writeThemeCss();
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
      if (id === `${PREFIX}themes`) return `${RESOLVED}themes`;
      if (id === `${PREFIX}collection`) return `${RESOLVED}collection`;
      if (id === `${PREFIX}animations`) return `${RESOLVED}animations`;
      if (id === `${PREFIX}mdx-components`) return `${RESOLVED}mdx-components`;
      if (id === `${PREFIX}styles.css`) return cacheCssPath;
      if (id.startsWith(`${PREFIX}components/`)) {
        const name = id.slice(`${PREFIX}components/`.length);
        if (!isSlot(name)) throw new Error(`diffbook: unknown component slot "${name}"`);
        return resolveComponent(name, cwd);
      }
      // Resolve `manim-web` and `manim-web/*` bare specifiers through diffbook-ui's
      // dependency tree. Scene scripts in the user's docs dir import from manim-web
      // but it's only a dep of diffbook-ui — pnpm strict isolation prevents direct
      // resolution from the project root. This alias makes it resolvable.
      if (id === 'manim-web' || id.startsWith('manim-web/')) {
        try {
          // Use a require rooted at diffbook-ui's package dir so pnpm finds manim-web.
          const uiPkgPath = require.resolve('diffbook-ui/package.json');
          const uiRequire = createRequire(uiPkgPath);
          return uiRequire.resolve(id);
        } catch {
          // manim-web not installed — fall through to default resolution.
        }
      }
      return null;
    },
    async load(id) {
      if (id === `${RESOLVED}config`) {
        return `export default ${JSON.stringify(config)};`;
      }
      if (id === `${RESOLVED}themes`) {
        const payload = {
          names: resolveThemeNames(cwd),
          active: config.theme,
          enabled: config.themePicker,
        };
        return `export default ${JSON.stringify(payload)};`;
      }
      if (id === `${RESOLVED}content`) {
        const site = await loadSite();
        return `export default ${JSON.stringify(site)};`;
      }
      if (id === `${RESOLVED}collection`) {
        // Real markdown modules via import.meta.glob over the user's docs dir. Astro's
        // Vite pipeline compiles each .md/.mdx into a component with getHeadings()/Content.
        // eager:false → dynamic import per slug (matches the route's per-page render).
        // IMPORTANT: import.meta.glob treats a leading `/` as VITE-ROOT-relative, not a
        // filesystem path — an absolute `${docsDir}` matches nothing (empty collection →
        // "Content not found"). Emit a root-relative pattern (docs dir relative to cwd,
        // the Astro project root). Keys then look like `/docs/<slug>.md`.
        const relDocs = relative(cwd, docsDir).split(sep).join('/');
        const pattern = `/${relDocs}/**/*.{md,mdx}`;
        return [
          `const modules = import.meta.glob(${JSON.stringify(pattern)});`,
          `export const docsDir = ${JSON.stringify(docsDir)};`,
          `export default modules;`,
        ].join('\n');
      }
      if (id === `${RESOLVED}animations`) {
        // Generate a virtual module that uses import.meta.glob to discover scene
        // scripts in the user's docs/_animations directory. The glob is processed by
        // Vite (because this is a virtual module in the user's Vite pipeline), so lazy
        // dynamic imports work correctly — unlike a glob inside prebuilt diffbook-ui/dist
        // which would NOT be transformed. Keys are normalized to plain basenames.
        const relDocs = relative(cwd, docsDir).split(sep).join('/');
        const pattern = `/${relDocs}/_animations/*.{ts,js}`;
        return [
          `const raw = import.meta.glob(${JSON.stringify(pattern)});`,
          `export const scenes = {};`,
          `for (const [path, loader] of Object.entries(raw)) {`,
          `  const name = path.split('/').pop().replace(/\\.[^.]+$/, '');`,
          `  scenes[name] = loader;`,
          `}`,
        ].join('\n');
      }
      if (id === `${RESOLVED}mdx-components`) {
        // Re-export diffbook-ui's MDX component map (starts with { Notice }). We
        // resolve the absolute path to diffbook-ui's built mdx-components module
        // (via the same createRequire-based resolver used for components) so Vite
        // can find it under pnpm strict isolation even when the root project does
        // not list diffbook-ui directly. The React components are transformed and
        // bundled by the @vitejs/plugin-react in the pipeline.
        const uiRoot = dirname(require.resolve('diffbook-ui/package.json'));
        const mdxModulePath = resolve(uiRoot, 'dist', 'mdx-components.js');
        return `export { mdxComponents } from ${JSON.stringify(mdxModulePath)};`;
      }
      return null;
    },
  };
}
