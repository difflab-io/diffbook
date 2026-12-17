<script lang="ts">
  import { invalidateAll } from '$app/navigation';

  $effect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void invalidateAll();
    };
    document.addEventListener('visibilitychange', onVisible);

    const es = new EventSource('/api/watch');
    es.onmessage = () => {
      void invalidateAll().then(() => document.dispatchEvent(new Event('diffbook:page-load')));
    };
    es.onerror = () => {
      /* EventSource auto-reconnects */
    };

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      es.close();
    };
  });
</script>
