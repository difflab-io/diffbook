import { useEffect, useState, type ReactNode } from 'react';
import { Menu, Search } from 'lucide-react';
import { Button } from '@cloudvoyant/helical-react';
import { DiffbookMark } from '@diffbook/ui';

export interface BookNavbarProps {
  title: string;
  logo?: string;
  nav: { text: string; link: string }[];
  homeLink?: string;
  github?: string;
  searchLink?: string;
  showMenu?: boolean;
  sidebarCollapsed?: boolean;
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
  appearanceControl?: ReactNode;
  breadcrumbs?: ReactNode;
  badge?: string;
}

export function BookNavbar({
  title,
  logo,
  nav,
  homeLink = '/',
  github,
  searchLink,
  showMenu = true,
  sidebarCollapsed = false,
  mobileMenuOpen = false,
  onToggleMobileMenu,
  appearanceControl,
  breadcrumbs,
  badge,
}: BookNavbarProps) {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  function toggleSidebar() {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(min-width: 1024px)').matches) {
      const collapsed = document.documentElement.classList.toggle('db-sidebar-collapsed');
      try {
        localStorage.setItem('diffbook:sidebar-collapsed', collapsed ? '1' : '0');
      } catch {
        /* storage unavailable */
      }
      document.dispatchEvent(new CustomEvent<boolean>('diffbook:sidebar-change', { detail: collapsed }));
    } else {
      onToggleMobileMenu?.();
    }
  }

  return (
    <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
      {showMenu && (
        <Button
          variant="text"
          color="secondary"
          size="icon"
          className="h-9 w-9"
          aria-label="Toggle sidebar"
          aria-expanded={isDesktop ? !sidebarCollapsed : mobileMenuOpen}
          onClick={toggleSidebar}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
      )}

      <a href={homeLink} className="flex min-w-0 items-center gap-2 font-semibold">
        {logo ? (
          <img src={logo} alt={title} className="h-7 w-auto shrink-0" />
        ) : (
          <DiffbookMark className="h-7 w-7 shrink-0 text-primary" />
        )}
        <span className="truncate">{title}</span>
        {badge && (
          <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase leading-none tracking-wide text-primary">
            {badge}
          </span>
        )}
      </a>

      {breadcrumbs && <div className="hidden min-w-0 flex-1 md:block">{breadcrumbs}</div>}

      <nav className="ml-auto hidden items-center gap-5 text-sm font-medium md:flex">
        {nav.map((item) => (
          <a key={item.link} href={item.link} className="text-muted-foreground transition-colors hover:text-foreground">
            {item.text}
          </a>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1 md:ml-2">
        {searchLink && (
          <a
            href={searchLink}
            aria-label="Search"
            title="Search (⌘K)"
            className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>
        )}
        {appearanceControl}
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
