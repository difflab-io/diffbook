// libs/core/tests/overrides.test.ts — override resolution + contract guard.
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveComponent, isSlot, SLOTS } from '../src/integration/virtual.js';
import { resolveThemeCss, styleOverridesBlock, buildThemeStylesCss } from '../src/integration/theme.js';
import { Schema } from 'effect';
import { DiffbookConfigSchema } from '../src/config/schema.js';
import { verifyOverrides, REQUIRED_PROPS } from '../src/contracts/verify.js';

const CWD = '/project';

describe('resolveComponent', () => {
  it('prefers .diffbook/components/<Name>.svelte when present', () => {
    const override = resolve(CWD, '.diffbook', 'components', 'Sidebar.svelte');
    const existsFn = (p: string) => p === override;
    const result = resolveComponent('Sidebar', CWD, 'diffbook-svelte', existsFn);
    expect(result).toBe(override);
  });

  it('falls back to the provider component when no override exists', () => {
    const existsFn = () => false;
    // Use providerRoot to avoid createRequire resolution in tests.
    const providerRoot = '/fake/provider';
    const result = resolveComponent('Navbar', CWD, 'diffbook-svelte', existsFn, providerRoot);
    // Must not resolve into the user's .diffbook override dir.
    expect(result).not.toContain(resolve(CWD, '.diffbook'));
    // Provider path ends at the component source file name.
    expect(result.endsWith('Navbar.svelte')).toBe(true);
    // Should resolve from providerRoot.
    expect(result).toBe(resolve(providerRoot, 'src', 'Navbar.svelte'));
  });

  it('isSlot gates unknown component names', () => {
    expect(isSlot('Sidebar')).toBe(true);
    expect(isSlot('Nope')).toBe(false);
    expect(SLOTS).toContain('Search');
  });
});

describe('resolveThemeCss', () => {
  const overridePath = resolve(CWD, '.diffbook', 'themes', 'anthropic.css');

  it('prefers .diffbook/themes/<theme>.css when present', () => {
    const existsFn = (p: string) => p === overridePath;
    const readFn = (p: string) => (p === overridePath ? '.theme-anthropic{--x:1}' : '.provider{--y:2}');
    const css = resolveThemeCss('anthropic', CWD, undefined, existsFn, readFn);
    expect(css).toContain('--x:1');
    expect(css).not.toContain('--y:2');
  });

  it('falls back to the @import from diffbook-themes when no override exists', () => {
    const existsFn = () => false;
    // With no override and no readFn override, resolveThemeCss falls back to
    // the @import path (it does not call readFn for the fallback).
    const css = resolveThemeCss('anthropic', CWD, undefined, existsFn);
    expect(css).toContain('diffbook-themes/anthropic.css');
  });

  it('appends config.styles as a :root{} block', () => {
    const existsFn = () => false;
    const css = resolveThemeCss('default', CWD, { '--primary': 'oklch(0.6 0.2 250)', radius: '0.5rem' }, existsFn);
    expect(css).toContain(':root {');
    expect(css).toContain('--primary: oklch(0.6 0.2 250);');
    // Bare keys are prefixed with --.
    expect(css).toContain('--radius: 0.5rem;');
  });

  it('styleOverridesBlock returns empty string when no overrides', () => {
    expect(styleOverridesBlock(undefined)).toBe('');
    expect(styleOverridesBlock({})).toBe('');
  });
});

describe('buildThemeStylesCss', () => {
  const GLOBALS = '/app/styles/globals.css';
  const THEMES = '/themes';
  const mk = (raw: Record<string, unknown>) => Schema.decodeUnknownSync(DiffbookConfigSchema)(raw);

  it('imports the tailwind entry, @source globs, and the default theme by absolute path', () => {
    const css = buildThemeStylesCss(mk({ title: 'T', theme: 'default' }), CWD, GLOBALS, ['/app', '/prov'], THEMES);
    expect(css).toContain(`@import "${GLOBALS}";`);
    expect(css).toContain('@source "/app/**/*.{svelte,astro,ts,tsx,js,jsx,html,md,mdx}";');
    expect(css).toContain('@source "/prov/**/*.{svelte,astro,ts,tsx,js,jsx,html,md,mdx}";');
    expect(css).toContain(`@import "${resolve(THEMES, 'src', 'default.css')}";`);
    // No raw JS export — this is real CSS.
    expect(css).not.toContain('export');
  });

  it('imports the default theme AND the selected non-default theme', () => {
    const css = buildThemeStylesCss(mk({ title: 'T', theme: 'anthropic' }), CWD, GLOBALS, [], THEMES);
    expect(css).toContain(`@import "${resolve(THEMES, 'src', 'default.css')}";`);
    expect(css).toContain(`@import "${resolve(THEMES, 'src', 'anthropic.css')}";`);
  });

  it('prefers a .diffbook/themes/<name>.css override for the selected theme', () => {
    const override = resolve(CWD, '.diffbook', 'themes', 'anthropic.css');
    const existsFn = (p: string) => p === override;
    const css = buildThemeStylesCss(mk({ title: 'T', theme: 'anthropic' }), CWD, GLOBALS, [], THEMES, existsFn);
    expect(css).toContain(`@import "${override}";`);
  });

  it('appends config.styles :root overrides last', () => {
    const css = buildThemeStylesCss(
      mk({ title: 'T', theme: 'default', styles: { '--primary': 'red' } }),
      CWD,
      GLOBALS,
      [],
      THEMES,
    );
    expect(css).toContain(':root {');
    expect(css).toContain('--primary: red;');
    // overrides come after the theme import
    expect(css.indexOf(':root {')).toBeGreaterThan(css.indexOf('default.css'));
  });
});

describe('verifyOverrides contract guard', () => {
  const componentsDir = resolve(CWD, '.diffbook', 'components');

  it('returns empty array when no .diffbook/components/ exists', () => {
    const existsFn = () => false;
    const diags = verifyOverrides(CWD, { existsFn });
    expect(diags).toEqual([]);
  });

  it('errors on an unknown slot file', () => {
    const existsFn = (p: string) => p === componentsDir;
    const listFn = () => ['Widget.svelte'];
    const readFn = () => '<script></script>';
    const diags = verifyOverrides(CWD, { existsFn, listFn, readFn });
    expect(diags.length).toBe(1);
    expect(diags[0]!.severity).toBe('error');
    expect(diags[0]!.message).toContain('Widget');
    expect(diags[0]!.message).toContain('not a known diffbook slot');
  });

  it('warns when a known slot omits the typed *Props import', () => {
    const existsFn = (p: string) => p === componentsDir;
    const listFn = () => ['Sidebar.svelte'];
    const readFn = () => '<script lang="ts">let props = $props();</script>';
    const diags = verifyOverrides(CWD, { existsFn, listFn, readFn });
    expect(diags.length).toBe(1);
    expect(diags[0]!.severity).toBe('warning');
    expect(diags[0]!.message).toContain('SidebarProps');
  });

  it('accepts a known slot that imports its *Props type', () => {
    const existsFn = (p: string) => p === componentsDir;
    const listFn = () => ['Sidebar.svelte'];
    const readFn = () =>
      '<script lang="ts">import type { SidebarProps } from "diffbook-core/contracts"; let p: SidebarProps = $props();</script>';
    const diags = verifyOverrides(CWD, { existsFn, listFn, readFn });
    expect(diags.length).toBe(0);
  });

  it('REQUIRED_PROPS covers all known slots', () => {
    for (const slot of SLOTS) {
      expect(slot in REQUIRED_PROPS).toBe(true);
    }
  });
});
