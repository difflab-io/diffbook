import type { AstroIntegration } from 'astro';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DiffbookConfig } from '../config/schema.js';
import { diffbookVirtual } from './virtual.js';

export interface DiffbookIntegrationOptions {
  readonly config: DiffbookConfig;
  readonly cwd: string;
  /** Pre-resolved provider package root (bridges pnpm strict isolation). */
  readonly providerRoot?: string;
  /** Pre-resolved diffbook-themes package root (for absolute theme CSS @imports). */
  readonly themesRoot?: string;
}

// Resolve absolute paths to route entrypoints. Using absolute paths instead of
// package specifiers ('diffbook-core/app/...') because Astro resolves entrypoints
// relative to the configured `root` dir, which in our programmatic setup is
// CORE_APP_ROOT (this package's root). Package-specifier resolution fails from
// there under pnpm since diffbook-core is not in its own node_modules.
const HERE = dirname(fileURLToPath(import.meta.url));
const APP_ROUTES = resolve(HERE, '..', '..', 'app', 'routes');

/**
 * The diffbook Astro integration. Injects the home, docs, and static-page routes
 * (whose .astro entrypoints live inside this package's `app/` dir) and registers
 * the virtual-module Vite plugin.
 *
 * The integration hooks are callback-based (not Effect-aware). Route injection is a
 * synchronous Astro API, so no Effect runs here; boundary bridging happens in the
 * Vite plugin's `load` (see integration/virtual.ts) and the content loader.
 */
export function diffbook({ config, cwd, providerRoot, themesRoot }: DiffbookIntegrationOptions): AstroIntegration {
  return {
    name: 'diffbook',
    hooks: {
      'astro:config:setup': ({ injectRoute, updateConfig }) => {
        // Home route -> Hero + optional TOC
        injectRoute({
          pattern: '/',
          entrypoint: resolve(APP_ROUTES, 'index.astro'),
          prerender: true,
        });

        // Docs catch-all -> rendered markdown/MDX
        injectRoute({
          pattern: '/[...slug]',
          entrypoint: resolve(APP_ROUTES, '[...slug].astro'),
          prerender: true,
        });

        // Static standalone pages from config.pages
        for (const page of config.pages ?? []) {
          injectRoute({
            pattern: page.path,
            entrypoint: resolve(APP_ROUTES, '_page.astro'),
            prerender: true,
          });
        }

        // Register the virtual-module plugin so config/content/components/theme resolve.
        updateConfig({
          vite: {
            plugins: [diffbookVirtual({ config, cwd, providerRoot, themesRoot })],
          },
        });
      },
    },
  };
}
