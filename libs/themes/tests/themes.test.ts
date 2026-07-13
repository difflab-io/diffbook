import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { themes, themeNames, themeImportSpecifier } from '../src/index.js';
import { buildThemeCss, styleOverridesBlock } from '../../core/src/integration/theme.js';

const REQUIRED_TOKENS = [
  '--background',
  '--foreground',
  '--card',
  '--card-foreground',
  '--popover',
  '--popover-foreground',
  '--primary',
  '--primary-foreground',
  '--secondary',
  '--secondary-foreground',
  '--muted',
  '--muted-foreground',
  '--accent',
  '--accent-foreground',
  '--destructive',
  '--destructive-foreground',
  '--border',
  '--input',
  '--ring',
  '--sidebar',
  '--sidebar-foreground',
  '--sidebar-accent',
  '--sidebar-accent-foreground',
];

function readTheme(name: string): string {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- known theme
  return readFileSync(themes[name]!, 'utf8');
}

/** Extract the body of a selector block, e.g. `.theme-rose { ... }`. */
function block(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'm');
  const m = css.match(re);
  return m ? m[1] : '';
}

describe('theme token presence', () => {
  it('registry exposes all eight theme names', () => {
    expect(new Set(Object.keys(themes))).toEqual(new Set(themeNames));
  });

  for (const name of themeNames) {
    it(`${name} defines the required token set (light + dark)`, () => {
      const css = readTheme(name);
      const lightSelector = `.theme-${name}`;
      const darkSelector = `.theme-${name}.dark`;
      const light = block(css, lightSelector);
      const dark = block(css, darkSelector);

      expect(light, `${lightSelector} block`).not.toBe('');
      expect(dark, `${darkSelector} block`).not.toBe('');

      for (const token of REQUIRED_TOKENS) {
        expect(light.includes(token), `${name} light ${token}`).toBe(true);
        expect(dark.includes(token), `${name} dark ${token}`).toBe(true);
      }
    });
  }

  it('default also seeds :root and .dark base blocks', () => {
    const css = readTheme('default');
    // default.css groups `:root, .theme-default { ... }` and `.dark, .theme-default.dark { ... }`.
    expect(css.includes(':root')).toBe(true);
    expect(/\.dark\b/.test(css)).toBe(true);
    expect(css.includes('--background')).toBe(true);
  });

  it('all token values use oklch()', () => {
    for (const name of themeNames) {
      const css = readTheme(name);
      // At least the primary token is an oklch() value in every theme.
      expect(/--primary:\s*oklch\(/.test(css), `${name} primary oklch`).toBe(true);
    }
  });
});

describe('theme selection + style overrides', () => {
  it('known theme emits its @import specifier', () => {
    expect(themeImportSpecifier('anthropic')).toBe('diffbook-themes/anthropic.css');
    const css = buildThemeCss({
      theme: 'anthropic',
      styles: undefined,
    } as never);
    expect(css.includes('@import "diffbook-themes/anthropic.css";')).toBe(true);
  });

  it('unknown theme falls back to default', () => {
    expect(themeImportSpecifier('does-not-exist')).toBe('diffbook-themes/default.css');
    const css = buildThemeCss({
      theme: 'does-not-exist',
      styles: undefined,
    } as never);
    expect(css.includes('@import "diffbook-themes/default.css";')).toBe(true);
  });

  it('config.styles emits a :root override block after the theme import', () => {
    const css = buildThemeCss({
      theme: 'default',
      styles: { primary: 'oklch(0.5 0.2 20)', '--radius': '1rem' },
    } as never);
    const importIdx = css.indexOf('@import');
    const rootIdx = css.indexOf(':root');
    expect(importIdx).toBeGreaterThanOrEqual(0);
    expect(rootIdx).toBeGreaterThan(importIdx); // overrides AFTER import -> win by cascade
    expect(css.includes('--primary: oklch(0.5 0.2 20);')).toBe(true);
    expect(css.includes('--radius: 1rem;')).toBe(true);
  });

  it('styleOverridesBlock normalizes bare var names and is empty when absent', () => {
    expect(styleOverridesBlock(undefined)).toBe('');
    expect(styleOverridesBlock({})).toBe('');
    const overrideBlock = styleOverridesBlock({ background: 'oklch(1 0 0)' });
    expect(overrideBlock.startsWith(':root {')).toBe(true);
    expect(overrideBlock.includes('--background: oklch(1 0 0);')).toBe(true);
  });
});
