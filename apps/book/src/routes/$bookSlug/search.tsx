import { useMemo } from 'react';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { BookSearch } from '../../components/book-search';
import { DocsHome } from '../../components/docs-home';
import { createBookLinks } from '../../lib/book-links';
import { useBookSearch } from '../../lib/search-static';
import { getAppMode, getBook, getTree } from '../../server/book';
import { searchBook } from '../../server/search';

export const Route = createFileRoute('/$bookSlug/search')({
  validateSearch: (search: Record<string, unknown>) => ({ q: typeof search.q === 'string' ? search.q : '' }),
  // See the root /search route: the loader must not re-run client-side because
  // the static export has no server functions.
  shouldReload: false,
  loader: async ({ params, location }) => {
    if ((await getAppMode()) !== 'registry') throw notFound();
    const rawQuery = (location.search as { q?: unknown }).q;
    const query = typeof rawQuery === 'string' ? rawQuery : '';
    const [book, tree, searchData] = await Promise.all([
      getBook({ data: { bookSlug: params.bookSlug } }),
      getTree({ data: { bookSlug: params.bookSlug } }),
      searchBook({ data: { bookSlug: params.bookSlug, query } }),
    ]);
    return { book, tree, searchData };
  },
  component: RegisteredSearch,
});

function RegisteredSearch() {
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
