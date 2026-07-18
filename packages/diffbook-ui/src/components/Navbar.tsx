// packages/diffbook-ui/src/components/Navbar.tsx
import { useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { mobileMenuOpen } from '../lib/stores.js';
import Search from './Search.js';
import ThemePicker from './ThemePicker.js';
import { Button } from './ui/button.js';
import DiffbookMark from './DiffbookMark.js';
import { Menu, Sun, Moon } from 'lucide-react';

export interface NavbarProps {
  title: string;
  logo?: string;
  nav: { text: string; link: string }[];
  showSearch: boolean;
  homeLink?: string;
  github?: string;
  showMenu?: boolean;
  showThemePicker?: boolean;
  /** Small label shown next to the title (e.g. "alpha", "beta"). */
  badge?: string;
}

// Toggle `.dark` on <html> and persist; the pre-paint boot script (diffbook-ui/lib/boot.ts)
// re-applies the saved mode before first paint.
const COLOR_MODE_KEY = 'diffbook:color-mode';

export default function Navbar({
  title,
  logo,
  nav,
  showSearch,
  homeLink = '/',
  github,
  showMenu = true,
  showThemePicker = false,
  badge,
}: NavbarProps) {
  const menuOpen = useStore(mobileMenuOpen);

  // VitePress-style navbar: its bottom border is transparent at the top of the page
  // (esp. over the landing hero) and fades in once scrolled. Toggle `.db-scrolled` on
  // <html>; the layout CSS gates the border on it. This is not flash-critical, so it
  // lives here (mounted island) rather than in the pre-paint boot script.
  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => root.classList.toggle('db-scrolled', window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Sidebar trigger. On desktop (lg+) the sidebar is a persistent column, so toggle
  // collapses/expands it (a persisted class on <html>, re-applied pre-paint by the boot
  // script). On mobile it opens/closes the drawer.
  function toggleSidebar() {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(min-width: 1024px)').matches) {
      const collapsed = document.documentElement.classList.toggle('db-sidebar-collapsed');
      try {
        localStorage.setItem('diffbook:sidebar-collapsed', collapsed ? '1' : '0');
      } catch {
        /* storage unavailable */
      }
    } else {
      mobileMenuOpen.set(!mobileMenuOpen.get());
    }
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem(COLOR_MODE_KEY, isDark ? 'dark' : 'light');
    } catch {
      /* storage unavailable — non-fatal */
    }
  }

  return (
    <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
      {showMenu && (
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent"
          aria-label="Toggle sidebar"
          aria-expanded={menuOpen}
          onClick={toggleSidebar}
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      <a href={homeLink} className="flex min-w-0 items-center gap-2 font-semibold">
        {logo ? (
          <img src={logo} alt={title} className="h-7 w-auto shrink-0" />
        ) : (
          // Default brand mark (diffbook book + git-branch) when no `logo` is configured.
          // Monotone via currentColor. Distinct from the ☰ sidebar trigger. Users
          // override via `logo:` in diffbook.yaml.
          <DiffbookMark className="h-7 w-7 shrink-0 text-primary" />
        )}
        <span className="truncate">{title}</span>
        {badge && (
          <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase leading-none tracking-wide text-primary">
            {badge}
          </span>
        )}
      </a>

      {showSearch && (
        <div className="ml-2 hidden w-56 sm:block lg:w-64">
          <Search />
        </div>
      )}

      <nav className="ml-auto hidden items-center gap-5 text-sm font-medium md:flex">
        {nav.map((item) => (
          <a key={item.link} href={item.link} className="text-muted-foreground transition-colors hover:text-foreground">
            {item.text}
          </a>
        ))}
      </nav>

      {/* `ml-auto` right-aligns this group on mobile (where the nav above is hidden and
          can't do it); at md+ the nav's own `ml-auto` takes over, so drop to a small gap. */}
      <div className="ml-auto flex items-center gap-1 md:ml-2">
        {showThemePicker && <ThemePicker />}

        <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Toggle theme" onClick={toggleTheme}>
          <Sun className="hidden h-[18px] w-[18px] dark:block" />
          <Moon className="block h-[18px] w-[18px] dark:hidden" />
        </Button>

        {github && (
          <a
            href={github}
            target="_blank"
            rel="noreferrer noopener"
            className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="GitHub"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" />
            </svg>
          </a>
        )}
      </div>
    </div>
  );
}

export { Navbar };
