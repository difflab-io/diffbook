<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = {
    class?: string;
    children?: Snippet;
  } & Omit<HTMLAttributes<HTMLHeadingElement>, 'class'>;

  let { class: className, children, ...rest }: Props = $props();
</script>

<h3 class={cn('font-semibold leading-none tracking-tight', className)} {...rest}>
  {@render children?.()}
</h3>
