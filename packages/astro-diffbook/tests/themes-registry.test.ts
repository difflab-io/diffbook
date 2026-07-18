import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { themeNames, themes } from '../src/themes/index.js';
import { resolveThemeNames } from '../src/theme.js';

describe('themes registry', () => {
  it('registers all 52 built-in themes', () => {
    expect(themeNames).toHaveLength(52);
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
        'vercel',
        'claude',
        'anyscale',
        'amber-minimal',
        'amethyst-haze',
        'bold-tech',
        'bubblegum',
        'caffeine',
        'candyland',
        'catppuccin',
        'claymorphism',
        'clean-slate',
        'cosmic-night',
        'cyberpunk',
        'darkmatter',
        'doom-64',
        'elegant-luxury',
        'kodama-grove',
        'midnight-bloom',
        'mocha-mousse',
        'modern-minimal',
        'mono',
        'nature',
        'neo-brutalism',
        'northern-lights',
        'notebook',
        'ocean-breeze',
        'pastel-dreams',
        'perpetuity',
        'quantum-rose',
        'retro-arcade',
        'sage-garden',
        'soft-pop',
        'solar-dusk',
        'starry-night',
        'sunset-horizon',
        't3-chat',
        'tangerine',
        'twitter',
        'vintage-paper',
        'violet-bloom',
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
    expect(names).toHaveLength(52);
  });
});
