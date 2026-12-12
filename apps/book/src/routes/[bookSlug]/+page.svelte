<script lang="ts">
  import BookDocument from '../../components/BookDocument.svelte';
  import BookHome from '../../components/BookHome.svelte';
  import DocsHome from '../../components/DocsHome.svelte';
  import Unavailable from '../../components/Unavailable.svelte';
  import { createBookLinks } from '../../lib/book-links';
  import { pagesFromTree } from '../../lib/book-view';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const config = $derived(data.book.config);
  const links = $derived(config ? createBookLinks(data.book.mode, data.book.book.slug) : null);
  const pages = $derived(pagesFromTree(data.tree));
  const catalogHome = $derived(data.book.mode === 'registry' ? '/' : undefined);
  const pageTitle = $derived(
    data.kind === 'doc' && data.rendered && config
      ? `${data.rendered.page.title} | ${config.title}`
      : (config?.title ?? 'diffbook'),
  );
</script>

<svelte:head>
  <title>{pageTitle}</title>
  {#if config?.description}
    <meta name="description" content={config.description} />
  {/if}
  {#if config?.favicon}
    <link rel="icon" href={config.favicon} />
  {/if}
</svelte:head>

{#if data.book.unavailable}
  <Unavailable message={data.book.unavailable} />
{:else if config && links}
  {#if data.kind === 'doc' && data.rendered}
    <BookDocument
      {config}
      tree={data.tree}
      {pages}
      {links}
      page={data.rendered.page}
      html={data.rendered.html}
      toc={data.rendered.toc}
      {catalogHome}
    />
  {:else if config.mode === 'book'}
    <BookHome {config} tree={data.tree} {links} {catalogHome} />
  {:else if data.rendered}
    <BookDocument
      {config}
      tree={data.tree}
      {pages}
      {links}
      page={data.rendered.page}
      html={data.rendered.html}
      toc={data.rendered.toc}
      {catalogHome}
    />
  {:else}
    <DocsHome {config} tree={data.tree} {links} currentPath={links.home} {catalogHome} />
  {/if}
{/if}
