import { LocalBookSource, readRegistry, resolveBookSource, type BookSource, type RegisteredBook } from 'diffbook-core';

export type SourceMode = 'registry' | 'project' | 'static';

export interface BookLinks {
  home: string;
  document(slug: string): string;
  configured(link: string): string;
}

export interface SourceContext {
  mode: SourceMode;
  book: RegisteredBook;
  source: BookSource;
  links: BookLinks;
}

export function currentSourceMode(): SourceMode {
  const mode = process.env.DIFFBOOK_SOURCE_MODE;
  return mode === 'project' || mode === 'static' ? mode : 'registry';
}

function links(mode: SourceMode, bookSlug?: string): BookLinks {
  // In-content links are baked into server-rendered HTML and hard-navigated (no
  // router on a static host), so they must be absolute from the deploy base. Prepend
  // DIFFBOOK_BASE (set only for the static export; empty in dev, where a live server
  // and client router handle navigation).
  const base = (process.env.DIFFBOOK_BASE ?? '/').replace(/\/$/, '');
  const prefix = `${base}${mode === 'registry' && bookSlug ? `/${bookSlug}` : ''}`;
  const document = (slug: string): string => {
    const normalized = slug.replace(/^\/+|\/+$/g, '');
    return normalized ? `${prefix}/${normalized}` : prefix || '/';
  };
  return {
    home: prefix || '/',
    document,
    configured: (link: string): string => {
      if (!link || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link)) return link;
      return link.startsWith('/') ? `${prefix}${link}` || '/' : link;
    },
  };
}

export async function resolveSourceContext(bookSlug?: string): Promise<SourceContext> {
  const mode = currentSourceMode();
  if (mode === 'registry') {
    if (!bookSlug) throw new Error('A Diffbook book slug is required in registry mode');
    const book = (await readRegistry()).books[bookSlug];
    if (!book) throw new Error(`Diffbook book "${bookSlug}" was not found`);
    return { mode, book, source: resolveBookSource(book.source), links: links(mode, book.slug) };
  }

  const root = process.env.DIFFBOOK_PROJECT_ROOT ?? process.env.DIFFBOOK_STATIC_PROJECT_ROOT;
  if (!root) throw new Error(`DIFFBOOK_PROJECT_ROOT is required in ${mode} mode`);
  const source = new LocalBookSource(root);
  const config = await source.config();
  const book: RegisteredBook = {
    slug: '',
    title: config.title,
    source: source.descriptor,
    registeredAt: '',
    lastOpenedAt: '',
  };
  return { mode, book, source, links: links(mode) };
}
