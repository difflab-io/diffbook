import { describe, it, expect } from 'vitest';
import { KNOWN_THEMES, resolveThemeName, resolveThemeNames, styleOverridesBlock } from '../src/theme.js';

describe('KNOWN_THEMES', () => {
  it('registers all 52 built-in theme names', () => {
    expect(KNOWN_THEMES.length).toBe(52);
    expect(new Set(KNOWN_THEMES)).toEqual(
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
});

describe('resolveThemeName', () => {
  it('returns a known theme unchanged', () => {
    expect(resolveThemeName('anthropic')).toBe('anthropic');
  });
  it('falls back to default for an unknown theme', () => {
    expect(resolveThemeName('does-not-exist')).toBe('default');
  });
});

describe('resolveThemeNames', () => {
  it('lists all 52 built-ins with default ordered first (no overrides dir)', () => {
    const names = resolveThemeNames('/nonexistent-cwd', () => []);
    expect(names[0]).toBe('default');
    expect(new Set(names)).toEqual(new Set(KNOWN_THEMES));
  });

  it('merges .diffbook/themes overrides after the built-ins, dedup, default first', () => {
    const names = resolveThemeNames('/proj', () => ['custom', 'default']);
    expect(names[0]).toBe('default');
    expect(names).toContain('custom');
    // dedup: default appears once
    expect(names.filter((n) => n === 'default').length).toBe(1);
  });
});

describe('styleOverridesBlock', () => {
  it('is empty when styles are absent or empty', () => {
    expect(styleOverridesBlock(undefined)).toBe('');
    expect(styleOverridesBlock({})).toBe('');
  });

  it('normalizes bare var names and emits a :root block', () => {
    const block = styleOverridesBlock({ background: 'oklch(1 0 0)', '--radius': '1rem' });
    expect(block.startsWith(':root {')).toBe(true);
    expect(block.includes('--background: oklch(1 0 0);')).toBe(true);
    expect(block.includes('--radius: 1rem;')).toBe(true);
  });
});
