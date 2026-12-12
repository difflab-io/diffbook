<script lang="ts">
  import BookDocument from '../../../components/BookDocument.svelte';
  import { createBookLinks } from '../../../lib/book-links';
  import { pagesFromTree } from '../../../lib/book-view';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const config = $derived(data.book.config);
  const links = $derived(config ? createBookLinks(data.book.mode, data.book.book.slug) : null);
  const pages = $derived(pagesFromTree(data.tree));
  const catalogHome = $derived(data.book.mode === 'registry' ? '/' : undefined);
</script>

<svelte:head>
  {#if config}
    <title>{data.rendered.page.title} | {config.title}</title>
    {#if config.description}
      <meta name="description" content={config.description} />
    {/if}
    {#if config.favicon}
      <link rel="icon" href={config.favicon} />
    {/if}
  {:else}
    <title>diffbook</title>
  {/if}
</svelte:head>

{#if config && links}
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
{/if}
