import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DiffbookOptions } from './options.js';

const require = createRequire(import.meta.url);

// Package-local themes dir. This module builds to dist/theme.js; the shipped CSS lives
// under src/themes (declared in package.json "files"), i.e. ../src/themes from dist.
const HERE = dirname(fileURLToPath(import.meta.url));
const THEMES_DIR = resolve(HERE, '..', 'src', 'themes');

export const KNOWN_THEMES = [
  // shadcn base
  'default',
  'slate',
  'rose',
  'green',
  // tweakcn preset library (alphabetical)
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
  // brand + tool themes
  'anthropic',
  'openai',
  'claude',
  'anyscale',
  'supabase',
  'vercel',
  'lambda',
  'anycloud',
  'graphite',
  'vitepress',
] as const;

/** Resolve a theme name, falling back to `default` for unknown values. */
export function resolveThemeName(theme: string): string {
  return (KNOWN_THEMES as readonly string[]).includes(theme) ? theme : 'default';
}

/** Absolute path to a bundled theme CSS file. */
export function themeFilePath(name: string): string {
  return resolve(THEMES_DIR, `${resolveThemeName(name)}.css`);
}

/** Serialize `config.styles` (cssVar -> value) into a `:root{ --var: value; }` block. */
export function styleOverridesBlock(styles: Record<string, string> | undefined): string {
  if (!styles) return '';
  const entries = Object.entries(styles);
  if (entries.length === 0) return '';
  const decls = entries
    .map(([name, value]) => {
      const varName = name.startsWith('--') ? name : `--${name}`;
      return `  ${varName}: ${value};`;
    })
    .join('\n');
  return `:root {\n${decls}\n}`;
}

/** List theme names for the client picker: built-ins + `.diffbook/themes/*.css` overrides. */
export function resolveThemeNames(cwd: string, listFn: (dir: string) => string[] = listCssNames): string[] {
  const builtin = [...KNOWN_THEMES];
  const overrides = listFn(resolve(cwd, '.diffbook', 'themes'));
  const seen = new Set<string>();
  const names: string[] = [];
  for (const name of [...builtin, ...overrides]) {
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  }
  names.sort((a, b) => (a === 'default' ? -1 : b === 'default' ? 1 : 0));
  return names;
}

function listCssNames(dir: string): string[] {
  try {
    return require('node:fs')
      .readdirSync(dir)
      .filter((f: string) => f.endsWith('.css'))
      .map((f: string) => f.slice(0, -'.css'.length));
  } catch {
    return [];
  }
}

/**
 * Build the REAL CSS written to the .diffbook/.cache stylesheet, composed so
 * Vite + @tailwindcss/vite process it:
 *   1. @import globals.css (Tailwind entry + @theme inline + @custom-variant dark)
 *   2. @import default theme, then the selected theme; when themePicker, all themes
 *   3. @source globs over the app components + user overrides
 *   4. config.styles :root overrides last (win by cascade)
 * All @imports use absolute paths so they resolve without an importer dir.
 */
export function buildThemeStylesCss(
  config: DiffbookOptions,
  cwd: string,
  globalsCss: string,
  sourceDirs: readonly string[] = [],
  existsFn: (p: string) => boolean = existsSync,
): string {
  const cssImport = (abs: string) => `@import ${JSON.stringify(abs)};`;
  const themeFile = (name: string): string => {
    const userPath = resolve(cwd, '.diffbook', 'themes', `${name}.css`);
    return existsFn(userPath) ? userPath : themeFilePath(name);
  };

  const parts: string[] = [cssImport(globalsCss), cssImport(themeFile('default'))];
  const themeName = resolveThemeName(config.theme);
  if (themeName !== 'default') parts.push(cssImport(themeFile(themeName)));

  if (config.themePicker) {
    for (const name of KNOWN_THEMES) {
      if (name !== 'default' && name !== themeName) parts.push(cssImport(themeFile(name)));
    }
  }

  for (const dir of sourceDirs) {
    parts.push(`@source ${JSON.stringify(`${dir}/**/*.{svelte,astro,ts,tsx,js,jsx,html,md,mdx}`)};`);
  }
  parts.push(`@source ${JSON.stringify(`${resolve(cwd, '.diffbook', 'components')}/**/*.{tsx,jsx,ts,js}`)};`);

  const overrides = styleOverridesBlock(config.styles);
  if (overrides) parts.push(overrides);

  return `${parts.join('\n')}\n`;
}
