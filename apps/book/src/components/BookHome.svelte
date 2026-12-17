<script lang="ts">
  import { Notice } from '@cloudvoyant/helical-svelte';
  import { buttonVariants, cn } from '@cloudvoyant/helical-ui';
  import type { BookConfig, BookTreeNode } from 'diffbook-core';
  import type { ClientBookLinks } from '../lib/book-links';
  import { isStaticExport } from '../lib/search-static';
  import BookContents from './BookContents.svelte';
  import BookNavbar from './BookNavbar.svelte';
  import SettingsDialog from './SettingsDialog.svelte';

  interface Props {
    config: BookConfig;
    tree: BookTreeNode[];
    links: ClientBookLinks;
    catalogHome?: string;
  }

  let { config, tree, links, catalogHome }: Props = $props();

  const reloadLinks = $derived(isStaticExport());
  const home = $derived(config.home);
  const actions = $derived((home?.actions ?? []).map((a) => ({ ...a, link: links.configured(a.link) })));
  const navItems = $derived((config.nav ?? []).map((item) => ({ ...item, link: links.configured(item.link) })));
</script>

<div class="flex min-h-screen flex-col">
  <BookNavbar
    title={config.title}
    logo={config.logo}
    nav={navItems}
    showMenu={false}
    homeLink={catalogHome ?? links.home}
    searchLink={links.search}
    github={config.repo}
    {reloadLinks}
  >
    {#snippet appearanceControl()}
      <SettingsDialog />
    {/snippet}
  </BookNavbar>
  <main class="mx-auto w-full max-w-5xl flex-1 px-6 pb-16">
    {#if home?.notice}
      <Notice variant={home.notice.variant ?? 'info'} title={home.notice.title}>
        {home.notice.body}
      </Notice>
    {/if}
    <div class="not-prose px-4 pt-10 pb-12 sm:pb-16 md:pt-10">
      <div class="mx-auto max-w-4xl md:flex md:items-start md:gap-12 md:text-left">
        <div
          class="mx-auto mb-8 flex shrink-0 justify-center self-start md:sticky md:top-[97px] md:mx-0 md:mb-0 md:block"
        >
          {#if home?.cover}
            <img src={home.cover} alt="" class="aspect-[2/3] w-full max-w-[15rem] object-cover shadow-xl" />
          {:else}
            <div
              aria-hidden="true"
              class="flex aspect-[2/3] w-60 flex-col items-center justify-center bg-gradient-to-b from-secondary to-accent p-6 text-center shadow-xl"
            >
              <span class="text-xl font-bold leading-snug tracking-tight text-secondary-foreground">
                {config.title}
              </span>
            </div>
          {/if}
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-10">
          <div class="flex flex-col items-start gap-4">
            <h1 class="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">{config.title}</h1>
            {#if home?.tagline}
              <p class="max-w-2xl text-base text-muted-foreground sm:text-lg">{home.tagline}</p>
            {/if}
            {#if actions.length > 0}
              <div class="flex flex-wrap gap-3">
                {#each actions as action, i (action.link)}
                  <a
                    href={action.link}
                    data-sveltekit-reload={reloadLinks ? '' : undefined}
                    data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
                    class={cn(
                      buttonVariants({ variant: i === 0 ? 'solid' : 'outline', size: 'lg' }),
                      'rounded-lg px-5 no-underline',
                    )}
                  >
                    {action.text}
                  </a>
                {/each}
              </div>
            {/if}
          </div>
          <section aria-label="Table of contents">
            <h2
              class="mb-4 border-b border-border pb-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase"
            >
              Contents
            </h2>
            <BookContents nodes={tree} {links} {reloadLinks} />
          </section>
        </div>
      </div>
    </div>
  </main>
  {#if config.copyright?.text}
    <footer class="mt-auto px-4 pb-6 pt-12 text-center text-xs text-muted-foreground">
      <p>
        {#if config.copyright.url}
          <a
            href={config.copyright.url}
            target="_blank"
            rel="noreferrer noopener"
            class="underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {config.copyright.text}
          </a>
        {:else}
          {config.copyright.text}
        {/if}
      </p>
    </footer>
  {/if}
</div>
