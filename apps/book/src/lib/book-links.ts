import { base } from '$app/paths';
import type { SourceMode } from './server/source-mode';

export interface ClientBookLinks {
  home: string;
  search: string;
  document(slug: string): string;
  configured(link: string): string;
}

export function createBookLinks(mode: SourceMode, bookSlug: string): ClientBookLinks {
  const normalizedBase = base.replace(/\/$/, '');
  const prefix = `${normalizedBase}${mode === 'registry' && bookSlug ? `/${bookSlug}` : ''}`;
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
