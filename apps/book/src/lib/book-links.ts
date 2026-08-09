import type { SourceMode } from '../server/source-mode';

export interface ClientBookLinks {
  home: string;
  search: string;
  document(slug: string): string;
  configured(link: string): string;
}

// The Vite base (e.g. `/published/` in a static export) is baked into the bundle;
// plain <a href> navigations must include it or they escape the mounted base.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function createBookLinks(mode: SourceMode, bookSlug: string): ClientBookLinks {
  const prefix = `${BASE}${mode === 'registry' && bookSlug ? `/${bookSlug}` : ''}`;
  const document = (slug: string): string => {
    const normalized = slug.replace(/^\/+|\/+$/g, '');
    return normalized ? `${prefix}/${normalized}` : prefix || '/';
  };
  return {
    home: prefix || '/',
    search: `${prefix}/search`,
    document,
    configured: (link: string): string => {
      if (!link || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link)) return link;
      return link.startsWith('/') ? `${prefix}${link}` || '/' : link;
    },
  };
}
