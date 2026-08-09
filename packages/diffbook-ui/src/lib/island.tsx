import * as React from 'react';

/* ------------------------------------------------------------------ */
/*  SSR wrapper — renders a marker div that the client entry hydrates  */
/* ------------------------------------------------------------------ */

export interface IslandProps {
  name: string;
  props?: unknown;
  children?: React.ReactNode;
}

/**
 * SSR island placeholder. Renders a `<div>` with `data-diffbook-island` and
 * `data-diffbook-props` so the client entry (`client/islands.ts`) can find it,
 * lazy-load the component implementation, and `createRoot` + render it.
 *
 * `children` is an optional SSR skeleton / no-JS fallback that is shown until
 * hydration replaces the element's content.
 */
export function Island({ name, props, children }: IslandProps) {
  return (
    <div data-diffbook-island={name} data-diffbook-props={JSON.stringify(props ?? {})} className="not-prose">
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Client-side hydration                                              */
/* ------------------------------------------------------------------ */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type IslandRegistry = Record<string, React.ComponentType<any>>;

/** Minimal shape of a react-dom `Root` (avoids importing the type into SSR). */
interface Root {
  render(children: React.ReactNode): void;
  unmount(): void;
}

/**
 * React roots created for hydrated islands, keyed by their host element. Each
 * island gets its own `createRoot` — deliberately, so React attaches the root's
 * native event listeners to the island element itself and interactive islands
 * (Quiz, questions) receive clicks. (A single shared root portalling into the
 * islands would break that: its listeners would sit on a container that is not
 * a DOM ancestor of the portalled content, so events never reach React.)
 *
 * On client-side navigation `ArticleBody` replaces its `innerHTML`, which
 * DETACHES the old island nodes but leaves their roots alive. Left unmanaged
 * these accumulate every navigation and pollute React 18's shared scheduler,
 * which eventually starves the new page's island roots — the islands render
 * their skeleton but never their content ("loading forever", worse each nav,
 * fine on a full reload). We track roots here so each boot can dispose the ones
 * whose element has left the document before mounting new ones.
 */
const ISLAND_ROOTS = new Map<HTMLElement, Root>();

/** Unmount and forget any tracked root whose host element is no longer in the DOM. */
function sweepDetachedRoots(): void {
  for (const [el, root] of ISLAND_ROOTS) {
    if (el.isConnected) continue;
    try {
      root.unmount();
    } catch {
      // Container already gone — nothing to dispose.
    }
    ISLAND_ROOTS.delete(el);
  }
}

/**
 * Hydrate all `[data-diffbook-island]` elements whose `name` appears in the
 * given `registry`. Idempotent — each element is hydrated at most once (marked
 * via `data-diffbook-hydrated`).
 */
export function hydrateIslands(registry: IslandRegistry): void {
  // Guard: only runs in the browser.
  if (typeof document === 'undefined') return;

  // Dispose roots orphaned by a previous navigation before doing anything else.
  sweepDetachedRoots();

  // CLAIM elements SYNCHRONOUSLY, before any async work. boot() runs more than
  // once (module import + `diffbook:page-load` event), so two hydrateIslands
  // calls can overlap. If the "already hydrated?" check and the claim straddled
  // the async `import('react-dom/client')` below, both invocations could pass the
  // guard for the same element and each call `createRoot` on it — the second
  // detaches the first root, leaving the island stuck on its loading skeleton
  // forever. Marking here (synchronously) makes the claim atomic per element.
  const { createElement } = React;
  const claimed: { el: HTMLElement; Component: IslandRegistry[string]; props: Record<string, unknown> }[] = [];
  const els = document.querySelectorAll<HTMLElement>('[data-diffbook-island]');

  for (const el of els) {
    if (el.dataset['diffbookHydrated'] === 'true') continue;

    const name = el.getAttribute('data-diffbook-island');
    if (!name) continue;

    const Component = registry[name];
    if (!Component) continue; // impl not loaded yet — a later boot() will claim it

    // Parse props — guard against malformed JSON.
    let props: Record<string, unknown> = {};
    const raw = el.getAttribute('data-diffbook-props');
    if (raw) {
      try {
        props = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        // Malformed JSON — hydrate with empty props.
      }
    }

    el.dataset['diffbookHydrated'] = 'true'; // claim now, mount after the async import
    claimed.push({ el, Component, props });
  }

  if (claimed.length === 0) return;

  // Dynamic import so this module can be imported in SSR without crashing
  // (react-dom/client has no server export). The call-sites in client/islands.ts
  // are exclusively client-side, so the dynamic import always resolves.
  void import('react-dom/client')
    .then(({ createRoot }) => {
      for (const { el, Component, props } of claimed) {
        const root = createRoot(el);
        ISLAND_ROOTS.set(el, root); // track so a later navigation can unmount it
        root.render(createElement(Component, props));
      }
    })
    .catch(() => {
      // If the dynamic import REJECTS (e.g. a chunk failed to load), the
      // elements we claimed synchronously above would otherwise stay flagged
      // forever and remain stuck on their loading skeleton. Release the claim
      // so a later boot() can retry hydration.
      for (const { el } of claimed) {
        delete el.dataset['diffbookHydrated'];
      }
    });
}
