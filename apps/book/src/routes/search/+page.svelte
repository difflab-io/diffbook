<script lang="ts">
  import { page } from '$app/state';
  import BookSearch from '../../components/BookSearch.svelte';
  import DocsHome from '../../components/DocsHome.svelte';
  import { createBookLinks } from '../../lib/book-links';
  import { isStaticExport, searchStatic, type BookSearchData } from '../../lib/search-static';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const staticMode = $derived(isStaticExport());
  const query = $derived(staticMode ? (page.url.searchParams.get('q') ?? '') : data.query);
  const links = $derived(data.book.config ? createBookLinks(data.book.mode, data.book.book.slug) : null);

  let staticData = $state<BookSearchData | null>(null);
  let searchSeq = 0;

  $effect(() => {
    const isStatic = staticMode;
    const currentLinks = links;
    const currentQuery = query;
    if (!isStatic || !currentLinks) return;
    const seq = ++searchSeq;
    staticData = null;
    void searchStatic(currentQuery, currentLinks).then((result) => {
      if (seq === searchSeq) staticData = result;
    });
  });

  const searchResult = $derived<BookSearchData>(
    !staticMode ? data.searchData : (staticData ?? { results: [], pending: query.trim().length > 0 }),
  );
</script>

<svelte:head>
  <title>{data.book.config ? `Search | ${data.book.config.title}` : 'Search | diffbook'}</title>
  {#if data.book.config?.favicon}
    <link rel="icon" href={data.book.config.favicon} />
  {/if}
</svelte:head>

{#if data.book.config && links}
  <DocsHome config={data.book.config} tree={data.tree} {links} currentPath={links.search}>
    <BookSearch
      action={links.search}
      {query}
      results={searchResult.results}
      unavailable={searchResult.unavailable}
      pending={searchResult.pending}
      reloadLinks={staticMode}
    />
  </DocsHome>
{/if}
