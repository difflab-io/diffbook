<script lang="ts">
  import { ExternalLink, Globe } from 'lucide-svelte';
  import { cn } from '@cloudvoyant/helical-ui';
  import {
    bookmarkBodyBase,
    bookmarkCardBase,
    bookmarkDescriptionBase,
    bookmarkFallbackBase,
    bookmarkMetaBase,
    bookmarkThumbnailBase,
    bookmarkTitleBase,
  } from './styles';
  import type { BookmarkProps } from './types';

  let { url, card, class: className }: BookmarkProps = $props();

  function getDomain(rawUrl: string): string {
    try {
      return new URL(rawUrl).hostname;
    } catch {
      return rawUrl;
    }
  }

  const domain = $derived(getDomain(url));
</script>

{#if !card?.title}
  <a href={url} target="_blank" rel="noopener noreferrer" class={cn(bookmarkFallbackBase, className)}>
    <ExternalLink class="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    <span class="truncate text-sm font-medium">{domain}</span>
  </a>
{:else}
  <a href={url} target="_blank" rel="noopener noreferrer" class={cn(bookmarkCardBase, className)}>
    <div class={bookmarkBodyBase}>
      <span class={bookmarkTitleBase}>{card.title}</span>
      {#if card.description}
        <span class={bookmarkDescriptionBase}>{card.description}</span>
      {/if}
      <span class={bookmarkMetaBase}>
        {#if card.favicon}
          <img src={card.favicon} alt="" class="h-3.5 w-3.5 rounded-sm" loading="lazy" />
        {:else}
          <Globe class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {/if}
        <span class="truncate">{card.siteName ?? domain}</span>
      </span>
    </div>
    {#if card.image}
      <div class={bookmarkThumbnailBase}>
        <img src={card.image} alt={card.title ?? ''} class="h-full w-full object-cover" loading="lazy" />
      </div>
    {/if}
  </a>
{/if}
