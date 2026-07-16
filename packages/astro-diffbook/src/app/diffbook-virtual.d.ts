declare module 'virtual:diffbook/config' {
  const config: {
    base?: string;
    title?: string;
    theme?: string;
    themePicker?: boolean;
    [key: string]: unknown;
  };
  export default config;
}
declare module 'virtual:diffbook/content' {
  interface DiffbookHeading {
    depth: number;
    slug: string;
    text: string;
  }
  interface DiffbookRoute {
    slug: string;
    url: string;
    frontmatter: { title?: string; description?: string; order?: number };
    headings: DiffbookHeading[];
  }
  const site: {
    routes: DiffbookRoute[];
    nav: unknown[];
    home: unknown;
  };
  export default site;
}
declare module 'virtual:diffbook/themes' {
  const themes: { names: string[]; active: string; enabled: boolean };
  export default themes;
}
declare module 'virtual:diffbook/collection' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const modules: Record<string, () => Promise<any>>;
  export const docsDir: string;
  export default modules;
}
declare module 'virtual:diffbook/animations' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const scenes: Record<string, () => Promise<{ default: (...args: any[]) => any }>>;
}
declare module 'virtual:diffbook/styles.css';
declare module 'virtual:diffbook/components/*' {
  import type { ComponentType } from 'react';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c: ComponentType<any>;
  export default c;
}
declare module 'virtual:diffbook/mdx-components' {
  import type { ComponentType } from 'react';
  export const mdxComponents: Record<string, ComponentType>;
}
