import { createFileRoute } from '@tanstack/react-router';
import { BookDocument } from '../components/book-document';
import { BookHome } from '../components/book-home';
import { Library } from '../components/library';
import { DocsHome } from '../components/docs-home';
import { Unavailable } from '../components/unavailable';
import { createBookLinks } from '../lib/book-links';
import { pagesFromTree } from '../lib/book-view';
import { getBook, getCatalog, getRenderedPage, getTree } from '../server/book';

export const Route = createFileRoute('/')({
  loader: async () => {
    const catalog = await getCatalog();
    if (catalog !== null) return { catalog };
    const [book, tree, rendered] = await Promise.all([
      getBook({ data: {} }),
      getTree({ data: {} }),
      getRenderedPage({ data: { slug: '' } }),
    ]);
    return { book, tree, rendered };
  },
  head: ({ loaderData }) => {
    const config = loaderData && 'book' in loaderData ? loaderData.book?.config : undefined;
    if (!config) return {};
    return {
      meta: [
        { title: config.title },
        ...(config.description ? [{ name: 'description', content: config.description }] : []),
      ],
      links: config.favicon ? [{ rel: 'icon', href: config.favicon }] : [],
    };
  },
  component: HomeComponent,
});

function HomeComponent() {
  const data = Route.useLoaderData();
  if ('catalog' in data) return <Library books={data.catalog ?? []} />;
  if (data.book.unavailable) return <Unavailable message={data.book.unavailable} />;
  const config = data.book.config;
  if (!config) return null;
  const links = createBookLinks(data.book.mode, data.book.book.slug);
  const pages = pagesFromTree(data.tree);
  if (config.mode === 'book') return <BookHome config={config} tree={data.tree} links={links} />;
  if (!data.rendered) return <DocsHome config={config} tree={data.tree} links={links} currentPath={links.home} />;
  return (
    <BookDocument
      config={config}
      tree={data.tree}
      pages={pages}
      links={links}
      page={data.rendered.page}
      html={data.rendered.html}
      toc={data.rendered.toc}
    />
  );
}
