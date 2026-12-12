<script lang="ts">
  import { navigating } from '$app/state';
  import { untrack } from 'svelte';

  let width = $state(0);
  let visible = $state(false);

  const loading = $derived(navigating.to !== null);
  const complete = $derived(width === 100);

  $effect(() => {
    const isLoading = loading;
    const isVisible = untrack(() => visible);
    let raf = 0;
    let hide: ReturnType<typeof setTimeout> | undefined;

    if (isLoading) {
      visible = true;
      width = 0;
      raf = requestAnimationFrame(() => {
        width = 90;
      });
    } else if (isVisible) {
      width = 100;
      hide = setTimeout(() => {
        visible = false;
        width = 0;
      }, 300);
    }

    return () => {
      cancelAnimationFrame(raf);
      if (hide) clearTimeout(hide);
    };
  });
</script>

{#if visible}
  <div aria-hidden="true" class="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5">
    <div
      class="h-full bg-primary shadow-[0_0_8px_0] shadow-primary/50"
      style={`width: ${width}%; opacity: ${complete ? 0 : 1}; transition: ${
        complete ? 'width 150ms ease-out, opacity 300ms ease 150ms' : 'width 8s cubic-bezier(0.05, 0.7, 0.1, 1)'
      };`}
    ></div>
  </div>
{/if}
