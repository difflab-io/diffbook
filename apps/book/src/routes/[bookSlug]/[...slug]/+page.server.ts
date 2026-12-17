import { error } from '@sveltejs/kit';
import { getAppMode, getBook, getRenderedPage, getTree } from '../../../lib/server/book';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const mode = getAppMode();
  const bookSlug = mode === 'registry' ? params.bookSlug : undefined;
  const slug = mode === 'registry' ? params.slug : [params.bookSlug, params.slug].filter(Boolean).join('/');
  const [book, tree, rendered] = await Promise.all([
    getBook(bookSlug),
    getTree(bookSlug),
    getRenderedPage(bookSlug, slug),
  ]);
  if (!rendered) throw error(404, 'Not found');
  return { book, tree, rendered };
};
