// packages/diffbook-ui/src/components/Sidebar.tsx
import { useStore } from '@nanostores/react';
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

  const tree = (nodes: NavNode[]) => (
    <nav className="text-sm">
      <ul className="space-y-1">
        {nodes.map((node) => (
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
            {node.items && node.items.length > 0 && (
              <div className="ml-3 border-l pl-2">
                <Sidebar nav={node.items} currentPath={currentPath} nested />
              </div>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );

  if (nested) {
    return tree(nav);
  }

  return (
    <>
      {/* Persistent sidebar (lg+): the DocsLayout <aside> wraps this. */}
      <div className="hidden lg:block">{tree(nav)}</div>
      {/* Mobile drawer (< lg): toggled by Navbar's hamburger via mobileMenuOpen. */}
      <div className="lg:hidden">
        <Sheet open={open} side="left" onOpenChange={handleOpenChange}>
          {tree(nav)}
        </Sheet>
      </div>
    </>
  );
}

export { Sidebar };
