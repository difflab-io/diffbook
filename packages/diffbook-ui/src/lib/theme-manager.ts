const THEME_CLASS_PREFIX = 'theme-';

const browser = typeof window !== 'undefined' && typeof document !== 'undefined';

/** Remove every `theme-*` class, add `theme-<name>` (skip the base "default"). */
export function applyThemeClass(theme: string): void {
  if (!browser) return;
  const root = document.documentElement;
  const toRemove: string[] = [];
  root.classList.forEach((cls) => {
    if (cls.startsWith(THEME_CLASS_PREFIX)) toRemove.push(cls);
  });
  for (const cls of toRemove) root.classList.remove(cls);
  if (theme && theme !== 'default') {
    root.classList.add(`${THEME_CLASS_PREFIX}${theme}`);
  }
}
