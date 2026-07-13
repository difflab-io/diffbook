import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import type { DiffbookConfig } from '../config/schema.js';

/**
 * Build the CSS payload for `virtual:diffbook/theme`:
 *   1. @import the selected single-file theme from diffbook-themes (falls back to default).
 *   2. Emit `config.styles` token overrides as a :root{} block appended AFTER the theme
 *      so user overrides win by cascade order.
 */
export function buildThemeCss(config: DiffbookConfig): string {
  const themeImport = `@import "diffbook-themes/${resolveThemeName(config.theme)}.css";`;
  const overrides = styleOverridesBlock(config.styles);
  return overrides ? `${themeImport}\n${overrides}\n` : `${themeImport}\n`;
}

/**
 * Resolve the theme CSS source for `virtual:diffbook/theme`, checking
 * `.diffbook/themes/<theme>.css` override FIRST, else falling back to the
 * standard `@import` from diffbook-themes. Appends `config.styles` token
 * overrides as a `:root{}` block in both cases.
 *
 * `existsFn`/`readFn` are injectable for testing.
 * (_shared-contract.md: theme CSS + config.styles :root overrides.)
 */
export function resolveThemeCss(
  theme: string,
  cwd: string,
  styles?: Record<string, string>,
  existsFn: (p: string) => boolean = existsSync,
  readFn: (p: string) => string = (p) => readFileSync(p, 'utf-8'),
): string {
  const userPath = resolve(cwd, '.diffbook', 'themes', `${theme}.css`);
  if (existsFn(userPath)) {
    // User override: inline the CSS file content directly.
    const base = readFn(userPath);
    const overrides = styleOverridesBlock(styles);
    return overrides ? `${base}\n${overrides}\n` : base;
  }
  // No override: use @import from diffbook-themes (existing behavior).
  const themeImport = `@import "diffbook-themes/${resolveThemeName(theme)}.css";`;
  const overrides = styleOverridesBlock(styles);
  return overrides ? `${themeImport}\n${overrides}\n` : `${themeImport}\n`;
}

/**
 * Build the CSS payload for `virtual:diffbook/theme` with `.diffbook/` override
 * precedence. Delegates to `resolveThemeCss` which checks the user override
 * directory first.
 */
export function buildThemeCssWithOverrides(config: DiffbookConfig, cwd: string): string {
  return resolveThemeCss(config.theme, cwd, config.styles);
}

/**
 * Resolve `diffbook-themes/<name>.css` to an absolute filesystem path so it can be
 * `@import`ed from a virtual CSS module (which has no importer directory for bare
 * specifier resolution). Prefers a pre-resolved `themesRoot` (the CLI resolves it
 * from its own node_modules to bridge pnpm strict isolation); falls back to
 * createRequire from this module. `resolveFn` is injectable for testing.
 */
export function resolveThemeFilePath(
  name: string,
  themesRoot?: string,
  resolveFn: (spec: string) => string = createRequire(import.meta.url).resolve,
): string {
  if (themesRoot) return resolve(themesRoot, 'src', `${name}.css`);
  return resolveFn(`diffbook-themes/${name}.css`);
}

/**
 * Build the REAL CSS for `virtual:diffbook/styles.css` (FIX 2). Composed so Vite +
 * @tailwindcss/vite process it as a stylesheet:
 *   1. `@import '<globalsCss>'` — the Tailwind v4 entry (@import 'tailwindcss';
 *      @theme inline; ...). It also seeds the base/default OKLCH tokens.
 *   2. When a non-default theme is selected, `@import` the selected theme
 *      (`.diffbook/themes/<name>.css` override FIRST, else diffbook-themes/<name>.css)
 *      so its `.theme-<name>` block is available for the class on <html>.
 *   3. `config.styles` :root{} overrides appended LAST so they win by cascade order.
 *
 * All `@import`s use absolute paths so they resolve without an importer directory.
 * `existsFn`/`resolveFn` are injectable for testing.
 */
export function buildThemeStylesCss(
  config: DiffbookConfig,
  cwd: string,
  globalsCss: string,
  sourceDirs: readonly string[] = [],
  themesRoot?: string,
  existsFn: (p: string) => boolean = existsSync,
  resolveFn: (spec: string) => string = createRequire(import.meta.url).resolve,
): string {
  const cssImport = (abs: string) => `@import ${JSON.stringify(abs)};`;
  // Resolve a theme by name, preferring a .diffbook/themes/<name>.css override.
  const themeFile = (name: string): string => {
    const userPath = resolve(cwd, '.diffbook', 'themes', `${name}.css`);
    return existsFn(userPath) ? userPath : resolveThemeFilePath(name, themesRoot, resolveFn);
  };

  // 1) All `@import` first — CSS requires @import to precede other rules. globals.css
  //    carries `@import 'tailwindcss'` + `@theme inline` + `@custom-variant dark`; the
  //    theme files carry the OKLCH tokens (default seeds :root, the selected theme adds
  //    its `.theme-<name>` block). Absolute paths resolve without an importer dir.
  const parts: string[] = [cssImport(globalsCss), cssImport(themeFile('default'))];
  const themeName = resolveThemeName(config.theme);
  if (themeName !== 'default') parts.push(cssImport(themeFile(themeName)));

  // When the theme picker is enabled, every theme's `.theme-<name>` block must be
  // present so the navbar picker (and the static swatch gallery on the Theming page)
  // can switch to / preview ANY theme at runtime — not just the config-selected one.
  // Import the remaining known themes (default + active already added above).
  if (config.themePicker) {
    for (const name of KNOWN_THEMES) {
      if (name !== 'default' && name !== themeName) parts.push(cssImport(themeFile(name)));
    }
  }

  // 2) Tailwind v4 content detection: explicitly scan the provider components + app
  //    templates + user .diffbook overrides so utility classes are emitted. Absolute
  //    globs with an explicit extension set (Tailwind's bare-directory heuristic skips
  //    .svelte). This ONLY resolves when this CSS is a REAL file on disk (the integration
  //    writes it to .diffbook/.cache) — a \0-virtual module has no base dir for @source.
  for (const dir of sourceDirs) {
    parts.push(`@source ${JSON.stringify(`${dir}/**/*.{svelte,astro,ts,tsx,js,jsx,html,md,mdx}`)};`);
  }
  parts.push(`@source ${JSON.stringify(`${resolve(cwd, '.diffbook', 'components')}/**/*.{svelte,ts,js}`)};`);

  // 3) config.styles :root{} overrides LAST so they win by cascade order.
  const overrides = styleOverridesBlock(config.styles);
  if (overrides) parts.push(overrides);

  return `${parts.join('\n')}\n`;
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

export const KNOWN_THEMES = [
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
] as const;

/** Resolve a theme name, falling back to `default` for unknown values. */
export function resolveThemeName(theme: string): string {
  return (KNOWN_THEMES as readonly string[]).includes(theme) ? theme : 'default';
}
