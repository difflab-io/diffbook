import { createFileRoute, notFound } from '@tanstack/react-router';
import { BookDocument } from '../../components/book-document';
import { createBookLinks } from '../../lib/book-links';
import { pagesFromTree } from '../../lib/book-view';
import { getAppMode, getBook, getRenderedPage, getTree } from '../../server/book';

export const Route = createFileRoute('/$bookSlug/$')({
  loader: async ({ params }) => {
    const mode = await getAppMode();
    const data =
      mode === 'registry'
        ? { bookSlug: params.bookSlug, slug: params._splat ?? '' }
        : { slug: [params.bookSlug, params._splat].filter(Boolean).join('/') };
    const [book, tree, rendered] = await Promise.all([
      getBook({ data: mode === 'registry' ? { bookSlug: params.bookSlug } : {} }),
      getTree({ data: mode === 'registry' ? { bookSlug: params.bookSlug } : {} }),
      getRenderedPage({ data }),
    ]);
    if (!rendered) throw notFound();
    return { book, tree, rendered };
  },
  head: ({ loaderData }) => {
    const config = loaderData?.book.config;
    const pageTitle = loaderData?.rendered?.page.title;
    if (!config) return {};
    return {
      meta: [
        { title: pageTitle ? `${pageTitle} | ${config.title}` : config.title },
        ...(config.description ? [{ name: 'description', content: config.description }] : []),
      ],
      links: config.favicon ? [{ rel: 'icon', href: config.favicon }] : [],
    };
  },
  component: RegisteredBookPage,
});

function RegisteredBookPage() {
  const { book, tree, rendered } = Route.useLoaderData();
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
