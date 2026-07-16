// packages/diffbook-ui/src/diffbook-virtual.d.ts
// Ambient declarations for the Astro-provided virtual modules and Vite env that the
// interactive components consume at runtime. The real modules are supplied by the
// astro-diffbook integration (Phase 4); these keep the standalone `tsc` build type-safe.
// Runtime import specifiers must stay byte-identical to the Svelte originals.

interface DiffbookHeading {
  depth: number;
  slug: string;
  text: string;
}

interface DiffbookRoute {
  slug: string;
  url: string;
  frontmatter: { title?: string; description?: string } & Record<string, unknown>;
  headings?: DiffbookHeading[];
}

declare module 'virtual:diffbook/content' {
  const site: {
    routes?: DiffbookRoute[];
    nav?: unknown[];
    home?: unknown;
  };
  export default site;
}

declare module 'virtual:diffbook/config' {
  const config: {
    base?: string;
  } & Record<string, unknown>;
  export default config;
}

declare module 'virtual:diffbook/themes' {
  const themesData: {
    names?: string[];
    active?: string;
  };
  export default themesData;
}

// Window globals injected by astro-diffbook scripts.
interface Window {
  /** Registry of manim-web scene loaders, keyed by scene basename. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  __DIFFBOOK_MANIM_SCENES__?: Record<string, () => Promise<{ default: (...args: any[]) => any }>>;
}

interface ImportMetaEnv {
  readonly BASE_URL?: string;
}

interface ImportMeta {
  readonly env?: ImportMetaEnv;
}
