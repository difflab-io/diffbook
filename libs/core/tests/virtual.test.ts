import { it, expect, describe } from 'vitest';
import { resolve } from 'node:path';
import { Schema } from 'effect';
import { diffbookVirtual, resolveThemeNames } from '../src/integration/virtual.js';
import { buildThemeStylesCss } from '../src/integration/theme.js';
import { DiffbookConfigSchema } from '../src/config/schema.js';

const config = Schema.decodeUnknownSync(DiffbookConfigSchema)({
  title: 'VT',
  theme: 'default',
  componentProvider: 'diffbook-svelte',
});

const plugin = diffbookVirtual({ config, cwd: '/proj' });

// Vite plugin hooks may be objects or functions; normalize to callables.
const resolveId = (id: string) => (plugin.resolveId as (this: unknown, id: string) => string | null).call(null, id);
const load = (id: string) => (plugin.load as (this: unknown, id: string) => unknown).call(null, id);

describe('diffbookVirtual', () => {
  it('resolves the config virtual id to a \\0-prefixed id', () => {
    expect(resolveId('virtual:diffbook/config')).toBe('\0virtual:diffbook/config');
  });

  it('emits config JSON on load', async () => {
    const src = await load('\0virtual:diffbook/config');
    expect(typeof src).toBe('string');
    expect(src as string).toContain('"title":"VT"');
  });

  it('resolves a component slot to the REAL provider .svelte path (loadable island)', async () => {
    // FIX 4 — resolveId returns the real absolute path (not a \0-virtual id) so
    // @astrojs/svelte compiles it as a normal client-hydratable island.
    const provider = diffbookVirtual({ config, cwd: '/proj', providerRoot: '/fake/provider' });
    const id = (provider.resolveId as (this: unknown, id: string) => string | null).call(
      null,
      'virtual:diffbook/components/Navbar',
    );
    expect(id).not.toContain('\0');
    expect(id?.endsWith('Navbar.svelte')).toBe(true);
    // No component `load` arm anymore: real paths are handled by @astrojs/svelte.
    expect(await load('\0virtual:diffbook/components/Navbar')).toBeNull();
  });

  it('throws on an unknown component slot in resolveId', () => {
    expect(() => resolveId('virtual:diffbook/components/Nope')).toThrow(/unknown component slot/);
  });

  it('resolves styles.css to the generated real cache file path (pure, no \\0-virtual, no I/O)', () => {
    // A real on-disk file (written in buildStart) is required so Tailwind @source globs
    // resolve and Astro injects the stylesheet. resolveId must stay side-effect-free.
    const stylesPlugin = diffbookVirtual({ config, cwd: '/proj', themesRoot: '/fake/themes' });
    const rid = (stylesPlugin.resolveId as (this: unknown, id: string) => string | null).call(
      null,
      'virtual:diffbook/styles.css',
    );
    expect(rid).toBe(resolve('/proj', '.diffbook', '.cache', 'diffbook.css'));
  });

  it('resolves the themes virtual id and emits the theme-list payload on load', async () => {
    expect(resolveId('virtual:diffbook/themes')).toBe('\0virtual:diffbook/themes');
    const src = (await load('\0virtual:diffbook/themes')) as string;
    expect(typeof src).toBe('string');
    expect(src).toContain('"active":"default"');
    expect(src).toContain('"enabled":false');
    expect(src).toContain('"names":');
  });

  it('falls back to the hardcoded built-in theme list when themesRoot is undefined', () => {
    const names = resolveThemeNames('/proj');
    expect(names[0]).toBe('default');
    expect(names).toContain('anthropic');
    expect(names).toContain('anycloud');
    expect(names).toContain('vitepress');
    expect(names).toContain('supabase');
    expect(names.length).toBe(12);
  });

  it('dedupes overrides, discovers themesRoot css, and sorts default first', () => {
    // listFn is injected: themesRoot/src has slate+default(unsorted), overrides adds
    // a new `brand` theme plus a duplicate `slate`.
    const listFn = (dir: string): string[] =>
      dir.endsWith(resolve('/fake/themes', 'src')) ? ['slate', 'default'] : ['brand', 'slate'];
    const names = resolveThemeNames('/proj', '/fake/themes', listFn);
    expect(names[0]).toBe('default');
    expect(names).toEqual(['default', 'slate', 'brand']);
  });

  it('composes real CSS: @import tailwind globals + theme tokens + @source (not a JS string)', () => {
    // themesRoot lets absolute @import paths be built without diffbook-themes resolvable
    // from diffbook-core (pnpm strict isolation).
    const css = buildThemeStylesCss(
      config,
      '/proj',
      '/fake/globals.css',
      ['/fake/app', '/fake/provider/src'],
      '/fake/themes',
    );
    expect(css).toContain('@import');
    expect(css).toContain('/fake/globals.css');
    expect(css).toContain('/fake/themes/src/default.css');
    expect(css).toContain('@source');
    expect(css).not.toContain('export default');
  });

  it('imports EVERY theme file when themePicker is enabled (live-switch + gallery)', () => {
    const pickerConfig = Schema.decodeUnknownSync(DiffbookConfigSchema)({
      title: 'VT',
      theme: 'default',
      themePicker: true,
      componentProvider: 'diffbook-svelte',
    });
    const css = buildThemeStylesCss(pickerConfig, '/proj', '/fake/globals.css', [], '/fake/themes');
    for (const name of [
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
    ]) {
      expect(css).toContain(`/fake/themes/src/${name}.css`);
    }
  });
});
