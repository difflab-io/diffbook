import { env } from '$env/dynamic/private';
import {
  GitBookUnavailableError,
  readRegistry,
  renderArticle,
  type BookConfig,
  type BookPage,
  type BookTreeNode,
  type RegisteredBook,
  type TocItem,
} from 'diffbook-core';
import { renderMdx } from '../mdx';
import { currentSourceMode, resolveSourceContext, type SourceMode } from './source-mode';

export interface BookResult {
  book: RegisteredBook;
  config: BookConfig | null;
  mode: SourceMode;
  unavailable: string | null;
}

export interface RenderedPageResult {
  page: BookPage;
  html: string;
  toc: TocItem[];
}

export function getAppMode(): SourceMode {
  return currentSourceMode();
}

export async function getCatalog(): Promise<RegisteredBook[] | null> {
  if (currentSourceMode() !== 'registry') return null;
  return Object.values((await readRegistry()).books);
}

export async function getBook(bookSlug?: string): Promise<BookResult> {
  try {
    const context = await resolveSourceContext(bookSlug);
    return { book: context.book, config: await context.source.config(), mode: context.mode, unavailable: null };
  } catch (error) {
    if (error instanceof GitBookUnavailableError) {
      const registry = await readRegistry();
      const book = bookSlug ? registry.books[bookSlug] : undefined;
      if (!book) throw error;
      return { book, config: null, mode: 'registry', unavailable: error.message };
    }
    throw error;
  }
}

export async function getTree(bookSlug?: string): Promise<BookTreeNode[]> {
  return (await resolveSourceContext(bookSlug)).source.tree();
}

export async function getPage(bookSlug: string | undefined, slug: string): Promise<BookPage | null> {
  return (await resolveSourceContext(bookSlug)).source.page(slug);
}

export async function getRenderedPage(bookSlug: string | undefined, slug: string): Promise<RenderedPageResult | null> {
  const context = await resolveSourceContext(bookSlug);
  const page = await context.source.page(slug);
  if (!page) return null;
  if (page.isMdx) {
    const { html, toc } = await renderMdx(page.body);
    return { page, html, toc };
  }
  const base = (env.DIFFBOOK_BASE ?? '/').replace(/\/$/, '');
  const rendered = await renderArticle(page.body, {
    slug: page.slug,
    isIndex: page.isIndex,
    document: context.links.document,
    base,
  });
  return { page, ...rendered };
}
