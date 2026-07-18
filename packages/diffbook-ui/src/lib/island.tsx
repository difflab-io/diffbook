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

/**
 * Hydrate all `[data-diffbook-island]` elements whose `name` appears in the
 * given `registry`. Idempotent — each element is hydrated at most once (marked
 * via `data-diffbook-hydrated`).
 */
export function hydrateIslands(registry: IslandRegistry): void {
  // Guard: only runs in the browser.
  if (typeof document === 'undefined') return;

  // Dynamic import so this module can be imported in SSR without crashing
  // (react-dom/client has no server export). The call-sites in client/islands.ts
  // are exclusively client-side, so the dynamic import always resolves.
  void import('react-dom/client').then(({ createRoot }) => {
    const { createElement } = React;
    const els = document.querySelectorAll<HTMLElement>('[data-diffbook-island]');

    for (const el of els) {
      // Skip already-hydrated elements.
      if (el.dataset['diffbookHydrated'] === 'true') continue;

      const name = el.getAttribute('data-diffbook-island');
      if (!name) continue;

      const Component = registry[name];
      if (!Component) continue;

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

      el.dataset['diffbookHydrated'] = 'true';
      createRoot(el).render(createElement(Component, props));
    }
  });
}
