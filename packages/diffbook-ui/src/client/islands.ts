/**
 * Client entry point for diffbook interactive MDX islands.
 *
 * Loaded by Diffbook after an MDX document is mounted. It detects which island
 * names are present, lazily imports ONLY
 * those implementation modules (so recharts/mermaid etc. never load on pages
 * that don't use the component), builds an IslandRegistry, and hydrates.
 *
 * ## Registering a new island
 *
 * 1. Create the implementation component at
 *    `packages/diffbook-ui/src/components/<Name>.impl.tsx`
 *    (export the component as `default`).
 *
 * 2. Add an entry to the `ISLAND_LOADERS` map below:
 *    ```ts
 *    '<Name>': () => import('../components/<Name>.impl.js'),
 *    ```
 *
 * 3. In `packages/diffbook-ui/src/mdx-components.ts`, add a thin wrapper that
 *    renders `<Island name="<Name>" props={...} />` so MDX authors write
 *    `<Name ...props />` and get the island placeholder at SSR time.
 *
 * That's it — the bridge handles lazy loading + hydration automatically.
 */

import { hydrateIslands, type IslandRegistry } from '../lib/island.js';

/**
 * Static map of island name → dynamic import for its implementation module.
 * Each module must `export default` the React component.
 *
 * Only islands whose name appears in the current page's DOM will be imported,
 * keeping the bundle lean (e.g. recharts is never fetched on a page without
 * a Chart island).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ISLAND_LOADERS: Record<string, () => Promise<{ default: React.ComponentType<any> }>> = {
  // Each entry maps a name (matching the `name` prop passed to `<Island>`)
  // to a dynamic import of the `.impl.tsx` module:
  Chart: () => import('../components/Chart.impl.js'),
  Manim: () => import('../components/Manim.impl.js'),
  Quiz: () => import('../components/Quiz.impl.js'),
  YoutubeVideo: () => import('../components/YouTube.impl.js'),
  YouTube: () => import('../components/YouTube.impl.js'), // back-compat alias
  SingleChoiceQuestion: () => import('../components/Quiz.impl.js').then((m) => ({ default: m.StandaloneSingleChoice })),
  MultipleChoiceQuestion: () =>
    import('../components/Quiz.impl.js').then((m) => ({ default: m.StandaloneMultipleChoice })),
  NumericQuestion: () => import('../components/Quiz.impl.js').then((m) => ({ default: m.StandaloneNumericQuestion })),
  CodeBlockCopy: () => import('../components/CodeBlocks.impl.js').then((m) => ({ default: m.CodeBlockCopy })),
  MultiFileCodeBlock: () => import('../components/CodeBlocks.impl.js').then((m) => ({ default: m.MultiFileCodeBlock })),
  LanguageTabsCodeBlock: () =>
    import('../components/CodeBlocks.impl.js').then((m) => ({ default: m.LanguageTabsCodeBlock })),
};

async function boot(): Promise<void> {
  // Collect the set of island names actually present on the page.
  const els = document.querySelectorAll<HTMLElement>('[data-diffbook-island]');
  if (els.length === 0) return;

  const needed = new Set<string>();
  for (const el of els) {
    const name = el.getAttribute('data-diffbook-island');
    if (name) needed.add(name);
  }

  // Lazy-import only the implementations that are needed on this page.
  const registry: IslandRegistry = {};
  const promises: Promise<void>[] = [];

  for (const name of needed) {
    const loader = ISLAND_LOADERS[name];
    if (!loader) continue;

    promises.push(
      loader().then((mod) => {
        registry[name] = mod.default;
      }),
    );
  }

  await Promise.all(promises);
  hydrateIslands(registry);
}

// Run after DOM is ready.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void boot());
} else {
  void boot();
}

// TanStack navigation and scoped development invalidation re-mount document HTML.
document.addEventListener('diffbook:page-load', () => void boot());
