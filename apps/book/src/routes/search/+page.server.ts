import { error, redirect } from '@sveltejs/kit';
import { getAppMode, getBook, getTree } from '../../lib/server/book';
import { searchBook } from '../../lib/server/search';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
  const mode = getAppMode();
  if (mode === 'registry') throw error(404, 'Not found');
  if (mode !== 'static' && !url.searchParams.has('q')) {
    throw redirect(307, `${url.pathname}?q=`);
  }
  const query = url.searchParams.get('q') ?? '';
  const [book, tree, searchData] = await Promise.all([getBook(), getTree(), searchBook({ query })]);
  return { book, tree, searchData, query };
};
