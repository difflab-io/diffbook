import type { DiffbookConfig } from '../config/schema.js';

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
}

export interface Route {
  slug: string;
  url: string;
  frontmatter: PageFrontmatter;
  headings: Heading[];
}

export interface HomeData {
  title?: string;
  tagline?: string;
  cover?: string;
  toc: boolean;
  actions?: { text: string; link: string }[];
}

export interface SiteData {
  config: DiffbookConfig;
  nav: NavNode[];
  routes: Route[];
  home: HomeData;
}

export interface SearchResult {
  title: string;
  url: string;
  excerpt: string;
  score?: number;
}

// ---- Component prop/event contracts (diffbook-svelte MUST implement these $props) ----
export interface SidebarProps {
  nav: NavNode[];
  currentPath: string;
}

export interface NavbarProps {
  title: string;
  logo?: string;
  nav: { text: string; link: string }[];
  showSearch: boolean;
  /** Home link for the logo/title. Defaults to "/" when omitted. */
  homeLink?: string;
  /** GitHub repository URL. When set, a GitHub icon link is rendered (opens new tab). */
  github?: string;
  /** Whether to show the mobile hamburger (only when a sidebar exists). Defaults to true. */
  showMenu?: boolean;
  /** Whether to render the theme picker (config.themePicker). Defaults to false. */
  showThemePicker?: boolean;
}

export interface HeroProps {
  title: string;
  tagline?: string;
  cover?: string;
  actions?: { text: string; link: string }[];
}

export interface CardProps {
  title: string;
  href?: string;
  description?: string;
  icon?: string;
}

export interface TableOfContentProps {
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

export type SlotName = 'Sidebar' | 'Navbar' | 'Hero' | 'Card' | 'TableOfContent' | 'CodeBlock' | 'Search';

export * from './verify.js';
