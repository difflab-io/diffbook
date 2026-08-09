import { createServerFn } from '@tanstack/react-start';
import { searchBookPages } from 'diffbook-core';
import { currentSourceMode, resolveSourceContext } from './source-mode';

export interface SearchResult {
  href: string;
  title: string;
  snippet?: string;
  score?: number;
}

export const searchBook = createServerFn({ method: 'GET' })
  .validator((data: { bookSlug?: string; query: string }) => data)
  .handler(async ({ data }): Promise<{ results: SearchResult[]; unavailable?: string }> => {
    const query = data.query.trim();
    if (!query) return { results: [] };
    if (currentSourceMode() === 'static') {
      // The static export has no server; the search route ranks the pre-built
      // search-index.json client-side with the same BM25 scorer instead.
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
  });
