// Ambient types for the diffbook-core virtual modules that provider components consume.
declare module 'virtual:diffbook/config' {
  const config: { base?: string; title?: string; [key: string]: unknown };
  export default config;
}
declare module 'virtual:diffbook/themes' {
  const themes: {
    /** Available theme names (`default` first). */
    names: string[];
    /** The config-selected active theme. */
    active: string;
    /** Whether the theme picker UI is enabled (config.themePicker). */
    enabled: boolean;
  };
  export default themes;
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
    frontmatter: { title?: string; description?: string };
    headings: DiffbookHeading[];
  }
  const site: {
    routes: DiffbookRoute[];
    nav: unknown[];
    home: unknown;
  };
  export default site;
}
