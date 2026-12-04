import { useState, type CSSProperties, type ReactNode } from 'react';
import { Dialog, DialogBackdrop, DialogContent, DialogDismiss, DialogTitle, Scroll } from '@cloudvoyant/helical-react';
import { cn } from '@cloudvoyant/helical-ui';
import { DiffbookMark } from '@diffbook/ui';
import { X } from 'lucide-react';

export interface NavNode {
  label: string;
  link?: string;
  items?: NavNode[];
}

export interface SidebarLinkProps {
  href: string;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
  'aria-current'?: 'page';
  children: ReactNode;
}

export type SidebarLinkComponent = (props: SidebarLinkProps) => ReactNode;

const DefaultSidebarLink: SidebarLinkComponent = ({ href, children, ...rest }) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

export interface BookSidebarProps {
  nav: NavNode[];
  currentPath: string;
  title?: string;
  homeLink?: string;
  linkComponent?: SidebarLinkComponent;
  mobile?: boolean;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
}

const BASE_INDENT_REM = 0.75;
const NESTED_INDENT_REM = 0.75;

function Caret({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 8 8"
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-2.5 transition-transform duration-200', open && 'rotate-90')}
    >
      <path d="M2.5 1 6 4 2.5 7Z" />
    </svg>
  );
}

function CollapsibleGroup({
  node,
  depth,
  currentPath,
  isActive,
  closeDrawer,
  Link,
}: {
  node: NavNode;
  depth: number;
  currentPath: string;
  isActive: (link: string | undefined) => boolean;
  closeDrawer: () => void;
  Link: SidebarLinkComponent;
}) {
  const storageKey = `db-sidebar:${node.label}:${node.link ?? ''}`;
  const [open, setOpen] = useState(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved !== null) return saved === 'true';
    } catch {
      /* storage unavailable */
    }
    return depth === 0;
  });

  function toggle() {
    const next = !open;
    setOpen(next);
    try {
      sessionStorage.setItem(storageKey, String(next));
    } catch {
      /* storage unavailable */
    }
  }

  const active = isActive(node.link);

  return (
    <li className="group/row relative text-sm text-foreground">
      <div
        className={cn(
          'flex min-w-0 items-start transition-colors hover:bg-accent/60 hover:text-accent-foreground',
          active && 'bg-accent text-accent-foreground',
        )}
      >
        {node.link ? (
          <>
            <Link
              href={node.link}
              className={cn('flex min-h-6 min-w-0 flex-1 items-start py-2', active && 'font-semibold')}
              style={{ paddingLeft: `${BASE_INDENT_REM + depth * NESTED_INDENT_REM}rem` }}
              aria-current={active ? 'page' : undefined}
              onClick={closeDrawer}
            >
              <span className="min-w-0 leading-tight break-words">{node.label}</span>
            </Link>
            <button
              type="button"
              onClick={toggle}
              className="mt-1.5 mr-1 flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground/70 transition-colors hover:text-foreground"
              aria-expanded={open}
              aria-label={`${open ? 'Collapse' : 'Expand'} ${node.label}`}
            >
              <Caret open={open} />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={toggle}
            className="flex min-h-6 w-full items-start py-2 pr-2 text-left"
            style={{ paddingLeft: `${BASE_INDENT_REM + depth * NESTED_INDENT_REM}rem` }}
            aria-expanded={open}
          >
            <span className="min-w-0 flex-1 leading-tight break-words">{node.label}</span>
            <span className="ml-1 flex size-4 shrink-0 items-center justify-center text-muted-foreground/70">
              <Caret open={open} />
            </span>
          </button>
        )}
      </div>
      {open && node.items && node.items.length > 0 && (
        <NavTree
          nodes={node.items}
          depth={depth + 1}
          currentPath={currentPath}
          isActive={isActive}
          closeDrawer={closeDrawer}
          Link={Link}
        />
      )}
    </li>
  );
}

function NavTree({
  nodes,
  depth = 0,
  currentPath,
  isActive,
  closeDrawer,
  Link,
}: {
  nodes: NavNode[];
  depth?: number;
  currentPath: string;
  isActive: (link: string | undefined) => boolean;
  closeDrawer: () => void;
  Link: SidebarLinkComponent;
}) {
  return (
    <ul className="space-y-0.5">
      {nodes.map((node, index) => {
        if (node.items && node.items.length > 0) {
          return (
            <CollapsibleGroup
              key={`${node.label}-${node.link ?? index}`}
              node={node}
              depth={depth}
              currentPath={currentPath}
              isActive={isActive}
              closeDrawer={closeDrawer}
              Link={Link}
            />
          );
        }
        const active = isActive(node.link);
        return (
          <li key={`${node.label}-${node.link ?? index}`} className="text-sm text-foreground">
            {node.link ? (
              <Link
                href={node.link}
                className={cn(
                  'flex min-h-6 min-w-0 items-start py-2 pr-3 transition-colors hover:bg-accent/60 hover:text-accent-foreground',
                  active && 'bg-accent font-semibold text-accent-foreground',
                )}
                style={{ paddingLeft: `${BASE_INDENT_REM + depth * NESTED_INDENT_REM}rem` }}
                aria-current={active ? 'page' : undefined}
                onClick={closeDrawer}
              >
                <span className="min-w-0 leading-tight break-words">{node.label}</span>
              </Link>
            ) : (
              <span
                className="flex min-h-6 items-start py-2 pr-3 text-muted-foreground"
                style={{ paddingLeft: `${BASE_INDENT_REM + depth * NESTED_INDENT_REM}rem` }}
              >
                {node.label}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function normalizePath(value: string): string {
  return value.replace(/\/+$/, '') || '/';
}

export function BookSidebar({
  nav,
  currentPath,
  title,
  homeLink = '/',
  linkComponent: Link = DefaultSidebarLink,
  mobile = false,
  mobileOpen = false,
  onMobileOpenChange,
}: BookSidebarProps) {
  const normalizedCurrent = normalizePath(currentPath);
  const isActive = (link: string | undefined) => Boolean(link && normalizePath(link) === normalizedCurrent);
  const closeDrawer = () => onMobileOpenChange?.(false);

  const tree = (
    <nav aria-label="Documentation navigation" className="py-4">
      <NavTree nodes={nav} currentPath={currentPath} isActive={isActive} closeDrawer={closeDrawer} Link={Link} />
    </nav>
  );

  if (mobile) {
    return (
      <Dialog open={mobileOpen} onOpenChange={(details) => onMobileOpenChange?.(details.open)}>
        <DialogBackdrop />
        <DialogContent
          positionerClassName="items-stretch justify-start p-0"
          className="h-full max-h-none w-72 max-w-[85vw] rounded-none border-y-0 border-l-0 p-0"
        >
          <div className="flex h-14 items-center justify-between border-b px-4">
            <a href={homeLink} className="flex min-w-0 items-center gap-2 font-semibold" onClick={closeDrawer}>
              <DiffbookMark className="h-6 w-6 shrink-0 text-primary" />
              <DialogTitle className="truncate text-sm font-semibold">{title ?? 'Navigation'}</DialogTitle>
            </a>
            <DialogDismiss
              aria-label="Close navigation"
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogDismiss>
          </div>
          <Scroll className="h-[calc(100svh-3.5rem)]">{tree}</Scroll>
        </DialogContent>
      </Dialog>
    );
  }

  return <Scroll className="h-full">{tree}</Scroll>;
}
