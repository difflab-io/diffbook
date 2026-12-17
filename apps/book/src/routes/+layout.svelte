<script lang="ts">
  import '../styles.css';
  import type { Snippet } from 'svelte';
  import LiveReload from '../components/LiveReload.svelte';
  import RouteProgress from '../components/RouteProgress.svelte';
  import type { LayoutData } from './$types';

  let { data, children }: { data: LayoutData; children: Snippet } = $props();
</script>

<RouteProgress />
<div class="flex min-h-screen flex-col">
  {@render children()}
</div>
{#if data.mode === 'project'}
  <LiveReload />
{/if}
