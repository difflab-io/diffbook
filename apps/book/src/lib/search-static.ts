import { base } from '$app/paths';
import { env as publicEnv } from '$env/dynamic/public';
import { rankDocs, type BookSearchDoc } from 'diffbook-core/bm25';
import type { ClientBookLinks } from './book-links';
import type { SearchResult } from './server/search';

export function isStaticExport(): boolean {
  return publicEnv.PUBLIC_DIFFBOOK_STATIC === '1';
}

export interface BookSearchData {
  results: SearchResult[];
  unavailable?: string;
  pending?: boolean;
}

let staticIndex: Promise<BookSearchDoc[]> | undefined;
function loadStaticIndex(): Promise<BookSearchDoc[]> {
  const normalizedBase = base.replace(/\/$/, '');
  return (staticIndex ??= fetch(`${normalizedBase}/search-index.json`)
    .then((response) => (response.ok ? (response.json() as Promise<BookSearchDoc[]>) : []))
    .catch(() => []));
}

export async function searchStatic(query: string, links: ClientBookLinks): Promise<BookSearchData> {
  const trimmed = query.trim();
  if (!trimmed) return { results: [] };
  const docs = await loadStaticIndex();
  return {
    results: rankDocs(trimmed, docs).map((doc) => ({
      href: links.document(doc.slug),
      title: doc.title,
      ...(doc.score === undefined ? {} : { score: doc.score }),
    })),
  };
}
