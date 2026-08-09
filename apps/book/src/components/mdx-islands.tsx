import { useEffect } from 'react';
import { scenes } from 'virtual:diffbook/manim-scenes';

/**
 * Boots the interactive MDX islands for the current document. The rendered
 * article HTML (mounted by `ArticleBody` via `dangerouslySetInnerHTML`) contains
 * only SSR placeholders for components like `Chart`, `Quiz`, `Manim`, and the
 * code blocks; this component lazy-loads the client island runtime and fires the
 * `diffbook:page-load` event that drives hydration.
 *
 * It is not Manim-specific — `diffbook-ui/client/islands` hydrates *every* island
 * type on the page. It also publishes the page's Manim scene map on `window`
 * first, so the `Manim` island (which resolves its `scene` prop at runtime) has
 * it available before hydration runs. Because it's keyed by page slug at the call
 * site (`book-document.tsx`), it remounts on client-side navigation, re-running
 * this effect so a newly-navigated page's islands hydrate too.
 */
export function MdxIslands() {
  useEffect(() => {
    window.__DIFFBOOK_MANIM_SCENES__ = scenes;
    void import('diffbook-ui/client/islands').then(() => {
      document.dispatchEvent(new Event('diffbook:page-load'));
    });
  }, []);
  return null;
}
