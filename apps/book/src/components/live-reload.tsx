import { useEffect } from 'react';
import { useRouter } from '@tanstack/react-router';

/**
 * Re-renders the active project page when its source file changes on disk. The
 * caller only mounts this component in project mode, so registry and static
 * contexts never open an SSE connection.
 */
export function LiveReload() {
  const router = useRouter();
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void router.invalidate();
    };
    document.addEventListener('visibilitychange', onVisible);

    const es = new EventSource('/api/watch');
    es.onmessage = () => {
      void router.invalidate().then(() => document.dispatchEvent(new Event('diffbook:page-load')));
    };
    es.onerror = () => {
      /* EventSource auto-reconnects; nothing to do */
    };

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      es.close();
    };
  }, [router]);

  return null;
}
