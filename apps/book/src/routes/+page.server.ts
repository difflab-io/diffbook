import { getBook, getCatalog, getRenderedPage, getTree } from '../lib/server/book';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const catalog = await getCatalog();
  if (catalog !== null) return { kind: 'catalog' as const, catalog };
  const [book, tree, rendered] = await Promise.all([getBook(), getTree(), getRenderedPage(undefined, '')]);
  return { kind: 'book' as const, book, tree, rendered };
};
