import { createFileRoute, notFound } from '@tanstack/react-router';
import { BookHome } from '../../components/book-home';
import { DocsHome } from '../../components/docs-home';
import { Unavailable } from '../../components/unavailable';
import { createBookLinks } from '../../lib/book-links';
import { pagesFromTree } from '../../lib/book-view';
import { BookDocument } from '../../components/book-document';
import { getAppMode, getBook, getRenderedPage, getTree } from '../../server/book';

export const Route = createFileRoute('/$bookSlug/')({
  loader: async ({ params }) => {
    const mode = await getAppMode();
    if (mode !== 'registry') {
      const [book, tree, rendered] = await Promise.all([
        getBook({ data: {} }),
        getTree({ data: {} }),
        getRenderedPage({ data: { slug: params.bookSlug } }),
      ]);
      if (!rendered) throw notFound();
      return { kind: 'document' as const, book, tree, rendered };
    }
    const book = await getBook({ data: { bookSlug: params.bookSlug } });
    if (book.unavailable) return { kind: 'home' as const, book, tree: [] };
    return { kind: 'home' as const, book, tree: await getTree({ data: { bookSlug: params.bookSlug } }) };
  },
  head: ({ loaderData }) => {
    const config = loaderData?.book.config;
    if (!config) return {};
    const pageTitle = loaderData.kind === 'document' ? loaderData.rendered.page.title : undefined;
    return {
      meta: [
        { title: pageTitle ? `${pageTitle} | ${config.title}` : config.title },
        ...(config.description ? [{ name: 'description', content: config.description }] : []),
      ],
      links: config.favicon ? [{ rel: 'icon', href: config.favicon }] : [],
    };
  },
  component: RegisteredBookHome,
});

function RegisteredBookHome() {
  const data = Route.useLoaderData();
  if (data.kind === 'document') {
    const { book, tree, rendered } = data;
    if (!book.config) return null;
    const links = createBookLinks(book.mode, book.book.slug);
    const catalogHome = book.mode === 'registry' ? '/' : undefined;
    return (
      <BookDocument
        config={book.config}
        tree={tree}
        pages={pagesFromTree(tree)}
        links={links}
        page={rendered.page}
        html={rendered.html}
        toc={rendered.toc}
        catalogHome={catalogHome}
      />
    );
  }
  const { book, tree } = data;
  if (book.unavailable) return <Unavailable message={book.unavailable} />;
  if (!book.config) return null;
  const links = createBookLinks(book.mode, book.book.slug);
  const catalogHome = book.mode === 'registry' ? '/' : undefined;
  return book.config.mode === 'book' ? (
    <BookHome config={book.config} tree={tree} links={links} catalogHome={catalogHome} />
  ) : (
    <DocsHome config={book.config} tree={tree} links={links} currentPath={links.home} catalogHome={catalogHome} />
  );
}
