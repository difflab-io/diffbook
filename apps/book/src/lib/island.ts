import { mount, unmount, type Component } from 'svelte';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type IslandRegistry = Record<string, Component<any>>;

const ISLAND_INSTANCES = new Map<HTMLElement, Record<string, unknown>>();

function sweepDetachedInstances(): void {
  for (const [el, instance] of ISLAND_INSTANCES) {
    if (el.isConnected) continue;
    try {
      void unmount(instance);
    } catch {
      /* container already detached */
    }
    ISLAND_INSTANCES.delete(el);
  }
}

export function hydrateIslands(registry: IslandRegistry): void {
  if (typeof document === 'undefined') return;
  sweepDetachedInstances();

  const els = document.querySelectorAll<HTMLElement>('[data-diffbook-island]');
  for (const el of els) {
    if (el.dataset['diffbookHydrated'] === 'true') continue;
    const name = el.getAttribute('data-diffbook-island');
    if (!name) continue;
    const IslandComponent = registry[name];
    if (!IslandComponent) continue;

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
    el.innerHTML = '';
    try {
      const instance = mount(IslandComponent, { target: el, props });
      ISLAND_INSTANCES.set(el, instance);
    } catch {
      delete el.dataset['diffbookHydrated'];
    }
  }
}
