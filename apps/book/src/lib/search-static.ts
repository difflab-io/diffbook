import { useEffect, useState } from 'react';
import { rankDocs, type BookSearchDoc } from 'diffbook-core/bm25';
import type { ClientBookLinks } from './book-links';
import type { SearchResult } from '../server/search';

/** True when this bundle was built for the static export (no server fns). */
export const STATIC_EXPORT = import.meta.env.VITE_DIFFBOOK_STATIC === '1';

export interface BookSearchData {
  results: SearchResult[];
  unavailable?: string;
  /** True while the static index is being fetched/ranked client-side. */
  pending?: boolean;
}

// The static search index is a root asset beside the prerendered pages; fetched
// + cached once, then ranked in the browser with the same BM25 scorer the
// server uses in dev/preview, so the static /search page behaves identically.
let staticIndex: Promise<BookSearchDoc[]> | undefined;
function loadStaticIndex(): Promise<BookSearchDoc[]> {
  return (staticIndex ??= fetch(`${import.meta.env.BASE_URL}search-index.json`)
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

/**
 * Resolve the search page's results. Live builds render the server loader's
 * results directly. Static builds ship a prerendered `/search` with an empty
 * result set (and `shouldReload: false`, since server fns don't exist on a
 * static host), so results are computed on the client whenever the query
 * changes — covering both in-app navigation and a direct load of
 * `/search?q=…` (refresh / shared link).
 */
export function useBookSearch(
  query: string,
  links: ClientBookLinks | undefined,
  serverData: BookSearchData,
): BookSearchData {
  const [staticData, setStaticData] = useState<BookSearchData | null>(null);

  useEffect(() => {
    if (!STATIC_EXPORT || !links) return;
    let cancelled = false;
    setStaticData(null);
    void searchStatic(query, links).then((data) => {
      if (!cancelled) setStaticData(data);
    });
    return () => {
      cancelled = true;
    };
  }, [query, links]);

  if (!STATIC_EXPORT) return serverData;
  if (!staticData) return { results: [], pending: query.trim().length > 0 };
  return staticData;
}
