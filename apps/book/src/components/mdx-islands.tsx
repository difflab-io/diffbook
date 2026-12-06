import { useEffect } from 'react';

/**
 * Boots the interactive MDX islands for the current document. The rendered
 * article HTML (mounted by `ArticleBody` via `dangerouslySetInnerHTML`) contains
 * only SSR placeholders for components like `Chart`, `Quiz`, `YouTube`, and the
 * code blocks; this component lazy-loads the client island runtime and fires the
 * `diffbook:page-load` event that drives hydration.
 *
 * Because it is keyed by page slug at the call site (`book-document.tsx`), it
 * remounts on client-side navigation, re-running this effect so a
 * newly-navigated page's islands hydrate too.
 */
export function MdxIslands() {
  useEffect(() => {
    void import('../lib/mdx-islands-client').then(() => {
      document.dispatchEvent(new Event('diffbook:page-load'));
    });
  }, []);
  return null;
}
