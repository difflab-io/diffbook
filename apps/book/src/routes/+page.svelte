<script lang="ts">
  import BookDocument from '../components/BookDocument.svelte';
  import BookHome from '../components/BookHome.svelte';
  import DocsHome from '../components/DocsHome.svelte';
  import Library from '../components/Library.svelte';
  import Unavailable from '../components/Unavailable.svelte';
  import { createBookLinks } from '../lib/book-links';
  import { pagesFromTree } from '../lib/book-view';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const config = $derived(data.kind === 'book' ? data.book.config : null);
  const links = $derived(
    data.kind === 'book' && data.book.config ? createBookLinks(data.book.mode, data.book.book.slug) : null,
  );
  const pages = $derived(data.kind === 'book' ? pagesFromTree(data.tree) : []);
</script>

<svelte:head>
  {#if data.kind === 'catalog'}
    <title>diffbook</title>
    <meta name="description" content="A registry-backed documentation reader." />
  {:else if config}
    <title>{config.title}</title>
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

{#if data.kind === 'catalog'}
  <Library books={data.catalog} />
{:else if data.book.unavailable}
  <Unavailable message={data.book.unavailable} />
{:else if config && links}
  {#if config.mode === 'book'}
    <BookHome {config} tree={data.tree} {links} />
  {:else if !data.rendered}
    <DocsHome {config} tree={data.tree} {links} currentPath={links.home} />
  {:else}
    <BookDocument
      {config}
      tree={data.tree}
      {pages}
      {links}
      page={data.rendered.page}
      html={data.rendered.html}
      toc={data.rendered.toc}
    />
  {/if}
{/if}
