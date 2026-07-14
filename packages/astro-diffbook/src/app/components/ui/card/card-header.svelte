<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = {
    class?: string;
    children?: Snippet;
  } & Omit<HTMLAttributes<HTMLDivElement>, 'class'>;

  let { class: className, children, ...rest }: Props = $props();
</script>

<div class={cn('flex flex-col space-y-1.5 p-5', className)} {...rest}>
  {@render children?.()}
</div>
