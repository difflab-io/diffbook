import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { themeNames, themes } from '../src/themes/index.js';
import { resolveThemeNames } from '../src/theme.js';

describe('themes registry', () => {
  it('registers all 11 built-in themes', () => {
    expect(themeNames).toHaveLength(11);
    expect(new Set(themeNames)).toEqual(
      new Set([
        'default',
        'slate',
        'rose',
        'green',
        'graphite',
        'vitepress',
        'anthropic',
        'openai',
        'lambda',
        'anycloud',
        'supabase',
      ]),
    );
  });

  it('every theme resolves to an existing CSS file', () => {
    for (const name of themeNames) {
      expect(existsSync(themes[name]!)).toBe(true);
    }
  });

  it('resolveThemeNames lists built-ins with default first (no override dir)', () => {
    const names = resolveThemeNames('/nonexistent-cwd', () => []);
    expect(names[0]).toBe('default');
    expect(names).toHaveLength(11);
  });
});
