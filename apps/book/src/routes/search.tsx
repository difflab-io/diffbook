import { useMemo } from 'react';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { BookSearch } from '../components/book-search';
import { DocsHome } from '../components/docs-home';
import { createBookLinks } from '../lib/book-links';
import { useBookSearch } from '../lib/search-static';
import { getAppMode, getBook, getTree } from '../server/book';
import { searchBook } from '../server/search';

export const Route = createFileRoute('/search')({
  validateSearch: (search: Record<string, unknown>) => ({ q: typeof search.q === 'string' ? search.q : '' }),
  // The static export prerenders this page once (empty query) and ranks results
  // client-side; server functions don't exist on a static host, so the loader
  // must never re-run in the browser. Live navigation here is full-page (plain
  // form GET), so SSR still re-runs the loader per request in dev/preview.
  shouldReload: false,
  loader: async ({ location }) => {
    if ((await getAppMode()) === 'registry') throw notFound();
    const rawQuery = (location.search as { q?: unknown }).q;
    const query = typeof rawQuery === 'string' ? rawQuery : '';
    const [book, tree, searchData] = await Promise.all([
      getBook({ data: {} }),
      getTree({ data: {} }),
      searchBook({ data: { query } }),
    ]);
    return { book, tree, searchData };
  },
  component: ProjectSearch,
});

function ProjectSearch() {
  const { book, tree, searchData } = Route.useLoaderData();
  const { q } = Route.useSearch();
  const links = useMemo(
    () => (book.config ? createBookLinks(book.mode, book.book.slug) : undefined),
    [book.config, book.mode, book.book.slug],
  );
  const data = useBookSearch(q, links, searchData);
  if (!book.config || !links) return null;
  return (
    <DocsHome config={book.config} tree={tree} links={links} currentPath={links.search}>
      <BookSearch action={links.search} query={q} {...data} />
    </DocsHome>
  );
}
