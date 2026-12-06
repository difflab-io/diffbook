export type BookMode = 'book' | 'docs';

export type BookSourceDescriptor =
  { type: 'local'; root: string } | { type: 'git'; url: string; ref?: string; subdirectory?: string };

export interface RegisteredBook {
  slug: string;
  title: string;
  source: BookSourceDescriptor;
  registeredAt: string;
  lastOpenedAt: string;
}

export interface DiffbookRegistry {
  version: 1;
  books: Record<string, RegisteredBook>;
}

export interface BookConfig {
  title: string;
  description?: string;
  logo?: string;
  favicon?: string;
  docs: string;
  mode: BookMode;
  theme: string;
  nav?: { text: string; link: string }[];
  repo?: string;
  copyright?: { text: string; url?: string };
  home?: {
    tagline?: string;
    cover?: string;
    actions?: { text: string; link: string }[];
    notice?: { title?: string; body?: string; variant?: 'info' | 'success' | 'warning' | 'error' | 'none' };
  };
}

export interface BookPage {
  slug: string;
  title: string;
  order?: number;
  /** `private` hides the page from navigation trees; the page remains accessible by direct URL. */
  audience?: 'private';
  body: string;
  sourcePath: string;
  isMdx: boolean;
  /** True when the source file is a directory index (`index`/`readme` basename); relative in-content links resolve against the page's own folder. */
  isIndex: boolean;
}

export interface BookTreeNode {
  title: string;
  slug?: string;
  children?: BookTreeNode[];
}

export interface BookSource {
  readonly descriptor: BookSourceDescriptor;
  config(): Promise<BookConfig>;
  tree(): Promise<BookTreeNode[]>;
  page(slug: string): Promise<BookPage | null>;
  docsDirectory(): Promise<string>;
}

export interface TocItem {
  slug: string;
  text: string;
  depth: number;
}
