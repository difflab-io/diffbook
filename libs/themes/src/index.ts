import { fileURLToPath } from 'node:url';

/** Every bundled theme name. `default` is the base substrate (also seeds :root/.dark). */
export const themeNames = [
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

export type ThemeName = (typeof themeNames)[number];

/**
 * Registry: theme name -> absolute file path of its single CSS file.
 * Resolved relative to this module so the CLI/build can read the source.
 */
export const themes: Record<string, string> = Object.fromEntries(
  themeNames.map((name) => [name, fileURLToPath(new URL(`./${name}.css`, import.meta.url))]),
);

/** Bare package-specifier import path for a theme (for `@import` in generated CSS). */
export function themeImportSpecifier(name: string): string {
  const resolved = (themeNames as readonly string[]).includes(name) ? name : 'default';
  return `diffbook-themes/${resolved}.css`;
}

/** Resolve a theme name -> its CSS file path, falling back to `default`. */
export function resolveThemeCss(name: string): string {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- `default` is always present
  return themes[name] ?? themes['default']!;
}

/** Whether `name` is a bundled theme. */
export function isKnownTheme(name: string): name is ThemeName {
  return name in themes;
}
