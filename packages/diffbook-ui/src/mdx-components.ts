import { Notice } from './components/Notice.js';

export const mdxComponents = { Notice } as const;

export type MdxComponents = typeof mdxComponents;
