import { error, redirect } from '@sveltejs/kit';
import { getAppMode, getBook, getRenderedPage, getTree } from '../../../lib/server/book';
import { searchBook } from '../../../lib/server/search';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
  const mode = getAppMode();
  if (mode !== 'registry') {
    const [book, tree, rendered] = await Promise.all([
      getBook(),
      getTree(),
      getRenderedPage(undefined, `${params.bookSlug}/search`),
    ]);
    if (!rendered) throw error(404, 'Not found');
    return { kind: 'doc' as const, book, tree, rendered };
  }

  if (!url.searchParams.has('q')) {
    throw redirect(307, `${url.pathname}?q=`);
  }
  const query = url.searchParams.get('q') ?? '';
  const [book, tree, searchData] = await Promise.all([
    getBook(params.bookSlug),
    getTree(params.bookSlug),
    searchBook({ bookSlug: params.bookSlug, query }),
  ]);
  return { kind: 'search' as const, book, tree, searchData, query };
};
