<script lang="ts">
  import BookDocument from '../../../components/BookDocument.svelte';
  import BookSearch from '../../../components/BookSearch.svelte';
  import DocsHome from '../../../components/DocsHome.svelte';
  import { createBookLinks } from '../../../lib/book-links';
  import { pagesFromTree } from '../../../lib/book-view';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const config = $derived(data.book.config);
  const links = $derived(config ? createBookLinks(data.book.mode, data.book.book.slug) : null);
  const pages = $derived(pagesFromTree(data.tree));
</script>

<svelte:head>
  {#if data.kind === 'doc' && config}
    <title>{data.rendered.page.title} | {config.title}</title>
  {:else if config}
    <title>Search | {config.title}</title>
  {:else}
    <title>Search | diffbook</title>
  {/if}
  {#if config?.favicon}
    <link rel="icon" href={config.favicon} />
  {/if}
</svelte:head>

{#if config && links}
  {#if data.kind === 'doc'}
    <BookDocument
      {config}
      tree={data.tree}
      {pages}
      {links}
      page={data.rendered.page}
      html={data.rendered.html}
      toc={data.rendered.toc}
    />
  {:else}
    <DocsHome {config} tree={data.tree} {links} currentPath={links.search} catalogHome="/">
      <BookSearch
        action={links.search}
        query={data.query}
        results={data.searchData.results}
        unavailable={data.searchData.unavailable}
      />
    </DocsHome>
  {/if}
{/if}
