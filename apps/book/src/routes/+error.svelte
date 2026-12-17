<script lang="ts">
  import { page } from '$app/state';
</script>

<svelte:head>
  <title>{page.status} | diffbook</title>
</svelte:head>

<main class="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16">
  <h1 class="text-2xl font-bold tracking-tight">{page.status}</h1>
  <p class="mt-2 text-sm text-muted-foreground">{page.error?.message ?? 'Page not found'}</p>
</main>
