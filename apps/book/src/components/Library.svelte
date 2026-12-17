<script lang="ts">
  import type { RegisteredBook } from 'diffbook-core';
  import BookNavbar from './BookNavbar.svelte';
  import SettingsDialog from './SettingsDialog.svelte';

  interface Props {
    books: RegisteredBook[];
  }

  let { books }: Props = $props();
</script>

<div class="flex min-h-screen flex-col">
  <BookNavbar title="diffbook" nav={[]} showMenu={false} homeLink="/">
    {#snippet appearanceControl()}
      <SettingsDialog />
    {/snippet}
  </BookNavbar>

  <main class="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
    <h1 class="mb-8 text-2xl font-bold tracking-tight">Your library</h1>
    {#if books.length > 0}
      <div class="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
        {#each books as book (book.slug)}
          <a href={`/${book.slug}`} class="group flex flex-col gap-2">
            <div
              class="flex aspect-[2/3] w-full flex-col items-center justify-center bg-gradient-to-b from-secondary to-accent p-4 text-center shadow-lg transition-shadow group-hover:shadow-xl"
            >
              <span class="text-sm font-bold leading-snug tracking-tight text-secondary-foreground">
                {book.title}
              </span>
            </div>
            <p class="truncate text-center text-sm font-medium">{book.title}</p>
          </a>
        {/each}
      </div>
    {:else}
      <p class="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
        No books registered. Run <code>diffbook add &lt;directory&gt;</code> to add one.
      </p>
    {/if}
  </main>

  <footer class="mt-auto px-4 pb-6 pt-12 text-center text-xs text-muted-foreground">
    <p>Copyright © 2025 Difflab</p>
  </footer>
</div>
