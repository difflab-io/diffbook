import { useEffect, useState, type ReactNode } from 'react';
import { Menu, Search } from 'lucide-react';
import {
  Badge,
  Button,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarMenu,
  NavbarMenuItem,
  NavbarMenuLink,
  NavbarMenuList,
  NavbarProvider,
} from '@cloudvoyant/helical-react';
import { cn } from '@cloudvoyant/helical-ui';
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
  className?: string;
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
  className,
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
    <NavbarProvider>
      <Navbar
        variant="sticky"
        className={cn(
          'db-topnav z-40 h-14 justify-start gap-3 border-transparent bg-background px-4 sm:px-6 data-[scrolled=true]:border-border data-[scrolled=true]:bg-background data-[scrolled=true]:shadow-none',
          className,
        )}
      >
        <NavbarBrand className="gap-3">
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
              <img src={logo} alt={title} className="h-5 w-auto shrink-0" />
            ) : (
              <DiffbookMark className="h-5 w-5 shrink-0 text-primary" />
            )}
            <span className="truncate">{title}</span>
            {badge && (
              <Badge variant="subtle" color="primary" size="sm" className="shrink-0 uppercase">
                {badge}
              </Badge>
            )}
          </a>
        </NavbarBrand>

        {breadcrumbs && <div className="hidden min-w-0 flex-1 md:block">{breadcrumbs}</div>}

        {nav.length > 0 && (
          <NavbarMenu placement="right" className="ml-auto">
            <NavbarMenuList>
              {nav.map((item) => (
                <NavbarMenuItem key={item.link} value={item.link}>
                  <NavbarMenuLink href={item.link}>{item.text}</NavbarMenuLink>
                </NavbarMenuItem>
              ))}
            </NavbarMenuList>
          </NavbarMenu>
        )}

        <NavbarActions className={cn('flex gap-1', nav.length > 0 ? 'ml-auto md:ml-2' : 'ml-auto')}>
          {searchLink && (
            <Button asChild variant="text" color="secondary" size="icon" className="h-9 w-9">
              <a href={searchLink} aria-label="Search" title="Search (⌘K)">
                <Search className="h-[18px] w-[18px]" aria-hidden="true" />
              </a>
            </Button>
          )}
          {appearanceControl}
          {github && (
            <Button asChild variant="text" color="secondary" size="icon" className="h-9 w-9">
              <a href={github} target="_blank" rel="noreferrer noopener" aria-label="GitHub">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" />
                </svg>
              </a>
            </Button>
          )}
        </NavbarActions>
      </Navbar>
    </NavbarProvider>
  );
}
