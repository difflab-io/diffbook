import { createFileRoute, notFound } from '@tanstack/react-router';
import { BookDocument } from '../components/book-document';
import { createBookLinks } from '../lib/book-links';
import { pagesFromTree } from '../lib/book-view';
import { getBook, getRenderedPage, getTree } from '../server/book';

export const Route = createFileRoute('/$')({
  loader: async ({ params }) => {
    const slug = params._splat ?? '';
    const [book, tree, rendered] = await Promise.all([
      getBook({ data: {} }),
      getTree({ data: {} }),
      getRenderedPage({ data: { slug } }),
    ]);
    if (!rendered) throw notFound();
    return { book, tree, rendered };
  },
  component: ProjectBookPage,
});

function ProjectBookPage() {
  const { book, tree, rendered } = Route.useLoaderData();
  if (!book.config) return null;
  const links = createBookLinks(book.mode, book.book.slug);
  return (
    <BookDocument
      config={book.config}
      tree={tree}
      pages={pagesFromTree(tree)}
      links={links}
      page={rendered.page}
      html={rendered.html}
      toc={rendered.toc}
    />
  );
}
