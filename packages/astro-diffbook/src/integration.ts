import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import type { AstroIntegration } from 'astro';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolveOptionsSync, type DiffbookOptions, type DiffbookUserOptions } from './options.js';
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
      'astro:config:setup': ({ injectRoute, updateConfig, addWatchFile, config }) => {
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

        injectRoute({ pattern: '/', entrypoint: resolve(APP_ROUTES, 'index.astro'), prerender: true });
        injectRoute({ pattern: '/[...slug]', entrypoint: resolve(APP_ROUTES, '[...slug].astro'), prerender: true });

        updateConfig({
          // Serve the user's committed brand assets (.diffbook/public/{favicon,logo}.svg)
          // at `<base>/<name>` — resolveAsset() maps `public/favicon.svg` → `<base>/favicon.svg`.
          publicDir: pathToFileURL(resolve(cwd, '.diffbook', 'public') + '/'),
          markdown: {
            shikiConfig: {
              themes: { light: 'github-light', dark: 'github-dark' },
              wrap: true,
            },
          },
          vite: {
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
        logger.info(`diffbook: "${options.title}" (theme: ${options.theme}, docs: ${options.docs}).`);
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
