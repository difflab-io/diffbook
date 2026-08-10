// packages/diffbook-ui/src/components/Sidebar.tsx
import { useState, type CSSProperties, type ReactNode } from 'react';
import { useStore } from '@nanostores/react';
import { mobileMenuOpen } from '../lib/stores.js';
import { Sheet } from './ui/sheet.js';
import { cn } from '../lib/utils.js';
import DiffbookMark from './DiffbookMark.js';

export interface NavNode {
  label: string;
  link?: string;
  items?: NavNode[];
  order?: number;
}

/** Props a sidebar link receives; `href` is the fully-resolved, base-ful URL. */
export interface SidebarLinkProps {
  href: string;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
  'aria-current'?: 'page';
  children: ReactNode;
}

/** Host-injected link renderer so the router-agnostic sidebar can navigate client-side; defaults to a plain <a>. */
export type SidebarLinkComponent = (props: SidebarLinkProps) => ReactNode;

const DefaultSidebarLink: SidebarLinkComponent = ({ href, children, ...rest }) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

export interface SidebarProps {
  nav: NavNode[];
  currentPath: string;
  title?: string;
  homeLink?: string;
  footer?: ReactNode;
  github?: string;
  linkComponent?: SidebarLinkComponent;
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
    } catch { /* storage unavailable */ }
    return depth === 0;
  });

  function toggle() {
    const next = !open;
    setOpen(next);
    try { sessionStorage.setItem(storageKey, String(next)); } catch { /* ignore */ }
  }

  const hasLink = Boolean(node.link);

  const active = isActive(node.link);
  return (
    <li className="group/row relative text-sm text-foreground">
      {/* Hover/active background lives on the group's OWN row only — not the <li>,
          which also wraps the nested children (hovering a child would otherwise
          tint the whole collapsed group). */}
      <div
        className={cn(
          'flex min-w-0 items-start transition-colors hover:bg-accent/60 hover:text-accent-foreground',
          active && 'bg-accent text-accent-foreground',
        )}
      >
        {hasLink ? (
          <>
            <Link
              href={node.link ?? ''}
              className={cn('flex min-h-6 min-w-0 flex-1 items-start py-2', active && 'font-semibold')}
              style={{ paddingLeft: `${BASE_INDENT_REM + depth * NESTED_INDENT_REM}rem` }}
              aria-current={active ? 'page' : undefined}
              onClick={closeDrawer}
            >
              <span className="min-w-0 leading-tight break-words">{node.label}</span>
            </Link>
            <button
              type="button"
              onClick={() => toggle()}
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
            onClick={() => toggle()}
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
        <div>
          <NavTree nodes={node.items} depth={depth + 1} currentPath={currentPath} isActive={isActive} closeDrawer={closeDrawer} Link={Link} />
        </div>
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
    <nav className={depth === 0 ? 'pt-4' : undefined}>
      <ul>
        {nodes.map((node) =>
          node.items && node.items.length > 0 ? (
            <CollapsibleGroup
              key={node.label + (node.link ?? '')}
              node={node}
              depth={depth}
              currentPath={currentPath}
              isActive={isActive}
              closeDrawer={closeDrawer}
              Link={Link}
            />
          ) : (
            <li key={node.label + (node.link ?? '')} className="text-sm text-foreground transition-colors hover:bg-accent/60 hover:text-accent-foreground">
              {node.link ? (
                <Link
                  href={node.link}
                  className={cn(
                    'flex min-h-6 min-w-0 items-start py-2 pr-2 leading-tight break-words',
                    isActive(node.link) && 'bg-accent text-accent-foreground font-semibold',
                  )}
                  style={{ paddingLeft: `${BASE_INDENT_REM + depth * NESTED_INDENT_REM}rem` }}
                  aria-current={isActive(node.link) ? 'page' : undefined}
                  onClick={closeDrawer}
                >
                  {node.label}
                </Link>
              ) : (
                <span
                  className="flex min-h-6 items-start py-2 pr-2 leading-tight break-words"
                  style={{ paddingLeft: `${BASE_INDENT_REM + depth * NESTED_INDENT_REM}rem` }}
                >
                  {node.label}
                </span>
              )}
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

// `nested` is an internal recursion flag (not part of SidebarProps): the root
// render wraps the tree in a responsive persistent panel + mobile Sheet; nested
// levels render the bare list so the drawer/panel wrappers appear only once.
export default function Sidebar({
  nav,
  currentPath,
  title,
  homeLink = '/',
  footer,
  github,
  linkComponent,
  nested = false,
}: SidebarProps & { nested?: boolean }) {
  const open = useStore(mobileMenuOpen);
  const Link = linkComponent ?? DefaultSidebarLink;

  function isActive(link: string | undefined): boolean {
    if (!link) return false;
    return link.replace(/\/$/, '') === currentPath.replace(/\/$/, '');
  }

  function closeDrawer() {
    mobileMenuOpen.set(false);
  }

  function handleOpenChange(isOpen: boolean) {
    mobileMenuOpen.set(isOpen);
  }

  const content = (
    <div className="flex h-full min-h-0 flex-col">
      {title && (
        <div className="flex h-14 items-center border-b px-3">
          <Link href={homeLink} className="flex min-w-0 items-center gap-2 px-1 font-semibold text-foreground transition-colors hover:text-foreground/80">
            <DiffbookMark className="h-6 w-6 shrink-0 text-primary" />
            <span className="truncate text-base font-bold tracking-tight">{title}</span>
          </Link>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <NavTree nodes={nav} currentPath={currentPath} isActive={isActive} closeDrawer={closeDrawer} Link={Link} />
      </div>
      {(footer || github) && (
        <footer className="flex items-center gap-1 border-t px-2 py-2">
          {footer}
          {github && (
            <a
              href={github}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Project repository"
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" />
              </svg>
            </a>
          )}
        </footer>
      )}
    </div>
  );

  if (nested) {
    return content;
  }

  return (
    <>
      {/* Persistent sidebar (lg+): the DocsLayout <aside> wraps this. */}
      <div className="hidden h-full lg:block">{content}</div>
      {/* Mobile drawer (< lg): toggled by Navbar's hamburger via mobileMenuOpen. */}
      <div className="lg:hidden">
        <Sheet open={open} side="left" onOpenChange={handleOpenChange}>
          {content}
        </Sheet>
      </div>
    </>
  );
}

export { Sidebar };
