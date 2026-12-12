import { error } from '@sveltejs/kit';
import { getAppMode, getBook, getRenderedPage, getTree } from '../../lib/server/book';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const mode = getAppMode();
  if (mode === 'registry') {
    const book = await getBook(params.bookSlug);
    if (book.unavailable || !book.config) {
      return { kind: 'registry-home' as const, book, tree: [], rendered: null };
    }
    const [tree, rendered] = await Promise.all([getTree(params.bookSlug), getRenderedPage(params.bookSlug, '')]);
    return { kind: 'registry-home' as const, book, tree, rendered };
  }

  const [book, tree, rendered] = await Promise.all([getBook(), getTree(), getRenderedPage(undefined, params.bookSlug)]);
  if (!rendered) throw error(404, 'Not found');
  return { kind: 'doc' as const, book, tree, rendered };
};
