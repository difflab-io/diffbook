import * as React from 'react';

export interface IslandProps {
  name: string;
  props?: unknown;
  children?: React.ReactNode;
}

export function Island({ name, props, children }: IslandProps) {
  return (
    <div data-diffbook-island={name} data-diffbook-props={JSON.stringify(props ?? {})} className="not-prose">
      {children}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type IslandRegistry = Record<string, React.ComponentType<any>>;

interface Root {
  render(children: React.ReactNode): void;
  unmount(): void;
}

const ISLAND_ROOTS = new Map<HTMLElement, Root>();

function sweepDetachedRoots(): void {
  for (const [el, root] of ISLAND_ROOTS) {
    if (el.isConnected) continue;
    try {
      root.unmount();
    } catch {
      /* container already detached */
    }
    ISLAND_ROOTS.delete(el);
  }
}

export function hydrateIslands(registry: IslandRegistry): void {
  if (typeof document === 'undefined') return;
  sweepDetachedRoots();

  const { createElement } = React;
  const claimed: { el: HTMLElement; Component: IslandRegistry[string]; props: Record<string, unknown> }[] = [];
  const els = document.querySelectorAll<HTMLElement>('[data-diffbook-island]');

  for (const el of els) {
    if (el.dataset['diffbookHydrated'] === 'true') continue;
    const name = el.getAttribute('data-diffbook-island');
    if (!name) continue;
    const Component = registry[name];
    if (!Component) continue;

    let props: Record<string, unknown> = {};
    const raw = el.getAttribute('data-diffbook-props');
    if (raw) {
      try {
        props = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        /* fallback to empty props */
      }
    }

    el.dataset['diffbookHydrated'] = 'true';
    claimed.push({ el, Component, props });
  }

  if (claimed.length === 0) return;

  void import('react-dom/client')
    .then(({ createRoot }) => {
      for (const { el, Component, props } of claimed) {
        const root = createRoot(el);
        ISLAND_ROOTS.set(el, root);
        root.render(createElement(Component, props));
      }
    })
    .catch(() => {
      for (const { el } of claimed) {
        delete el.dataset['diffbookHydrated'];
      }
    });
}
