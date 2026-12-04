import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDismiss,
  DialogTitle,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from '@cloudvoyant/helical-react';
import { cn } from '@cloudvoyant/helical-ui';
import { DiffbookMark } from '@diffbook/ui';
import { ChevronRight, X } from 'lucide-react';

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
  const Item = depth === 0 ? SidebarMenuItem : SidebarMenuSubItem;
  const caret = (
    <ChevronRight
      className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform duration-200', open && 'rotate-90')}
      aria-hidden="true"
    />
  );

  return (
    <Item>
      {node.link ? (
        <>
          {depth === 0 ? (
            <SidebarMenuButton asChild isActive={active} className="h-auto min-h-8 items-start py-1.5">
              <Link href={node.link} aria-current={active ? 'page' : undefined} onClick={closeDrawer}>
                <span className="min-w-0 leading-snug whitespace-normal break-words">{node.label}</span>
              </Link>
            </SidebarMenuButton>
          ) : (
            <SidebarMenuSubButton asChild isActive={active} className="h-auto min-h-7 items-start py-1.5 pr-7">
              <Link href={node.link} aria-current={active ? 'page' : undefined} onClick={closeDrawer}>
                <span className="min-w-0 leading-snug whitespace-normal break-words">{node.label}</span>
              </Link>
            </SidebarMenuSubButton>
          )}
          <SidebarMenuAction
            onClick={toggle}
            aria-expanded={open}
            aria-label={`${open ? 'Collapse' : 'Expand'} ${node.label}`}
          >
            {caret}
          </SidebarMenuAction>
        </>
      ) : depth === 0 ? (
        <SidebarMenuButton
          onClick={toggle}
          aria-expanded={open}
          className="h-auto min-h-8 items-start justify-between py-1.5"
        >
          <span className="min-w-0 flex-1 leading-snug whitespace-normal break-words">{node.label}</span>
          {caret}
        </SidebarMenuButton>
      ) : (
        <SidebarMenuSubButton asChild className="h-auto min-h-7 w-full items-start justify-between py-1.5">
          <button type="button" onClick={toggle} aria-expanded={open}>
            <span className="min-w-0 flex-1 text-left leading-snug whitespace-normal break-words">{node.label}</span>
            {caret}
          </button>
        </SidebarMenuSubButton>
      )}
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
    </Item>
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
  const List = depth === 0 ? SidebarMenu : SidebarMenuSub;
  const Item = depth === 0 ? SidebarMenuItem : SidebarMenuSubItem;

  return (
    <List>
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
          <Item key={`${node.label}-${node.link ?? index}`}>
            {node.link ? (
              depth === 0 ? (
                <SidebarMenuButton asChild isActive={active} className="h-auto min-h-8 items-start py-1.5">
                  <Link href={node.link} aria-current={active ? 'page' : undefined} onClick={closeDrawer}>
                    <span className="min-w-0 leading-snug whitespace-normal break-words">{node.label}</span>
                  </Link>
                </SidebarMenuButton>
              ) : (
                <SidebarMenuSubButton asChild isActive={active} className="h-auto min-h-7 items-start py-1.5">
                  <Link href={node.link} aria-current={active ? 'page' : undefined} onClick={closeDrawer}>
                    <span className="min-w-0 leading-snug whitespace-normal break-words">{node.label}</span>
                  </Link>
                </SidebarMenuSubButton>
              )
            ) : (
              <span className="flex min-h-7 items-start px-2 py-1.5 text-sm text-muted-foreground">{node.label}</span>
            )}
          </Item>
        );
      })}
    </List>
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

  const sidebar = (
    <SidebarProvider open className="h-full min-h-0">
      <Sidebar collapsible="none" className="w-full">
        {mobile && (
          <SidebarHeader className="flex h-14 flex-row items-center justify-between border-b px-4 py-0">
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
          </SidebarHeader>
        )}
        <SidebarContent>
          <SidebarGroup>
            <nav aria-label="Documentation navigation">
              <NavTree
                nodes={nav}
                currentPath={currentPath}
                isActive={isActive}
                closeDrawer={closeDrawer}
                Link={Link}
              />
            </nav>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );

  if (mobile) {
    return (
      <Dialog open={mobileOpen} onOpenChange={(details) => onMobileOpenChange?.(details.open)}>
        <DialogBackdrop />
        <DialogContent
          positionerClassName="items-stretch justify-start p-0"
          className="h-full max-h-none w-72 max-w-[85vw] rounded-none border-y-0 border-l-0 p-0"
        >
          {sidebar}
        </DialogContent>
      </Dialog>
    );
  }

  return sidebar;
}
