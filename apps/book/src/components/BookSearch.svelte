<script lang="ts">
  import { Button, Input } from '@cloudvoyant/helical-svelte';
  import { Search, X } from 'lucide-svelte';
  import type { SearchResult } from '../lib/server/search';

  interface Props {
    action: string;
    query: string;
    results: SearchResult[];
    unavailable?: string;
    pending?: boolean;
    reloadLinks?: boolean;
  }

  let { action, query, results, unavailable, pending = false, reloadLinks = false }: Props = $props();

  let value = $derived(query);
  let formEl: HTMLFormElement | undefined = $state();

  $effect(() => {
    const input = formEl?.querySelector<HTMLInputElement>('#book-search');
    input?.focus();
  });

  function clear() {
    value = '';
    window.location.assign(action);
  }
</script>

<section class="mx-auto max-w-3xl">
  <form bind:this={formEl} {action} data-sveltekit-reload={reloadLinks ? '' : undefined} class="flex gap-2">
    <label class="sr-only" for="book-search">Search this book</label>
    <div class="relative min-w-0 flex-1">
      <Search
        class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        class="h-10 w-full pr-9 pl-9"
        id="book-search"
        name="q"
        oninput={(event: Event) => {
          value = (event.currentTarget as HTMLInputElement).value;
        }}
        placeholder="Search this book"
        type="search"
        {value}
      />
      {#if value}
        <Button
          aria-label="Clear search"
          class="absolute top-1/2 right-2 size-6 -translate-y-1/2"
          color="secondary"
          onclick={clear}
          size="icon"
          type="button"
          variant="text"
        >
          <X class="size-4" aria-hidden="true" />
        </Button>
      {/if}
    </div>
    <Button class="h-10 px-4" type="submit" variant="solid">Search</Button>
  </form>

  {#if pending}
    <p class="mt-6 text-sm text-muted-foreground">Searching…</p>
  {:else if !query}
    <p class="mt-6 text-sm text-muted-foreground">Type a query and press Enter to search this book.</p>
  {:else if unavailable}
    <p class="mt-6 rounded-md border p-4 text-sm text-muted-foreground">{unavailable}</p>
  {:else if results.length === 0}
    <p class="mt-6 text-sm text-muted-foreground">No results for &ldquo;{query}&rdquo;.</p>
  {:else}
    <ol class="not-prose mt-6 divide-y border-y text-sm">
      {#each results as result (result.href)}
        <li>
          <a
            href={result.href}
            data-sveltekit-reload={reloadLinks ? '' : undefined}
            data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
            class="block py-2.5 transition-colors hover:text-primary"
          >
            <h2 class="font-medium">{result.title}</h2>
            {#if result.snippet}
              <p class="mt-0.5 text-muted-foreground">{result.snippet}</p>
            {/if}
          </a>
        </li>
      {/each}
    </ol>
  {/if}
</section>
