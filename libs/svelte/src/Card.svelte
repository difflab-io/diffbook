<script lang="ts">
  import type { CardProps } from 'diffbook-core/contracts';
  import { Card, CardHeader, CardTitle, CardDescription } from './ui/card/index.js';
  import Icon from './Icon.svelte';

  let { title, href, description, icon }: CardProps = $props();
</script>

{#snippet body()}
  <CardHeader class="gap-1.5">
    <div class="flex items-center gap-2.5">
      <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon name={icon} class="h-5 w-5" />
      </span>
      <CardTitle class="min-w-0 truncate text-base">{title}</CardTitle>
    </div>
    {#if description}
      <CardDescription class="truncate">{description}</CardDescription>
    {/if}
  </CardHeader>
{/snippet}

{#if href}
  <a {href} class="block h-full no-underline">
    <Card class="h-full transition-colors hover:border-primary">
      {@render body()}
    </Card>
  </a>
{:else}
  <Card class="h-full">
    {@render body()}
  </Card>
{/if}
