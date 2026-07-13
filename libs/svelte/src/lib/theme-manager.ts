import { setMode, systemPrefersMode } from 'mode-watcher';

export type ColorMode = 'light' | 'dark' | 'system';

export interface DiffbookSettings {
  theme: string;
  colorMode: ColorMode;
}

const STORAGE_KEY = 'diffbook:settings';
const THEME_CLASS_PREFIX = 'theme-';

const browser = typeof window !== 'undefined' && typeof document !== 'undefined';

const DEFAULT_SETTINGS: DiffbookSettings = {
  theme: 'default',
  colorMode: 'system',
};

export function loadSettings(): DiffbookSettings {
  if (!browser) return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return {
      ...DEFAULT_SETTINGS,
      ...(JSON.parse(raw) as Partial<DiffbookSettings>),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: DiffbookSettings): void {
  if (!browser) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable -- non-fatal */
  }
}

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

/** Toggle the `.dark` class; delegate "system" resolution to mode-watcher. */
export function applyColorMode(mode: ColorMode): void {
  if (!browser) return;
  if (mode === 'system') {
    setMode('system');
    const resolved = systemPrefersMode.current ?? 'light';
    document.documentElement.classList.toggle('dark', resolved === 'dark');
  } else {
    setMode(mode);
    document.documentElement.classList.toggle('dark', mode === 'dark');
  }
}

export class ThemeManager {
  private settings: DiffbookSettings;

  constructor(initial?: Partial<DiffbookSettings>) {
    this.settings = { ...loadSettings(), ...initial };
  }

  get current(): DiffbookSettings {
    return { ...this.settings };
  }

  /** Apply theme + color mode to <html> and persist. */
  apply(next?: Partial<DiffbookSettings>): void {
    if (next) this.settings = { ...this.settings, ...next };
    applyThemeClass(this.settings.theme);
    applyColorMode(this.settings.colorMode);
    saveSettings(this.settings);
  }

  setTheme(theme: string): void {
    this.apply({ theme });
  }

  setColorMode(colorMode: ColorMode): void {
    this.apply({ colorMode });
  }
}

/** Singleton convenience for islands that just need "apply persisted settings". */
export const themeManager = new ThemeManager();
