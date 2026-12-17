<script lang="ts">
  import { PrevNext } from '@cloudvoyant/helical-svelte';
  import type { BookConfig, BookTreeNode, TocItem } from 'diffbook-core';
  import type { ClientBookLinks } from '../lib/book-links';
  import ArticleBody from './ArticleBody.svelte';
  import DocsHome from './DocsHome.svelte';
  import MdxIslands from './MdxIslands.svelte';

  interface Props {
    config: BookConfig;
    tree: BookTreeNode[];
    pages: { slug: string; title: string }[];
    links: ClientBookLinks;
    page: { slug: string; title: string };
    html: string;
    toc: TocItem[];
    catalogHome?: string;
  }

  let { config, tree, pages, links, page, html, toc, catalogHome }: Props = $props();

  const index = $derived(pages.findIndex((candidate) => candidate.slug === page.slug));
  const previous = $derived(index > 0 ? pages[index - 1] : undefined);
  const next = $derived(index >= 0 ? pages[index + 1] : undefined);
</script>

<DocsHome {config} {tree} {links} currentPath={links.document(page.slug)} headings={toc} {catalogHome}>
  <h1>{page.title}</h1>
  {#key page.slug}
    <ArticleBody {html} />
    <MdxIslands />
  {/key}
  <PrevNext
    prev={previous ? { title: previous.title, href: links.document(previous.slug) } : undefined}
    next={next ? { title: next.title, href: links.document(next.slug) } : undefined}
  />
</DocsHome>
