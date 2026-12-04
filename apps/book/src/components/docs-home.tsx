import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { TableOfContents } from '@diffbook/ui';
import type { BookConfig, BookTreeNode, TocItem } from 'diffbook-core';
import type { ClientBookLinks } from '../lib/book-links';
import { BookNavbar } from './book-navbar';
import { BookSidebar, type NavNode, type SidebarLinkComponent } from './book-sidebar';
import { SettingsDialog } from './settings-dialog';
import { useScrolled } from '../lib/use-scrolled';

interface DocsHomeProps {
  config: BookConfig;
  tree: BookTreeNode[];
  links: ClientBookLinks;
  currentPath: string;
  headings?: TocItem[];
  children?: ReactNode;
  catalogHome?: string;
}

function navigation(nodes: BookTreeNode[], links: ClientBookLinks, bookMode = false, parentNum = ''): NavNode[] {
  return nodes.map((node, index) => {
    const num = bookMode ? (parentNum ? `${parentNum}.${index + 1}` : `${index + 1}`) : '';
    return {
      label: num ? `${num}  ${node.title}` : node.title,
      ...(node.slug ? { link: links.document(node.slug) } : {}),
      ...(node.children ? { items: navigation(node.children, links, bookMode, num) } : {}),
    };
  });
}

type Crumb = { title: string; href?: string };

/** Returns ancestor + current page as navigable crumbs, or [] if not found. */
function currentBreadcrumb(nodes: BookTreeNode[], links: ClientBookLinks, currentPath: string): Crumb[] {
  for (const node of nodes) {
    if (node.slug && links.document(node.slug) === currentPath) return [{ title: node.title }];
    if (node.children) {
      const child = currentBreadcrumb(node.children, links, currentPath);
      if (child.length)
        return [{ title: node.title, href: node.slug ? links.document(node.slug) : undefined }, ...child];
    }
  }
  return [];
}

/**
 * Docs shell — mirrors the Diffwiki layout regime:
 *   - < lg (mobile): the sidebar is a drawer; the content lane centers in the viewport.
 *   - lg–84rem (tablet): the fixed sidebar PUSHES the body right by its width
 *     (16rem), squeezing the centered lane; collapsing it releases the push.
 *   - ≥ 84rem (desktop): no push — a 3-column grid `[1fr | 48rem | 1fr]` centers
 *     the lane in the full viewport; the fixed sidebar overlays the left gutter
 *     and the sticky "On this page" rail sits in the right gutter.
 */
export function DocsHome({ config, tree, links, currentPath, headings = [], children, catalogHome }: DocsHomeProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarReady, setSidebarReady] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const crumbs = currentBreadcrumb(tree, links, currentPath);
  const scrolled = useScrolled();

  // The static export has no server, so client-side loaders (server functions) 404 on
  // navigation. There, links must hard-navigate to the prerendered page (plain <a>);
  // client-side <Link> nav is used only where a live server exists (dev/registry).
  const STATIC_EXPORT = import.meta.env.VITE_DIFFBOOK_STATIC === '1';
  // <Link> re-adds the basepath, so hand it a base-relative `to`. Strip from BASE_URL,
  // not router.basepath (unset during SSR/hydration), else the base double-renders.
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const renderSidebarLink = useCallback<SidebarLinkComponent>(
    ({ href, children, ...rest }) => {
      const to = base && (href === base || href.startsWith(`${base}/`)) ? href.slice(base.length) || '/' : href;
      return (
        <Link to={to} {...rest}>
          {children}
        </Link>
      );
    },
    [base],
  );

  useEffect(() => {
    setSidebarCollapsed(document.documentElement.classList.contains('db-sidebar-collapsed'));
    setSidebarReady(true);
    const onSidebarChange = (event: Event) => setSidebarCollapsed((event as CustomEvent<boolean>).detail);
    document.addEventListener('diffbook:sidebar-change', onSidebarChange);
    return () => document.removeEventListener('diffbook:sidebar-change', onSidebarChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLocaleLowerCase() !== 'k') return;
      event.preventDefault();
      if (currentPath === links.search) {
        document.querySelector<HTMLInputElement>('input[type="search"][name="q"]')?.focus();
        return;
      }
      window.location.assign(links.search);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPath, links.search]);

  const borderClass = scrolled ? '' : ' border-transparent';

  return (
    <div
      data-sidebar-ready={sidebarReady}
      className={`db-docs-shell min-h-screen${sidebarCollapsed ? ' db-sidebar-collapsed' : ''}`}
    >
      <aside
        data-testid="book-sidebar"
        aria-hidden={sidebarCollapsed}
        className="db-docs-sidebar fixed inset-y-0 left-0 z-50 hidden w-64 border-r bg-sidebar transition-transform duration-200 ease-linear lg:block"
      >
        <BookSidebar
          nav={navigation(tree, links, config.mode === 'book')}
          currentPath={currentPath}
          homeLink={links.home}
          linkComponent={STATIC_EXPORT ? undefined : renderSidebarLink}
        />
      </aside>
      <div className="db-docs-body flex min-h-screen flex-col">
        <header
          className={`db-docs-navbar db-topnav sticky top-0 z-40 border-b bg-background transition-colors${borderClass}`}
        >
          <BookNavbar
            title={config.title}
            nav={(config.nav ?? []).map((item) => ({ ...item, link: links.configured(item.link) }))}
            showMenu
            sidebarCollapsed={sidebarCollapsed}
            mobileMenuOpen={mobileMenuOpen}
            onToggleMobileMenu={() => setMobileMenuOpen((open) => !open)}
            homeLink={catalogHome ?? links.home}
            searchLink={links.search}
            github={config.repo}
            appearanceControl={<SettingsDialog />}
            breadcrumbs={
              currentPath === links.search || crumbs.length > 0 ? (
                <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                  {currentPath === links.search ? (
                    <>
                      <span aria-hidden="true">/</span>
                      <span className="truncate font-medium text-foreground">Search</span>
                    </>
                  ) : (
                    crumbs.map((crumb, i) => {
                      const isLast = i === crumbs.length - 1;
                      return (
                        <span key={crumb.title + i} className="flex min-w-0 items-center gap-2">
                          <span aria-hidden="true">/</span>
                          {!isLast && crumb.href ? (
                            <a href={crumb.href} className="truncate transition-colors hover:text-foreground">
                              {crumb.title}
                            </a>
                          ) : (
                            <span className={`truncate${isLast ? ' font-medium text-foreground' : ''}`}>
                              {crumb.title}
                            </span>
                          )}
                        </span>
                      );
                    })
                  )}
                </nav>
              ) : undefined
            }
          />
        </header>
        <div className="db-docs-page w-full flex-1 px-6 py-10 sm:px-10 min-[84rem]:grid min-[84rem]:grid-cols-[1fr_minmax(0,48rem)_1fr] min-[84rem]:items-start min-[84rem]:gap-x-10 min-[84rem]:px-8">
          {/* Left gutter — the fixed sidebar overlays this on desktop. */}
          <div aria-hidden="true" className="hidden min-[84rem]:block" />
          <main className="db-docs-main mx-auto w-full min-w-0 max-w-3xl min-[84rem]:mx-0 min-[84rem]:max-w-none">
            <article className="prose dark:prose-invert">
              {children ?? (
                <>
                  <h1>{config.title}</h1>
                  <p>Choose a page from the documentation navigation.</p>
                </>
              )}
            </article>
          </main>
          {/* Right gutter cell always renders (keeps gutters symmetric). The TOC
              aside is a DIRECT grid item: sticky + self-start constrain it to the
              full-height grid area, which is what lets it follow the scroll. */}
          {headings.length > 0 ? (
            <aside className="db-docs-toc sticky top-[calc(var(--nav-h)+2.5rem)] hidden max-h-[calc(100svh-var(--nav-h)-4rem)] w-64 self-start overflow-y-auto min-[84rem]:block">
              <TableOfContents
                title="On this page"
                items={headings.map((h) => ({ value: h.slug, label: h.text, depth: h.depth }))}
              />
            </aside>
          ) : (
            <div aria-hidden="true" className="hidden min-[84rem]:block" />
          )}
        </div>
      </div>
      {/* Mobile drawer host (< lg); zero-height in flow — the Dialog portals out. */}
      <div className="contents lg:hidden">
        <BookSidebar
          nav={navigation(tree, links, config.mode === 'book')}
          currentPath={currentPath}
          title={config.title}
          homeLink={links.home}
          linkComponent={STATIC_EXPORT ? undefined : renderSidebarLink}
          mobile
          mobileOpen={mobileMenuOpen}
          onMobileOpenChange={setMobileMenuOpen}
        />
      </div>
    </div>
  );
}
