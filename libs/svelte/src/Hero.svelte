<script lang="ts">
  import type { HeroProps } from 'diffbook-core/contracts';
  import { Button } from './ui/button/index.js';

  let { title, tagline, cover, actions = [] }: HeroProps = $props();
</script>

<section class="not-prose flex flex-col items-center gap-6 px-4 py-12 text-center sm:py-16">
  {#if cover}
    <img src={cover} alt="" class="mb-4 h-20 w-auto sm:h-24" />
  {/if}
  <h1 class="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
    {title}
  </h1>
  {#if tagline}
    <p class="max-w-2xl text-base text-muted-foreground sm:text-lg">
      {tagline}
    </p>
  {/if}
  {#if actions.length > 0}
    <div class="flex flex-wrap justify-center gap-3">
      {#each actions as action, i (action.link)}
        <Button href={action.link} variant={i === 0 ? 'default' : 'outline'} class="rounded-lg px-5 no-underline">
          {action.text}
        </Button>
      {/each}
    </div>
  {/if}
</section>
