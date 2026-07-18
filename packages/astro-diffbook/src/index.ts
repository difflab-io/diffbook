export { default } from './integration.js';
export type { DiffbookOptions, DiffbookUserOptions } from './options.js';

// SSG-data + slot types owned by this integration (not the UI library).
export type { Route, SiteData, HomeData, SlotName } from './types/index.js';

// Component prop contracts + shared shapes are authoritative in diffbook-ui (typed
// React props). Re-exported here so `import type { SidebarProps } from 'astro-diffbook'`
// keeps working for consumers overriding components with typed React props.
export type {
  NavNode,
  Heading,
  SearchResult,
  SidebarProps,
  NavbarProps,
  HeroProps,
  CardProps,
  OnThisPageProps,
  CodeBlockProps,
  SearchProps,
  FileEntry,
  LanguageTab,
} from 'diffbook-ui';
