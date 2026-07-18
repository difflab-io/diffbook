/**
 * Client-side bridge for manim-web scene scripts. Injected by the astro-diffbook
 * integration on every page. It imports the virtual `scenes` map (populated by the
 * vite-plugin's `virtual:diffbook/animations` glob) and exposes it on the window
 * so the diffbook-ui Manim island can look up scene loaders by name at runtime.
 *
 * Each entry in the map is `name -> () => Promise<{ default: (scene) => ... }>`,
 * matching the lazy `import.meta.glob` output.
 */

import { scenes } from 'virtual:diffbook/animations';

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    __DIFFBOOK_MANIM_SCENES__?: Record<string, () => Promise<{ default: (...args: any[]) => any }>>;
  }
}

window.__DIFFBOOK_MANIM_SCENES__ = scenes;
