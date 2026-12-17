<script lang="ts">
  import { cn } from '@cloudvoyant/helical-ui';
  import { tocLinkActiveBase, tocLinkBase, tocListBase, tocNavBase, tocTitleBase } from './styles';
  import type { TableOfContentsProps } from './types';

  let { items, title = 'On this page', class: className }: TableOfContentsProps = $props();

  const visible = $derived(items.filter((item) => item.depth >= 2 && item.depth <= 3));
  let current = $state('');

  const activeValue = $derived(visible.some((item) => item.value === current) ? current : (visible[0]?.value ?? ''));

  $effect(() => {
    const tracked = visible;
    const OFFSET = 120;
    let raf = 0;

    const compute = () => {
      raf = 0;
      if (tracked.length === 0) return;
      const last = tracked[tracked.length - 1];
      const scrollEl = document.documentElement;
      const atBottom = window.innerHeight + window.scrollY >= scrollEl.scrollHeight - 2;
      if (atBottom && last) {
        current = last.value;
        return;
      }
      let active = tracked[0]?.value ?? '';
      for (const item of tracked) {
        const el = document.getElementById(item.value);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= OFFSET) active = item.value;
        else break;
      }
      current = active;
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
  <nav aria-label="Table of contents" class={cn(tocNavBase, className)}>
    <p class={tocTitleBase}>{title}</p>
    <ul class={tocListBase}>
      {#each visible as item (item.value)}
        {@const isCurrent = activeValue === item.value}
        <li>
          <a
            href={`#${item.value}`}
            aria-current={isCurrent ? 'location' : undefined}
            class={cn(tocLinkBase, isCurrent && tocLinkActiveBase)}
            style={`border-left-color: ${isCurrent ? 'var(--primary)' : 'transparent'}; padding-left: ${0.75 + (item.depth - 2) * 0.75}rem;`}
          >
            {item.label}
          </a>
        </li>
      {/each}
    </ul>
  </nav>
{/if}
