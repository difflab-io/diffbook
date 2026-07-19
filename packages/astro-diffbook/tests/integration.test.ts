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

    // No optimizeDeps.include: the symmetric aliasing below fully covers the CJS
    // chain, so the (unresolvable-from-root) include list was dropped as noise.
    expect(cfg.vite.optimizeDeps).toBeUndefined();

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
