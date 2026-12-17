import { searchBookPages } from 'diffbook-core';
import { currentSourceMode, resolveSourceContext } from './source-mode';

export interface SearchResult {
  href: string;
  title: string;
  snippet?: string;
  score?: number;
}

export async function searchBook(data: {
  bookSlug?: string;
  query: string;
}): Promise<{ results: SearchResult[]; unavailable?: string }> {
  const query = data.query.trim();
  if (!query) return { results: [] };
  if (currentSourceMode() === 'static') {
    return { results: [] };
  }

  const context = await resolveSourceContext(data.bookSlug);
  const hits = await searchBookPages(context.source, query);
  return {
    results: hits.map((hit) => ({
      href: context.links.document(hit.slug),
      title: hit.title,
      ...(hit.snippet ? { snippet: hit.snippet } : {}),
      ...(hit.score === undefined ? {} : { score: hit.score }),
    })),
  };
}
