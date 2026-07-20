import { pathToFileURL } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import diffbook from '../src/index.js';

function getCore() {
  const integrations = diffbook({ title: 'Test', contentPath: 'docs', theme: 'anthropic' });
  const core = integrations.find((i) => i.name === 'diffbook');
  expect(core).toBeDefined();
  return core!;
}

describe('diffbook integration', () => {
  it('composes core + mdx + react', () => {
    const integrations = diffbook({ title: 'Test' });
    expect(integrations.map((i) => i.name)).toEqual(
      expect.arrayContaining(['diffbook', '@astrojs/mdx', '@astrojs/react']),
    );
    expect(integrations).toHaveLength(3);
  });

  it('astro:config:setup injects routes, sets shiki, registers the vite plugin', () => {
    const core = getCore();
    const injectRoute = vi.fn();
    const injectScript = vi.fn();
    const updateConfig = vi.fn();
    const addWatchFile = vi.fn();
    const setup = core.hooks['astro:config:setup']!;
    setup({
      injectRoute,
      injectScript,
      updateConfig,
      addWatchFile,
      config: { root: pathToFileURL(process.cwd() + '/') },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    const patterns = injectRoute.mock.calls.map((c) => c[0].pattern);
    expect(patterns).toContain('/');
    expect(patterns).toContain('/[...slug]');

    const cfg = updateConfig.mock.calls[0]![0];
    expect(cfg.markdown.shikiConfig.themes).toEqual({ light: 'github-light', dark: 'github-dark' });
    // remarkCodeBlock (fenced ``` → CodeBlockCopy) + remarkMath ($/$$ → math nodes);
    // rehypeMermaidBlock (```mermaid → Mermaid) + rehypeKatex (math → KaTeX HTML).
    expect(cfg.markdown.remarkPlugins).toHaveLength(2);
    expect(cfg.markdown.rehypePlugins).toHaveLength(2);
    // @tailwindcss/vite (compiles `@import 'tailwindcss'` → utilities) + the diffbook
    // vite plugin + the pagefind dev-stub.
    expect(cfg.vite.plugins).toHaveLength(3);
    // pagefind stays external by suffix so the base-prefixed runtime path is covered too.
    const isExternal = cfg.vite.build.rollupOptions.external;
    expect(isExternal('/pagefind/pagefind.js')).toBe(true);
    expect(isExternal('/diffbook/pagefind/pagefind.js')).toBe(true);
    expect(isExternal('/some/other/module.js')).toBe(false);
    expect(addWatchFile).toHaveBeenCalled();
  });

  it('aliases every CJS use-sync-external-store subpath to the native-ESM shim (CLO-14)', () => {
    const core = getCore();
    const injectRoute = vi.fn();
    const injectScript = vi.fn();
    const updateConfig = vi.fn();
    const addWatchFile = vi.fn();
    const setup = core.hooks['astro:config:setup']!;
    setup({
      command: 'dev',
      injectRoute,
      injectScript,
      updateConfig,
      addWatchFile,
      config: { root: pathToFileURL(process.cwd() + '/') },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    const cfg = updateConfig.mock.calls[0]![0];

    // optimizeDeps.include pins the client-runtime + island CJS deps so a real
    // (non-workspace) consumer pre-bundles them (CLO-16). use-sync-external-store
    // is intentionally absent — the resolve.alias below rewrites it to the shim.
    const include = cfg.vite.optimizeDeps.include as string[];
    // React runtime stays flat — it is the consumer's own dep, top-level under any PM.
    for (const dep of ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime']) {
      expect(include, `expected optimizeDeps.include to contain ${dep}`).toContain(dep);
    }
    // Transitive-only deps are rooted at astro-diffbook so Vite resolves them under
    // pnpm's isolated store (bare / diffbook-ui-rooted entries fail there — CLO-16).
    for (const dep of [
      'astro-diffbook > mermaid',
      'astro-diffbook > culori',
      'astro-diffbook > diffbook-ui > recharts',
      'astro-diffbook > diffbook-ui > recharts > react-redux',
      'astro-diffbook > diffbook-ui > recharts > eventemitter3',
      'astro-diffbook > diffbook-ui > recharts > decimal.js-light',
      // Every React/store-consuming client dep of diffbook-ui must be pre-bundled in
      // the single initial optimize pass, else the first island to hydrate discovers a
      // new React consumer and Vite re-optimizes mid-session, briefly duplicating React
      // (the cold-start "Invalid hook call" flicker). Rooted at astro-diffbook per CLO-16.
      'astro-diffbook > diffbook-ui > lucide-react',
      'astro-diffbook > diffbook-ui > @base-ui/react',
      'astro-diffbook > diffbook-ui > @nanostores/react',
      'astro-diffbook > diffbook-ui > @nanostores/persistent',
      'astro-diffbook > diffbook-ui > nanostores',
      'astro-diffbook > diffbook-ui > shiki',
      'astro-diffbook > diffbook-ui > shiki/bundle/full',
    ]) {
      expect(include, `expected optimizeDeps.include to contain ${dep}`).toContain(dep);
    }
    // No BARE transitive-only entry (would silently fail to resolve under pnpm).
    for (const bare of ['recharts', 'react-redux', 'eventemitter3', 'decimal.js-light', 'mermaid', 'culori']) {
      expect(include, `bare '${bare}' must be nested under astro-diffbook`).not.toContain(bare);
    }
    // The aliased use-sync-external-store shim specifiers ARE pinned (bare, since they
    // are resolve.alias FINDS rewritten to an absolute shim path, not package chains):
    // @nanostores/react + recharts' react-redux import them, and without pre-including
    // them Vite discovers them on first island hydration and re-optimizes mid-session
    // ("✨ new dependencies optimized: use-sync-external-store/shim…" → reload), which is
    // the cold-start duplicate-React trigger.
    for (const dep of ['use-sync-external-store/shim', 'use-sync-external-store/shim/with-selector']) {
      expect(include, `expected optimizeDeps.include to contain ${dep}`).toContain(dep);
    }

    // ssr.noExternal for diffbook-ui is preserved.
    expect(cfg.vite.ssr.noExternal).toContain('diffbook-ui');

    // resolve.alias points ALL FOUR use-sync-external-store subpaths — `.`,
    // `/shim`, `/with-selector`, `/shim/with-selector` — at the native-ESM shim,
    // so no CJS subpath can reach the browser un-pre-bundled.
    const alias = cfg.vite.resolve.alias as { find: RegExp; replacement: string }[];
    for (const subpath of [
      'use-sync-external-store',
      'use-sync-external-store/shim',
      'use-sync-external-store/with-selector',
      'use-sync-external-store/shim/with-selector',
    ]) {
      const match = alias.find((a) => a.find.test(subpath));
      expect(match, `expected an alias matching ${subpath}`).toBeDefined();
      expect(match!.replacement).toMatch(/use-sync-external-store-shim/);
    }
  });
});
