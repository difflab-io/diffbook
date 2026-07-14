<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../utils.js';

  type Props = { class?: string; children?: Snippet };

  let { class: className, children }: Props = $props();
</script>

<div class={cn('relative overflow-y-auto', className)}>
  {@render children?.()}
</div>
