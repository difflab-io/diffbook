<script lang="ts">
  import type { TableOfContentProps } from 'diffbook-core/contracts';
  import { activeHeading } from './stores.js';
  import { onMount } from 'svelte';

  let { headings, activeSlug }: TableOfContentProps = $props();

  const current = $derived($activeHeading || activeSlug || '');

  // NOTE: intentionally inlined (mirrors headingsToToc's 2–3 depth range). The
  // headingsToToc helper lives behind diffbook-core/content, whose barrel also
  // re-exports the Node-only content loader — importing it into this client
  // island pulls node:url/@effect/platform into the browser bundle and breaks
  // the client build. Server-side callers (e.g. [...slug].astro) use the helper.
  const visible = $derived(headings.filter((h) => h.depth >= 2 && h.depth <= 3));

  onMount(() => {
    if (activeSlug && !activeHeading.get()) activeHeading.set(activeSlug);

    // Scroll-position based active tracking: the active heading is the last one
    // whose top has scrolled above a small offset. At the very bottom of the page
    // the final heading always wins, so the tail of the TOC highlights even when
    // the last section is short (an IntersectionObserver can't reach it there).
    const OFFSET = 120;
    let raf = 0;
    const compute = () => {
      raf = 0;
      if (visible.length === 0) return;
      const last = visible[visible.length - 1];
      const scrollEl = document.documentElement;
      const atBottom = window.innerHeight + window.scrollY >= scrollEl.scrollHeight - 2;
      if (atBottom) {
        if (last) activeHeading.set(last.slug);
        return;
      }
      let active = visible[0]?.slug ?? '';
      for (const h of visible) {
        const el = document.getElementById(h.slug);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= OFFSET) active = h.slug;
        else break;
      }
      activeHeading.set(active);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  });
</script>

{#if visible.length > 0}
  <nav aria-label="Table of contents" class="text-sm">
    <p class="mb-2 font-semibold">On this page</p>
    <!-- The `<ul>` left border is the continuous rail; each item overlays a 2px
         border segment (via -ml-px) whose color is primary only when active, so it
         appears to slide to the active heading as the border-color transitions. -->
    <ul class="border-l border-border">
      {#each visible as heading (heading.slug)}
        <li>
          <a
            href="#{heading.slug}"
            class="-ml-px block border-l-2 py-1 text-muted-foreground transition-colors hover:text-foreground"
            class:text-primary={current === heading.slug}
            class:font-medium={current === heading.slug}
            style:border-left-color={current === heading.slug ? 'var(--primary)' : 'transparent'}
            style:padding-left="{0.75 + (heading.depth - 2) * 0.75}rem"
          >
            {heading.text}
          </a>
        </li>
      {/each}
    </ul>
  </nav>
{/if}
