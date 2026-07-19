import { NodeContext } from '@effect/platform-node';
import { Effect } from 'effect';
import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { loadSiteData } from './content.js';
import type { DiffbookOptions } from './options.js';
import { preprocessMath } from './preprocess-math.js';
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

export const SLOTS: SlotName[] = ['Sidebar', 'Navbar', 'Hero', 'Card', 'OnThisPage', 'CodeBlock', 'Search'];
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

const CONTENT_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.css': 'text/css',
  '.js': 'text/javascript',
};

/** Resolve a bare asset filename to its absolute path across the asset dirs (first hit). */
function findAsset(name: string, dirs: string[], existsFn: (p: string) => boolean = existsSync): string | undefined {
  for (const dir of dirs) {
    const candidate = resolve(dir, name);
    if (existsFn(candidate)) return candidate;
  }
  return undefined;
}

// Script/style extensions Vite compiles into ES modules. The dev middleware must
// NOT intercept these — a manim scene `<contentRoot>/.assets/foo.ts` is BOTH a bare
// asset (favicon-style) and a source module dynamically imported by the
// `virtual:diffbook/animations` glob (`import("/book/.assets/foo.ts")`). Piping the
// raw file would answer that import with untransformed TypeScript and no JS MIME
// type, so the browser rejects it ("Failed to fetch dynamically imported module").
// Letting these fall through to Vite yields transformed, MIME-correct JS with the
// scene's `manim-web` imports resolved.
const MODULE_EXTS = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']);

/**
 * True when the dev middleware may serve this request as a raw bare-filename asset
 * (favicon/logo/cover images, fonts, etc.). Requests for source modules — by
 * extension, or carrying a Vite module query such as `?import`/`?url`/`?raw`/`?worker`
 * — are left for Vite's transform pipeline so dynamic `import()`s resolve correctly.
 */
export function isServableAsset(pathname: string, search: string): boolean {
  // Any Vite module query means "give me the transformed module", not a raw file.
  if (/[?&](import|url|raw|worker|sharedworker|inline)\b/.test(search)) return false;
  return !MODULE_EXTS.has(extname(pathname).toLowerCase());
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
  const contentDir = resolve(cwd, config.contentPath);
  const yamlPath = resolve(cwd, 'diffbook.yaml');
  const diffbookDir = resolve(cwd, '.diffbook');
  const cacheDir = resolve(diffbookDir, '.cache');
  const cacheCssPath = resolve(cacheDir, 'diffbook.css');

  const writeThemeCss = (): void => {
    // Tailwind @source dirs, all ABSOLUTE so they survive `diffbook export app` (an
    // exported globals.css under .diffbook/app/styles can't reach these via relative
    // paths). Include diffbook-ui/src so utility classes used only inside its React
    // components emit — resolved via the dependency graph (works under pnpm isolation).
    const uiSrcDir = resolve(dirname(require.resolve('diffbook-ui/package.json')), 'src');
    const sourceDirs = [APP_DIR, uiSrcDir];
    const css = buildThemeStylesCss(config, cwd, GLOBALS_CSS, sourceDirs);
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(cacheCssPath, css, 'utf-8');
  };

  const loadSite = () => Effect.runPromise(loadSiteData({ config, cwd }).pipe(Effect.provide(NodeContext.layer)));

  // `.diffbook/public` is Astro's publicDir (handled natively); the extra dirs
  // (`.diffbook/assets`, `<contentRoot>/.assets`) are served/copied by this plugin so a
  // bare filename resolves from any of the conventional asset locations.
  const extraAssetDirs = [resolve(diffbookDir, 'assets'), resolve(contentDir, '.assets')];

  return {
    name: 'diffbook:vite',
    // Run BEFORE @astrojs/mdx: convert `\(…\)`/`\[…\]` math delimiters in the raw
    // source to `$`/`$$` so remark-math claims the braces as math and acorn never
    // sees them (MDX tokenizes `{` as JS at parse time — a remark plugin is too late).
    enforce: 'pre',
    transform(code, id) {
      const path = id.split('?')[0] ?? id;
      if (!/\.mdx?$/.test(path)) return undefined;
      const next = preprocessMath(code);
      return next === code ? undefined : { code: next, map: null };
    },
    buildStart() {
      writeThemeCss();
    },
    // Copy assets from the extra dirs into the build output at its root so bare
    // filenames (favicon/logo/cover) resolve alongside Astro's own publicDir output.
    writeBundle(outputOptions) {
      const outDir = outputOptions.dir ?? resolve(cwd, 'dist');
      for (const dir of extraAssetDirs) {
        if (!existsSync(dir)) continue;
        for (const name of readdirSync(dir)) {
          const src = join(dir, name);
          if (!existsSync(src) || !statSync(src).isFile()) continue; // assets are flat files
          // Skip source modules (manim scene .ts/.js): Vite already bundles them into
          // hashed chunks via the virtual:diffbook/animations glob. Copying the raw
          // source would leave an unused, unminified .ts/.js file in the output.
          if (MODULE_EXTS.has(extname(name).toLowerCase())) continue;
          const dest = join(outDir, name);
          if (existsSync(dest)) continue; // publicDir output wins (back-compat)
          mkdirSync(dirname(dest), { recursive: true });
          copyFileSync(src, dest);
        }
      }
    },
    configureServer(server) {
      server.watcher.add([contentDir, yamlPath, diffbookDir]);
      // Serve bare-filename assets from the extra dirs (publicDir is served natively).
      server.middlewares.use((req, res, next) => {
        if (!req.url || req.url === '/') return next();
        const qIndex = req.url.indexOf('?');
        const pathname = qIndex === -1 ? req.url : req.url.slice(0, qIndex);
        const search = qIndex === -1 ? '' : req.url.slice(qIndex);
        // Source modules (scene .ts/.js, `?import`/`?url` requests) belong to Vite's
        // transform pipeline — never shadow them with the raw file (see isServableAsset).
        if (!isServableAsset(pathname, search)) return next();
        const name = basename(decodeURIComponent(pathname));
        const file = findAsset(name, extraAssetDirs);
        if (!file) return next();
        const type = CONTENT_TYPES[extname(file).toLowerCase()];
        if (type) res.setHeader('Content-Type', type);
        createReadStream(file).pipe(res);
      });
      const derivedIds = [`${RESOLVED}content`, `${RESOLVED}config`, `${RESOLVED}themes`];
      const isWatched = (f: string): boolean =>
        f === yamlPath ||
        f === contentDir ||
        f.startsWith(contentDir + sep) ||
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
      // dependency tree. Scene scripts in the user's content dir import from manim-web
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
        // Real markdown modules via import.meta.glob over the user's content dir. Astro's
        // Vite pipeline compiles each .md/.mdx into a component with getHeadings()/Content.
        // eager:false → dynamic import per slug (matches the route's per-page render).
        // IMPORTANT: import.meta.glob treats a leading `/` as VITE-ROOT-relative, not a
        // filesystem path — an absolute `${contentDir}` matches nothing (empty collection →
        // "Content not found"). Emit a root-relative pattern (content dir relative to cwd,
        // the Astro project root). Keys then look like `/book/<slug>.md`.
        const relContent = relative(cwd, contentDir).split(sep).join('/');
        const pattern = `/${relContent}/**/*.{md,mdx}`;
        return [
          `const modules = import.meta.glob(${JSON.stringify(pattern)});`,
          `export const docsDir = ${JSON.stringify(contentDir)};`,
          `export default modules;`,
        ].join('\n');
      }
      if (id === `${RESOLVED}animations`) {
        // Discover manim scene scripts from the conventional asset dirs (.diffbook/assets,
        // .diffbook/public, <contentRoot>/.assets) via import.meta.glob. The glob is processed
        // by Vite (this is a virtual module in the user's pipeline), so lazy dynamic imports
        // work — unlike a glob inside prebuilt diffbook-ui/dist. Keys are plain basenames;
        // earlier dirs win on a name clash. Patterns are Vite-root-relative.
        //
        // Preferred scene dir: `.diffbook/assets` (or `<contentRoot>/.assets`). `.diffbook/public`
        // is ALSO Astro's `publicDir` (set in integration.ts), which Astro copies verbatim into
        // the build output — so a scene script placed there is emitted as a raw `.ts`/`.js`
        // asset in `dist/` in addition to being globbed here. It's still discovered (harmless),
        // but to avoid the stray raw file, put scenes in `.diffbook/assets`, not `.diffbook/public`.
        //
        // Legacy-supported dir: `<contentRoot>/_animations` (both top-level and per-module
        // nested, e.g. `<contentRoot>/03-vectors/_animations/scene.ts`). Older diffbook and
        // ed-generated books place scenes here, so we keep globbing it for backward-compat.
        // A single `**/_animations/*.{ts,js}` covers BOTH: picomatch / import.meta.glob `**`
        // matches zero path segments too, so it already matches the top-level
        // `<contentRoot>/_animations/*` as well as any nested `<contentRoot>/…/_animations/*`.
        // This `_animations` pattern comes AFTER the preferred dirs, so on a name clash the
        // preferred `.assets`/`.diffbook/assets` scene wins (earlier-in-list wins below).
        const rel = (dir: string): string => relative(cwd, dir).split(sep).join('/');
        const relContentRoot = rel(contentDir);
        const patterns = [
          `/${rel(resolve(diffbookDir, 'assets'))}/*.{ts,js}`,
          `/${rel(resolve(diffbookDir, 'public'))}/*.{ts,js}`,
          `/${rel(resolve(contentDir, '.assets'))}/*.{ts,js}`,
          `/${relContentRoot}/**/_animations/*.{ts,js}`,
        ];
        return [
          `const groups = [${patterns.map((p) => `import.meta.glob(${JSON.stringify(p)})`).join(', ')}];`,
          `export const scenes = {};`,
          `for (const raw of groups) {`,
          `  for (const [path, loader] of Object.entries(raw)) {`,
          `    const name = path.split('/').pop().replace(/\\.[^.]+$/, '');`,
          `    if (!(name in scenes)) scenes[name] = loader;`,
          `  }`,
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
