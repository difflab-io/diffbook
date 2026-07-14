<script lang="ts">
  import type { SearchProps, SearchResult } from '../../types/index.js';
  import { searchOpen } from './stores.js';
  import SearchIcon from '@lucide/svelte/icons/search';
  // Site content (page titles/descriptions/headings) — powers an instant client-side
  // search that works in `dev` too, where the Pagefind full-text index (built by
  // `diffbook build`) does not exist. Pagefind is used for full-text when available.
  import site from 'virtual:diffbook/content';
  import config from 'virtual:diffbook/config';

  let { placeholder = 'Search' }: SearchProps = $props();

  // Prepend the configured base path to internal URLs (route urls are base-agnostic).
  const base = (config?.base ?? '/').replace(/\/$/, '');
  function withBase(url: string): string {
    if (!url || url.startsWith('http')) return url;
    // Guard against a double `<base>/<base>` prefix: Pagefind indexes the built
    // (already base-prefixed) HTML, so its result urls can arrive base-prefixed.
    if (base && (url === base || url.startsWith(base + '/'))) return url;
    return base + url;
  }

  // Client-side index built from the site routes.
  const clientIndex = (site?.routes ?? [])
    .filter((r) => r.slug !== '')
    .map((r) => {
      const title = r.frontmatter?.title ?? r.slug;
      const description = r.frontmatter?.description ?? '';
      const headings = (r.headings ?? []).map((h) => h.text).join(' ');
      return {
        title,
        url: withBase(r.url),
        description,
        text: `${title} ${description} ${headings}`.toLowerCase(),
      };
    });

  function clientSearch(q: string): SearchResult[] {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return clientIndex
      .map((e) => {
        const titleHit = e.title.toLowerCase().includes(needle);
        const textHit = e.text.includes(needle);
        if (!titleHit && !textHit) return null;
        return {
          score: titleHit ? 0 : 1,
          result: {
            title: e.title,
            url: e.url,
            excerpt: e.description || 'Documentation page',
          } satisfies SearchResult,
        };
      })
      .filter((x): x is { score: number; result: SearchResult } => x !== null)
      .sort((a, b) => a.score - b.score)
      .slice(0, 8)
      .map((x) => x.result);
  }

  let query = $state('');
  let results = $state<SearchResult[]>([]);
  let selected = $state(0);
  let loading = $state(false);
  let open = $state(false);
  let inputEl = $state<HTMLInputElement | null>(null);

  interface PagefindResult {
    data: () => Promise<{
      url: string;
      excerpt: string;
      meta: { title?: string };
    }>;
  }
  interface Pagefind {
    search: (q: string) => Promise<{ results: PagefindResult[] }>;
  }

  let pagefind: Pagefind | null = null;

  async function loadPagefind(): Promise<Pagefind | null> {
    if (pagefind) return pagefind;
    if (typeof window === 'undefined') return null;
    const w = window as unknown as { __pagefind?: Pagefind };
    if (w.__pagefind) {
      pagefind = w.__pagefind;
      return pagefind;
    }
    try {
      // Resolve the Pagefind bundle relative to the site base so it loads under a
      // GitHub Project Pages `base` (e.g. /diffbook/pagefind/pagefind.js), not just
      // the domain root. BASE_URL may or may not carry a trailing slash, so normalize
      // to exactly one. Read it via a cast since vite/client types aren't in this check config.
      const baseUrl = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
      const pagefindUrl = `${baseUrl.replace(/\/?$/, '/')}pagefind/pagefind.js`;
      // @ts-ignore — pagefind.js only exists after a full build; the dynamic import is intentionally unresolvable at dev/typecheck time
      const mod = (await import(/* @vite-ignore */ pagefindUrl)) as Pagefind;
      w.__pagefind = mod;
      pagefind = mod;
      return mod;
    } catch {
      return null;
    }
  }

  async function runSearch(q: string) {
    if (!q.trim()) {
      results = [];
      return;
    }
    loading = true;
    // Prefer Pagefind full-text (production) when it yields hits; otherwise fall back to
    // the instant client-side title/heading search (always works, incl. dev).
    const pf = await loadPagefind();
    if (pf) {
      const search = await pf.search(q);
      if (search.results.length > 0) {
        results = await Promise.all(
          search.results.slice(0, 8).map(async (r) => {
            const d = await r.data();
            return {
              title: d.meta.title ?? d.url,
              url: withBase(d.url),
              excerpt: d.excerpt,
            } satisfies SearchResult;
          }),
        );
        selected = 0;
        loading = false;
        return;
      }
    }
    results = clientSearch(q);
    selected = 0;
    loading = false;
  }

  $effect(() => {
    const q = query;
    const handle = setTimeout(() => runSearch(q), 150);
    return () => clearTimeout(handle);
  });

  $effect(() => {
    if (open) inputEl?.focus();
  });

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      selected = Math.min(selected + 1, results.length - 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      selected = Math.max(selected - 1, 0);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const hit = results[selected];
      if (hit) window.location.href = hit.url;
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog();
    }
  }

  function openDialog() {
    open = true;
    searchOpen.set(true);
  }
  function closeDialog() {
    open = false;
    searchOpen.set(false);
    query = '';
    results = [];
    selected = 0;
  }

  $effect(() => {
    function onGlobalKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (open) closeDialog();
        else openDialog();
      }
    }
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  });
</script>

<!-- Compact navbar trigger: input-looking button with a ⌘K hint. -->
<button
  type="button"
  class="flex h-9 w-full items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:bg-accent/50"
  onclick={openDialog}
  aria-label="Open search"
>
  <SearchIcon class="h-4 w-4 shrink-0" />
  <span class="truncate">{placeholder}</span>
  <kbd
    class="ml-auto hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block"
  >
    ⌘K
  </kbd>
</button>

{#if open}
  <!-- Backdrop -->
  <div class="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh] backdrop-blur-sm">
    <button
      type="button"
      class="absolute inset-0 h-full w-full cursor-default"
      aria-label="Close search"
      onclick={closeDialog}
    ></button>
    <!-- Centered panel -->
    <div
      class="relative w-full max-w-[640px] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-2xl"
      role="dialog"
      tabindex="-1"
      aria-modal="true"
      aria-label="Search"
    >
      <div class="flex items-center gap-2 border-b px-4">
        <SearchIcon class="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          bind:this={inputEl}
          class="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-muted-foreground"
          type="text"
          placeholder="Search docs..."
          bind:value={query}
          onkeydown={onKeydown}
        />
        <kbd class="shrink-0 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">esc</kbd
        >
      </div>
      <div class="max-h-[60vh] overflow-y-auto p-2">
        {#if loading}
          <p class="p-4 text-sm text-muted-foreground">Searching...</p>
        {:else if results.length === 0 && query.trim()}
          <p class="p-6 text-center text-sm text-muted-foreground">No results for "{query}".</p>
        {:else if results.length === 0}
          <p class="p-6 text-center text-sm text-muted-foreground">Type to search the docs.</p>
        {:else}
          <ul class="space-y-1">
            {#each results as result, i (result.url)}
              <li>
                <a
                  href={result.url}
                  class="block rounded-md px-3 py-2.5 text-sm hover:bg-accent"
                  class:bg-accent={i === selected}
                  onmouseenter={() => (selected = i)}
                >
                  <span class="font-medium">{result.title}</span>
                  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                  <span class="mt-0.5 block text-xs text-muted-foreground">{@html result.excerpt}</span>
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>
  </div>
{/if}
