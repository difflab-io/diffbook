import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import type { AstroIntegration } from 'astro';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolveOptionsSync, type DiffbookOptions, type DiffbookUserOptions } from './options.js';
import remarkCodeBlock from './remark-code-block.js';
import rehypeMermaidBlock from './rehype-mermaid-block.js';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { resolveThemeNames } from './theme.js';
import { diffbookVitePlugin, pagefindDevStub } from './vite-plugin.js';

// This module builds to dist/integration.js; injected routes live at ../src/app/routes.
const HERE = dirname(fileURLToPath(import.meta.url));
const APP_ROUTES = resolve(HERE, '..', 'src', 'app', 'routes');

/** The core diffbook integration (routes + shiki + vite plugin). */
function diffbookCore(userOptions?: DiffbookUserOptions): AstroIntegration {
  // Resolved once in config:setup and reused in config:done so the yaml parse
  // (potentially slow/throwing) doesn't run twice.
  let resolvedOptions: DiffbookOptions | undefined;
  let resolvedCwd: string | undefined;

  return {
    name: 'diffbook',
    hooks: {
      'astro:config:setup': ({ command, injectRoute, injectScript, updateConfig, addWatchFile, config }) => {
        const cwd = fileURLToPath(config.root);
        const resolved = resolveOptionsSync(userOptions, cwd);

        // Thread Astro's resolved `base` into diffbook's options so link/asset
        // resolution (nav, favicon/logo, sidebar/TOC/search URLs, Pagefind paths)
        // is base-prefixed on GitHub Project Pages. Astro normalizes `base` to a
        // leading slash with no trailing slash (e.g. "/diffbook"); its default is "/".
        // An explicit `diffbook({ base })` still wins.
        const options =
          resolved.base === undefined && config.base && config.base !== '/'
            ? { ...resolved, base: config.base }
            : resolved;
        resolvedOptions = options;
        resolvedCwd = cwd;

        // Prefer an exported route (`diffbook export app`) at `.diffbook/app/routes/<file>`
        // over the packaged one; the exported copy imports its sibling exported DocsLayout.
        const exportedRoutes = resolve(cwd, '.diffbook', 'app', 'routes');
        const routeEntry = (file: string): string => {
          const exported = resolve(exportedRoutes, file);
          return existsSync(exported) ? exported : resolve(APP_ROUTES, file);
        };
        injectRoute({ pattern: '/', entrypoint: routeEntry('index.astro'), prerender: true });
        injectRoute({ pattern: '/[...slug]', entrypoint: routeEntry('[...slug].astro'), prerender: true });

        // Absolute path to the built native-ESM shim for use-sync-external-store
        // (see src/shims). Module builds to dist/integration.js, so the shim sits
        // at dist/shims/use-sync-external-store-shim.js.
        //
        // This aliasing is a DEV-SERVER concern only. The production build has no
        // equivalent because Rollup (@rollup/plugin-commonjs, run by Astro/Vite at
        // build time) converts the CJS use-sync-external-store package to ESM up
        // front, so prod islands never receive the un-pre-bundled CJS module that
        // breaks hydration in `astro dev`.
        const usseShim = resolve(HERE, 'shims', 'use-sync-external-store-shim.js');

        updateConfig({
          // Serve the user's committed brand assets (.diffbook/public/{favicon,logo}.svg)
          // at `<base>/<name>` — resolveAsset() maps `public/favicon.svg` → `<base>/favicon.svg`.
          publicDir: pathToFileURL(resolve(cwd, '.diffbook', 'public') + '/'),
          markdown: {
            shikiConfig: {
              themes: { light: 'github-light', dark: 'github-dark' },
              wrap: true,
            },
            // remarkCodeBlock (mdast, pre-Shiki) turns generic ```lang fences
            // into <CodeBlockCopy> islands, preserving the fence's title/meta as
            // the filename (the meta is discarded by the time Shiki runs). It
            // skips ```mermaid fences, which rehypeMermaidBlock then consumes
            // post-Shiki into <Mermaid>.
            // remarkMath tokenizes the `$`/`$$` math that the Vite pre-transform
            // produced from `\(…\)`/`\[…\]`; rehypeKatex renders it to KaTeX HTML.
            remarkPlugins: [remarkCodeBlock, remarkMath],
            rehypePlugins: [rehypeMermaidBlock, rehypeKatex],
          },
          vite: {
            // Force a SINGLE React instance across the app, diffbook-ui, and its
            // transitive React consumers (@nanostores/react, lucide-react, recharts…).
            // Without this, diffbook-ui's components can resolve their own copy of
            // react (a distinct module in dev / pnpm's isolated node_modules), so a
            // hook like useStore reads a null dispatcher → "Invalid hook call / more
            // than one copy of React", which surfaces when islands re-hydrate on a
            // view-transition navigation.
            resolve: {
              dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
              // React 19 has native useSyncExternalStore, so the CJS package
              // (use-sync-external-store@1.x, `module.exports = require(...)`) is
              // unnecessary and — served un-pre-bundled to the browser — throws
              // "module is not defined" / missing `useSyncExternalStore` export.
              // Alias ALL FOUR CJS entrypoints to the native-ESM shim so no
              // use-sync-external-store CJS subpath can reach the browser:
              //   - `.` and `/shim` re-export React 19's native useSyncExternalStore.
              //   - `/with-selector` and `/shim/with-selector` re-export the selector
              //     variant (react-redux, bundled in recharts v3, imports the NON-shim
              //     `/with-selector`; without this it would rely solely on the dev
              //     optimizer discovering it). React has no native selector variant, so
              //     the shim implements the canonical reference impl.
              // These aliases cover the whole use-sync-external-store chain. The
              // rest of the client graph (recharts, react-redux, react-dom/client,
              // mermaid, …) is NOT reliably auto-discovered in a real consumer —
              // it is reached only via lazy import() or through the noExternal
              // diffbook-ui package — so it is pinned explicitly in
              // optimizeDeps.include below (see CLO-16).
              alias: [
                { find: /^use-sync-external-store\/shim\/with-selector(\.js)?$/, replacement: usseShim },
                { find: /^use-sync-external-store\/shim(\.js)?$/, replacement: usseShim },
                { find: /^use-sync-external-store\/with-selector(\.js)?$/, replacement: usseShim },
                { find: /^use-sync-external-store(\.js)?$/, replacement: usseShim },
              ],
            },
            // Pre-bundle diffbook's own client runtime + island CJS deps. In the
            // monorepo Vite auto-discovers most of these through the source graph,
            // but a REAL (published, non-workspace) consumer reaches them only via
            // lazy `import()` (mermaid/culori in mermaid-init, manim-web in
            // Manim.impl) or through the
            // `ssr.noExternal: ['diffbook-ui']` package, which Vite does NOT crawl
            // for client-optimizer entry points. Un-pre-bundled, their CJS form is
            // served raw to the browser → `ReferenceError: module is not defined`
            // (react-dom/client, recharts' CJS subtree) and mermaid stays raw text.
            // This list is proven in a consumer to make Chart/Quiz/Manim hydrate and
            // mermaid render. The `use-sync-external-store/shim` +
            // `/shim/with-selector` specifiers ARE pinned below: recharts' bundled
            // react-redux imports them (NOT @nanostores/react — @nanostores/react@0.8.4
            // calls native useSyncExternalStore on React 19 and imports no shim), and
            // although resolve.alias
            // rewrites each to the native-ESM shim, Vite's optimizer scanner still sees
            // the bare specifier when an island hydrates and, if it is not pre-included,
            // does a mid-session re-optimize ("✨ new dependencies optimized:
            // use-sync-external-store/shim…" → full reload) that briefly duplicates
            // React → the cold-start "Invalid hook call / null useSyncExternalStore"
            // flicker. Including them forces the alias target into the single initial
            // pass so no re-optimize fires. The bare (non-nested) form is correct here:
            // these are alias FINDS, resolved by resolve.alias to an absolute shim path,
            // not package specifiers walked from a node_modules location.
            //
            // BARE vs NESTED entries — package-manager-robust resolution. Vite
            // resolves a BARE optimizeDeps include from the CONSUMER project root, so
            // a bare entry only resolves when the package sits in the consumer's
            // top-level node_modules. Under npm's flat/hoisted store that happens to
            // hold for astro-diffbook's transitive deps too, but under pnpm's isolated
            // store the consumer root contains ONLY its direct dep (astro-diffbook) —
            // mermaid, culori, diffbook-ui, recharts and its CJS subtree all live in
            // the .pnpm virtual store, unreachable from the root. A bare 'recharts' (or
            // even 'mermaid'/'culori') then fails and Vite SILENTLY skips it ("Failed
            // to resolve dependency"), regressing CLO-16 with no error. Even the
            // reviewer-suggested 'diffbook-ui > recharts' fails, because 'diffbook-ui'
            // is likewise not at the consumer root under pnpm.
            //
            // Fix: root every NESTED chain ('a > b > c') at 'astro-diffbook' — the one
            // package guaranteed present at the consumer root under BOTH npm and pnpm
            // (it is the consumer's direct dependency). Vite walks each segment from
            // the previous segment's install location, mirroring Node resolution, so
            // the whole chain resolves under npm's flat store and pnpm's isolated store
            // alike. Verified via a real strict-pnpm consumer: with bare entries every
            // include (mermaid/culori/recharts/…) failed to resolve; rooted at
            // astro-diffbook, all resolve. Nesting mirrors the real dep tree: recharts
            // declares react-redux, eventemitter3, decimal.js-light directly, and is a
            // direct dep of diffbook-ui, which is a direct dep of astro-diffbook.
            //
            // react/react-dom (+ subpaths) stay flat: React is the consumer's own
            // runtime, deduped above, and reliably at the top level under both PMs.
            optimizeDeps: {
              // EVERY React- or store-consuming client dep of diffbook-ui must appear
              // here. In a real (published, non-workspace) consumer these are reached
              // ONLY through the `ssr.noExternal: ['diffbook-ui']` package or an island's
              // lazy `import()` — neither of which Vite crawls for client-optimizer entry
              // points. If any React consumer is missing, Vite optimizes an initial set,
              // then the FIRST island to hydrate (Quiz → lucide-react/@base-ui/react/
              // @nanostores/react, CodeBlocks → shiki) pulls in a not-yet-optimized React
              // consumer, so Vite RE-OPTIMIZES mid-session and briefly serves a SECOND copy
              // of React → "Invalid hook call / more than one copy of React" + a null
              // useSyncExternalStore on the user's first cold `diffbook dev` load (it
              // self-heals on Vite's automatic reload, but the first paint flickers a broken
              // page). Pinning them all forces a SINGLE optimize pass so no new React
              // consumer is discovered mid-session (CLO-16/CLO-17 follow-up). manim-web
              // (ESM, store/React-agnostic) is pinned too: it is reached only via a lazy
              // `import('manim-web')` in Manim.impl, so an unpinned manim-web would be
              // discovered when the Manim island hydrates and trigger a mid-session
              // re-optimize + full reload on manim pages. It does NOT duplicate React, so
              // the cold-console gate stays green, but the reload flickers the page and
              // breaks the single-pass guarantee — hence it is included alongside the rest.
              //
              // Nesting rule (CLO-16): root every chain at 'astro-diffbook' (the consumer's
              // direct dep) so each segment resolves from the previous segment's install
              // location under BOTH npm's flat store and pnpm's isolated .pnpm store. A bare
              // include (e.g. 'lucide-react') resolves from the consumer root and SILENTLY
              // fails under pnpm, regressing the fix with no error. react/react-dom stay flat
              // — React is the consumer's own deduped runtime, reliably at the top level.
              // '@base-ui/react' is listed at its package root; Vite optimizes the used
              // subpaths (/checkbox, /radio, /radio-group, /button, /dialog, /field, /input,
              // /scroll-area, /separator, /merge-props) of an included package.
              include: [
                'react',
                'react-dom',
                'react-dom/client',
                'react/jsx-runtime',
                'astro-diffbook > mermaid',
                'astro-diffbook > culori',
                'astro-diffbook > diffbook-ui > manim-web',
                'astro-diffbook > diffbook-ui > recharts',
                'astro-diffbook > diffbook-ui > recharts > react-redux',
                'astro-diffbook > diffbook-ui > recharts > eventemitter3',
                'astro-diffbook > diffbook-ui > recharts > decimal.js-light',
                'astro-diffbook > diffbook-ui > lucide-react',
                'astro-diffbook > diffbook-ui > @base-ui/react',
                'astro-diffbook > diffbook-ui > @nanostores/react',
                'astro-diffbook > diffbook-ui > @nanostores/persistent',
                'astro-diffbook > diffbook-ui > nanostores',
                'astro-diffbook > diffbook-ui > shiki',
                'astro-diffbook > diffbook-ui > shiki/bundle/full',
                'use-sync-external-store/shim',
                'use-sync-external-store/shim/with-selector',
              ],
            },
            // diffbook-ui is a plain ESM React lib whose transitive deps
            // (@radix-ui/*, lucide-react, @nanostores/react, cva, …) aren't
            // listed in astro-diffbook's own deps. For a published (non-workspace)
            // consumer, externalizing it can leave those unresolved in the SSR
            // context, so bundle diffbook-ui into the SSR build instead.
            ssr: {
              noExternal: ['diffbook-ui'],
            },
            build: {
              rollupOptions: {
                // pagefind/pagefind.js is injected by the Pagefind post-build step and
                // does not exist at build time — it must stay external. Match by suffix
                // so the base-prefixed path (e.g. /diffbook/pagefind/pagefind.js) that
                // Search.svelte builds at runtime is covered too, not just the root path.
                external: (id) => id.endsWith('/pagefind/pagefind.js'),
              },
            },
            // Tailwind v4 must run so `@import 'tailwindcss'` in globals.css compiles
            // to real utility classes; without it the whole UI is unstyled. First so
            // it processes the virtual styles.css before diffbook's own plugin.
            plugins: [tailwindcss(), diffbookVitePlugin({ config: options, cwd }), pagefindDevStub()],
          },
        });

        // Inject the mermaid client-side initialization script. This runs on every
        // page and lazily initializes any [data-mermaid-code] elements rendered by
        // the Mermaid React component. The import goes through Vite so bare specifiers
        // (mermaid, culori) resolve properly.
        const mermaidScript = resolve(HERE, '..', 'src', 'app', 'scripts', 'mermaid-init.ts');
        injectScript('page', `import ${JSON.stringify(mermaidScript)};`);

        // Inject the manim-web scene registry bridge. This imports the virtual
        // `scenes` map (populated by the glob in virtual:diffbook/animations) and
        // assigns it to window.__DIFFBOOK_MANIM_SCENES__ so the Manim island can
        // look up scene loaders by name.
        const manimScript = resolve(HERE, '..', 'src', 'app', 'scripts', 'manim-scenes.ts');
        injectScript('page', `import ${JSON.stringify(manimScript)};`);

        // Inject the island hydration bridge. This detects [data-diffbook-island]
        // placeholders on each page and lazily imports + hydrates the corresponding
        // React implementations. Resolved to an absolute source path (the .ts file
        // in diffbook-ui/src/) so Vite processes it through its pipeline — same
        // strategy as the mermaid script above.
        const islandsRequire = createRequire(import.meta.url);
        const uiRoot = dirname(islandsRequire.resolve('diffbook-ui/package.json'));
        const islandsScript = resolve(uiRoot, 'src', 'client', 'islands.ts');
        if (command === 'dev') {
          // In dev, @vitejs/plugin-react wraps every React module with a Fast Refresh
          // preamble check that throws ("can't detect preamble") unless
          // `__vite_plugin_react_preamble_installed__` is set. @astrojs/react injects
          // that real preamble (which installs RefreshRuntime) on every page with a
          // client:* island — which, via the layout's Navbar/Sidebar, is every page.
          // Our islands script imports React modules too, so it must run AFTER that
          // real preamble. Rather than faking the flag (which clobbers @astrojs/react's
          // Fast Refresh and corrupts hooks on view-transition re-hydration), WAIT for
          // the real preamble, and only install a minimal stub as a last resort on a
          // page that genuinely has no Astro React island.
          injectScript(
            'page',
            [
              '(function () {',
              `  var boot = function () { import(${JSON.stringify(islandsScript)}); };`,
              '  if (window.__vite_plugin_react_preamble_installed__) { boot(); return; }',
              '  var n = 0;',
              '  var t = setInterval(function () {',
              '    if (window.__vite_plugin_react_preamble_installed__) { clearInterval(t); boot(); }',
              '    else if (++n > 50) {',
              '      clearInterval(t);',
              '      window.$RefreshReg$ = window.$RefreshReg$ || function () {};',
              '      window.$RefreshSig$ = window.$RefreshSig$ || function () { return function (type) { return type; }; };',
              '      window.__vite_plugin_react_preamble_installed__ = true;',
              '      boot();',
              '    }',
              '  }, 10);',
              '})();',
            ].join('\n'),
          );
        } else {
          injectScript('page', `import ${JSON.stringify(islandsScript)};`);
        }

        addWatchFile(resolve(cwd, 'diffbook.yaml'));
      },
      'astro:config:done': ({ config, logger }) => {
        const cwd = resolvedCwd ?? fileURLToPath(config.root);
        const options = resolvedOptions ?? resolveOptionsSync(userOptions, cwd);
        // Known themes = built-ins + discovered `.diffbook/themes/*.css` overrides, so a
        // valid custom-override theme doesn't warn spuriously.
        if (!resolveThemeNames(cwd).includes(options.theme)) {
          logger.warn(`diffbook: unknown theme "${options.theme}" — falling back to "default".`);
        }
        logger.info(`diffbook: "${options.title}" (theme: ${options.theme}, contentPath: ${options.contentPath}).`);
      },
    },
  };
}

/**
 * The diffbook Astro integration. Add to `astro.config` as `diffbook({...})`.
 * Returns the core integration composed with @astrojs/mdx + @astrojs/react so
 * markdown/MDX + React islands work without extra wiring (Starlight-style).
 */
export default function diffbook(userOptions?: DiffbookUserOptions): AstroIntegration[] {
  return [diffbookCore(userOptions), mdx(), react()];
}
