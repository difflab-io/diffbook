// packages/diffbook-ui/src/components/Sidebar.tsx
import { useState } from 'react';
import { useStore } from '@nanostores/react';
import { ChevronRight } from 'lucide-react';
import { mobileMenuOpen } from '../lib/stores.js';
import { Sheet } from './ui/sheet.js';
import { cn } from '../lib/utils.js';

export interface NavNode {
  label: string;
  link?: string;
  items?: NavNode[];
  order?: number;
}

export interface SidebarProps {
  nav: NavNode[];
  currentPath: string;
}

function CollapsibleGroup({
  node,
  currentPath,
  isActive,
  closeDrawer,
}: {
  node: NavNode;
  currentPath: string;
  isActive: (link: string | undefined) => boolean;
  closeDrawer: () => void;
}) {
  // Default open: every group starts expanded (matching the shadcn default),
  // so the active group is always open on load without a currentPath check.
  const [open, setOpen] = useState(() => true);

  const hasLink = Boolean(node.link);

  return (
    <li>
      <div className="flex items-center">
        {hasLink ? (
          <>
            <a
              href={node.link}
              className={cn(
                'flex-1 rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground',
                isActive(node.link) && 'font-medium',
              )}
              style={{ color: isActive(node.link) ? 'var(--primary)' : undefined }}
              aria-current={isActive(node.link) ? 'page' : undefined}
              onClick={closeDrawer}
            >
              {node.label}
            </a>
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
              aria-expanded={open}
              aria-label={`Toggle ${node.label}`}
            >
              <ChevronRight
                aria-hidden="true"
                className={cn('size-3.5 transition-transform duration-200', open && 'rotate-90')}
              />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="flex w-full items-center gap-1 rounded-md px-3 py-2 font-semibold text-muted-foreground transition-colors hover:text-foreground"
            aria-expanded={open}
          >
            <span className="flex-1 text-left">{node.label}</span>
            <ChevronRight
              aria-hidden="true"
              className={cn('size-3.5 shrink-0 transition-transform duration-200', open && 'rotate-90')}
            />
          </button>
        )}
      </div>
      {open && node.items && node.items.length > 0 && (
        <div className="ml-3 border-l pl-2">
          <NavTree nodes={node.items} currentPath={currentPath} isActive={isActive} closeDrawer={closeDrawer} />
        </div>
      )}
    </li>
  );
}

function NavTree({
  nodes,
  currentPath,
  isActive,
  closeDrawer,
}: {
  nodes: NavNode[];
  currentPath: string;
  isActive: (link: string | undefined) => boolean;
  closeDrawer: () => void;
}) {
  return (
    <nav className="text-sm">
      <ul className="space-y-1">
        {nodes.map((node) =>
          node.items && node.items.length > 0 ? (
            <CollapsibleGroup
              key={node.label + (node.link ?? '')}
              node={node}
              currentPath={currentPath}
              isActive={isActive}
              closeDrawer={closeDrawer}
            />
          ) : (
            <li key={node.label + (node.link ?? '')}>
              {node.link ? (
                <a
                  href={node.link}
                  className={cn(
                    'block rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground',
                    isActive(node.link) && 'font-medium',
                  )}
                  style={{ color: isActive(node.link) ? 'var(--primary)' : undefined }}
                  aria-current={isActive(node.link) ? 'page' : undefined}
                  onClick={closeDrawer}
                >
                  {node.label}
                </a>
              ) : (
                <span className="block px-3 py-2 font-semibold text-muted-foreground">{node.label}</span>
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
export default function Sidebar({ nav, currentPath, nested = false }: SidebarProps & { nested?: boolean }) {
  const open = useStore(mobileMenuOpen);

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

  const content = <NavTree nodes={nav} currentPath={currentPath} isActive={isActive} closeDrawer={closeDrawer} />;

  if (nested) {
    return content;
  }

  return (
    <>
      {/* Persistent sidebar (lg+): the DocsLayout <aside> wraps this. */}
      <div className="hidden lg:block">{content}</div>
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
