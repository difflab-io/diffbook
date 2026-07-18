import { fileURLToPath } from 'node:url';

/** Every bundled theme name. `default` is the base substrate (also seeds :root/.dark). */
export const themeNames = [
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

export type ThemeName = (typeof themeNames)[number];

/** Registry: theme name -> absolute file path of its single CSS file. */
export const themes: Record<string, string> = Object.fromEntries(
  themeNames.map((name) => [name, fileURLToPath(new URL(`./${name}.css`, import.meta.url))]),
);

/** Resolve a theme name -> its CSS file path, falling back to `default`. */
export function resolveThemeCss(name: string): string {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- `default` is always present
  return themes[name] ?? themes['default']!;
}

/** Whether `name` is a bundled theme. */
export function isKnownTheme(name: string): name is ThemeName {
  return name in themes;
}
