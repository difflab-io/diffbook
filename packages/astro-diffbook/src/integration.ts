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
              // Because these aliases cover the whole chain, no optimizeDeps.include is
              // needed — Vite discovers the rest of the graph (recharts, react-redux, …)
              // through the diffbook-ui import graph and pre-bundles it on demand.
              alias: [
                { find: /^use-sync-external-store\/shim\/with-selector(\.js)?$/, replacement: usseShim },
                { find: /^use-sync-external-store\/shim(\.js)?$/, replacement: usseShim },
                { find: /^use-sync-external-store\/with-selector(\.js)?$/, replacement: usseShim },
                { find: /^use-sync-external-store(\.js)?$/, replacement: usseShim },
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
