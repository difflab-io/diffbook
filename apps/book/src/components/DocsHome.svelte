<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Page, PageContent, PageGutter, Scroll } from '@cloudvoyant/helical-svelte';
  import { TableOfContents } from '@diffbook/ui';
  import type { BookConfig, BookTreeNode, TocItem } from 'diffbook-core';
  import type { ClientBookLinks } from '../lib/book-links';
  import { isStaticExport } from '../lib/search-static';
  import BookNavbar from './BookNavbar.svelte';
  import BookSidebar from './BookSidebar.svelte';
  import SettingsDialog from './SettingsDialog.svelte';
  import type { NavNode } from './sidebar-types';

  interface Props {
    config: BookConfig;
    tree: BookTreeNode[];
    links: ClientBookLinks;
    currentPath: string;
    headings?: TocItem[];
    children?: Snippet;
    catalogHome?: string;
  }

  let { config, tree, links, currentPath, headings = [], children, catalogHome }: Props = $props();

  interface Crumb {
    title: string;
    href?: string;
  }

  function buildNavigation(
    nodes: BookTreeNode[],
    bookLinks: ClientBookLinks,
    bookMode = false,
    parentNum = '',
  ): NavNode[] {
    return nodes.map((node, index) => {
      const num = bookMode ? (parentNum ? `${parentNum}.${index + 1}` : `${index + 1}`) : '';
      return {
        label: num ? `${num}  ${node.title}` : node.title,
        ...(node.slug ? { link: bookLinks.document(node.slug) } : {}),
        ...(node.children ? { items: buildNavigation(node.children, bookLinks, bookMode, num) } : {}),
      };
    });
  }

  function currentBreadcrumb(nodes: BookTreeNode[], bookLinks: ClientBookLinks, path: string): Crumb[] {
    for (const node of nodes) {
      if (node.slug && bookLinks.document(node.slug) === path) return [{ title: node.title }];
      if (node.children) {
        const child = currentBreadcrumb(node.children, bookLinks, path);
        if (child.length) {
          return [{ title: node.title, href: node.slug ? bookLinks.document(node.slug) : undefined }, ...child];
        }
      }
    }
    return [];
  }

  let sidebarCollapsed = $state(false);
  let sidebarReady = $state(false);
  let mobileMenuOpen = $state(false);

  const reloadLinks = $derived(isStaticExport());
  const navNodes = $derived(buildNavigation(tree, links, config.mode === 'book'));
  const navLinks = $derived((config.nav ?? []).map((item) => ({ ...item, link: links.configured(item.link) })));
  const crumbs = $derived(currentBreadcrumb(tree, links, currentPath));
  const tocItems = $derived(headings.map((h) => ({ value: h.slug, label: h.text, depth: h.depth })));

  $effect(() => {
    sidebarCollapsed = document.documentElement.classList.contains('db-sidebar-collapsed');
    sidebarReady = true;
    const onSidebarChange = (event: Event) => {
      sidebarCollapsed = (event as CustomEvent<boolean>).detail;
    };
    document.addEventListener('diffbook:sidebar-change', onSidebarChange);
    return () => document.removeEventListener('diffbook:sidebar-change', onSidebarChange);
  });

  $effect(() => {
    const activePath = currentPath;
    const searchHref = links.search;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLocaleLowerCase() !== 'k') return;
      event.preventDefault();
      if (activePath === searchHref) {
        document.querySelector<HTMLInputElement>('input[type="search"][name="q"]')?.focus();
        return;
      }
      window.location.assign(searchHref);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });
</script>

<div
  data-sidebar-ready={sidebarReady}
  class={`db-docs-shell min-h-screen${sidebarCollapsed ? ' db-sidebar-collapsed' : ''}`}
>
  <aside
    data-testid="book-sidebar"
    aria-hidden={sidebarCollapsed}
    class="db-docs-sidebar fixed inset-y-0 left-0 z-50 hidden w-64 border-r bg-sidebar transition-transform duration-200 ease-linear lg:block"
  >
    <BookSidebar nav={navNodes} {currentPath} homeLink={links.home} {reloadLinks} />
  </aside>
  <div class="db-docs-body flex min-h-screen flex-col">
    <BookNavbar
      class="db-docs-navbar"
      title={config.title}
      logo={config.logo}
      nav={navLinks}
      showMenu
      {sidebarCollapsed}
      {mobileMenuOpen}
      onToggleMobileMenu={() => {
        mobileMenuOpen = !mobileMenuOpen;
      }}
      homeLink={catalogHome ?? links.home}
      searchLink={links.search}
      github={config.repo}
      {reloadLinks}
    >
      {#snippet appearanceControl()}
        <SettingsDialog />
      {/snippet}
      {#snippet breadcrumbs()}
        {#if currentPath === links.search || crumbs.length > 0}
          <nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            {#if currentPath === links.search}
              <span aria-hidden="true">/</span>
              <span class="truncate font-medium text-foreground">Search</span>
            {:else}
              {#each crumbs as crumb, i (`${crumb.title}-${i}`)}
                {@const isLast = i === crumbs.length - 1}
                <span class="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true">/</span>
                  {#if !isLast && crumb.href}
                    <a
                      href={crumb.href}
                      data-sveltekit-reload={reloadLinks ? '' : undefined}
                      data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
                      class="truncate transition-colors hover:text-foreground"
                    >
                      {crumb.title}
                    </a>
                  {:else}
                    <span class={`truncate${isLast ? ' font-medium text-foreground' : ''}`}>
                      {crumb.title}
                    </span>
                  {/if}
                </span>
              {/each}
            {/if}
          </nav>
        {/if}
      {/snippet}
    </BookNavbar>
    <Page
      class="db-docs-page min-h-[calc(100svh-var(--nav-h))] flex-1 grid-rows-[minmax(calc(100svh-var(--nav-h)),1fr)_auto]"
    >
      <PageGutter
        side="left"
        aria-hidden="true"
        class="top-[var(--nav-h)] hidden h-[calc(100svh-var(--nav-h))] min-[84rem]:block min-[84rem]:w-64 min-[84rem]:p-0"
      />
      <PageContent class="px-6 py-10 sm:px-10 min-[84rem]:px-8">
        <div class="db-docs-main mx-auto w-full min-w-0 max-w-3xl">
          <article class="prose dark:prose-invert">
            {#if children}
              {@render children()}
            {:else}
              <h1>{config.title}</h1>
              <p>Choose a page from the documentation navigation.</p>
            {/if}
          </article>
        </div>
      </PageContent>
      <PageGutter
        side="right"
        class="top-[var(--nav-h)] hidden h-[calc(100svh-var(--nav-h))] min-[84rem]:block min-[84rem]:w-64 min-[84rem]:p-0"
      >
        {#if tocItems.length > 0}
          <Scroll class="db-docs-toc h-full w-full">
            <div class="px-4 py-10">
              <TableOfContents title="On this page" items={tocItems} />
            </div>
          </Scroll>
        {/if}
      </PageGutter>
    </Page>
  </div>
  <div class="contents lg:hidden">
    <BookSidebar
      nav={navNodes}
      {currentPath}
      title={config.title}
      homeLink={links.home}
      mobile
      mobileOpen={mobileMenuOpen}
      onMobileOpenChange={(open) => {
        mobileMenuOpen = open;
      }}
      {reloadLinks}
    />
  </div>
</div>
