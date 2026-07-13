<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../utils.js';

  type Props = {
    open?: boolean;
    side?: 'left' | 'right';
    class?: string;
    onclose?: () => void;
    children?: Snippet;
  };

  let { open = $bindable(false), side = 'left', class: className, onclose, children }: Props = $props();

  function close() {
    open = false;
    onclose?.();
  }
</script>

{#if open}
  <div class="fixed inset-0 z-50">
    <button type="button" class="absolute inset-0 h-full w-full bg-black/50" aria-label="Close" onclick={close}
    ></button>
    <div
      class={cn(
        'absolute top-0 h-full w-72 border-r bg-background p-4 shadow-lg',
        side === 'left' ? 'left-0' : 'right-0 border-l border-r-0',
        className,
      )}
      role="dialog"
      tabindex="-1"
      aria-modal="true"
    >
      {@render children?.()}
    </div>
  </div>
{/if}
