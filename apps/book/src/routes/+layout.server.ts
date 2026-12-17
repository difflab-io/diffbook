import { getAppMode } from '../lib/server/book';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({
  mode: getAppMode(),
});
