// packages/diffbook-ui/src/components/ThemePicker.tsx
import { useEffect, useRef, useState } from 'react';
import themesData from 'virtual:diffbook/themes';
import { applyThemeClass } from '../lib/theme-manager.js';
import { Palette, Check } from 'lucide-react';

const THEME_KEY = 'diffbook:theme';

export type ThemePickerProps = Record<string, never>;

function readInitial(): string {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved) return saved;
    } catch {
      /* storage unavailable */
    }
  }
  return themesData.active ?? 'default';
}

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function ThemePicker() {
  // Available theme names (`default` first) come from the virtual module.
  const names = themesData.names ?? [];

  // Current selection: persisted pick (if any) wins over the config-set active theme.
  const [active, setActive] = useState<string>(readInitial);
  const [open, setOpen] = useState(false);
  const menuRootRef = useRef<HTMLDivElement>(null);

  function selectTheme(name: string): void {
    applyThemeClass(name);
    try {
      window.localStorage.setItem(THEME_KEY, name);
    } catch {
      /* storage unavailable — non-fatal */
    }
    setActive(name);
    setOpen(false);
  }

  // Close the menu on an outside click or Escape while it is open.
  useEffect(() => {
    function onWindowClick(event: MouseEvent): void {
      const root = menuRootRef.current;
      if (!root) return;
      if (event.target instanceof Node && !root.contains(event.target)) setOpen(false);
    }
    function onKeydown(event: KeyboardEvent): void {
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('click', onWindowClick);
    window.addEventListener('keydown', onKeydown);
    return () => {
      window.removeEventListener('click', onWindowClick);
      window.removeEventListener('keydown', onKeydown);
    };
  }, []);

  return (
    <div className="relative" ref={menuRootRef}>
      <button
        type="button"
        className="flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-accent"
        aria-label="Pick theme"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Palette className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          className="absolute right-0 z-50 mt-2 max-h-[70vh] min-w-40 overflow-y-auto overscroll-contain rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
          role="menu"
        >
          {names.map((name) => (
            <button
              key={name}
              type="button"
              role="menuitemradio"
              aria-checked={name === active}
              className="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground"
              onClick={() => selectTheme(name)}
            >
              <span>{capitalize(name)}</span>
              {name === active && <Check className="h-4 w-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export { ThemePicker };
