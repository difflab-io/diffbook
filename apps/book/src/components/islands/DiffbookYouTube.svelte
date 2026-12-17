<script lang="ts">
  import { YouTube, YoutubeTimestamps } from '@cloudvoyant/helical-svelte';

  interface Props {
    id?: string;
    url?: string;
    title?: string;
    description?: string;
    chapters?: { t: number; label: string }[];
    poster?: string;
  }

  let { id, url, title, description, chapters, poster }: Props = $props();

  const resolvedUrl = $derived.by(() => {
    const raw = url ?? id ?? '';
    return raw.startsWith('http') ? raw : `https://www.youtube.com/watch?v=${raw}`;
  });
</script>

<YouTube url={resolvedUrl} {title} {description} {poster}>
  {#if chapters && chapters.length > 0}
    <YoutubeTimestamps {chapters} />
  {/if}
</YouTube>
