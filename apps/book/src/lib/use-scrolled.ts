import { useEffect, useState } from 'react';

export function useScrolled(): boolean {
  // Always start `false` so SSR and the client's first render agree (avoids a
  // hydration mismatch on the scroll-dependent topnav border). The effect below
  // syncs the real scroll position immediately after mount.
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 0);
    }
    onScroll(); // sync actual position on mount (e.g. deep-linked mid-page)
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return scrolled;
}
