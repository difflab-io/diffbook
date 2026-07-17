// Re-export the canonical typed options so `import type { DiffbookOptions } from 'diffbook'` works.
export type { DiffbookOptions } from '../options.js';

import type { DiffbookOptions } from '../options.js';

// ---- SSG data types ----
export interface NavNode {
  label: string;
  link?: string;
  items?: NavNode[];
  order?: number;
}

export interface Heading {
  depth: number;
  slug: string;
  text: string;
  /** Word-equivalents of content before this heading within its page (for page-number estimation). */
  offset?: number;
}

export interface PageFrontmatter {
  title?: string;
  date?: string;
  author?: string;
  order?: number;
  hidden?: boolean;
  draft?: boolean;
  cover?: string;
  slug?: string;
  description?: string;
  label?: string;
}

export interface Route {
  slug: string;
  url: string;
  frontmatter: PageFrontmatter;
  headings: Heading[];
  /** Estimated content length in word-equivalents (prose words + weighted code lines). */
  wordCount?: number;
}

export interface HomeData {
  title?: string;
  tagline?: string;
  cover?: string;
  toc: boolean;
  mode?: 'default' | 'book';
  bookTocDepth?: number;
  actions?: { text: string; link: string }[];
  notice?: { variant?: string; title?: string; body?: string };
  author?: string;
}

export interface SiteData {
  config: DiffbookOptions;
  nav: NavNode[];
  routes: Route[];
  home: HomeData;
  ogCards: Record<string, OgCard>;
}

export interface OgCard {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
}

export interface SearchResult {
  title: string;
  url: string;
  excerpt: string;
  score?: number;
}

// ---- Component prop/event contracts (island components MUST implement these $props) ----
export interface SidebarProps {
  nav: NavNode[];
  currentPath: string;
}

export interface NavbarProps {
  title: string;
  logo?: string;
  nav: { text: string; link: string }[];
  showSearch: boolean;
  homeLink?: string;
  github?: string;
  showMenu?: boolean;
  showThemePicker?: boolean;
}

export interface HeroProps {
  title: string;
  tagline?: string;
  cover?: string;
  actions?: { text: string; link: string }[];
  layout?: 'full' | 'meta';
}

export interface CardProps {
  title: string;
  href?: string;
  description?: string;
  icon?: string;
}

export interface OnThisPageProps {
  headings: Heading[];
  activeSlug?: string;
}

export interface CodeBlockProps {
  code: string;
  lang?: string;
  filename?: string;
}

export interface SearchProps {
  placeholder?: string;
}

export type SlotName = 'Sidebar' | 'Navbar' | 'Hero' | 'Card' | 'OnThisPage' | 'CodeBlock' | 'Search';
