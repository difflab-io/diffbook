import { createServerFn } from '@tanstack/react-start';
import { GitBookUnavailableError, readRegistry, renderArticle } from 'diffbook-core';
import { renderMdx } from '../lib/mdx';
import { currentSourceMode, resolveSourceContext } from './source-mode';

export const getAppMode = createServerFn({ method: 'GET' }).handler(() => currentSourceMode());

export const getCatalog = createServerFn({ method: 'GET' }).handler(async () => {
  if (process.env.DIFFBOOK_SOURCE_MODE === 'project' || process.env.DIFFBOOK_SOURCE_MODE === 'static') return null;
  return Object.values((await readRegistry()).books);
});

export const getBook = createServerFn({ method: 'GET' })
  .validator((data: { bookSlug?: string }) => data)
  .handler(async ({ data }) => {
    try {
      const context = await resolveSourceContext(data.bookSlug);
      return { book: context.book, config: await context.source.config(), mode: context.mode, unavailable: null };
    } catch (error) {
      if (error instanceof GitBookUnavailableError) {
        const registry = await readRegistry();
        const book = data.bookSlug ? registry.books[data.bookSlug] : undefined;
        if (!book) throw error;
        return { book, config: null, mode: 'registry' as const, unavailable: error.message };
      }
      throw error;
    }
  });

export const getTree = createServerFn({ method: 'GET' })
  .validator((data: { bookSlug?: string }) => data)
  .handler(async ({ data }) => (await resolveSourceContext(data.bookSlug)).source.tree());

export const getPage = createServerFn({ method: 'GET' })
  .validator((data: { bookSlug?: string; slug: string }) => data)
  .handler(async ({ data }) => (await resolveSourceContext(data.bookSlug)).source.page(data.slug));

export const getRenderedPage = createServerFn({ method: 'GET' })
  .validator((data: { bookSlug?: string; slug: string }) => data)
  .handler(async ({ data }) => {
    const context = await resolveSourceContext(data.bookSlug);
    const page = await context.source.page(data.slug);
    if (!page) return null;
    if (page.isMdx) {
      const { html, toc } = await renderMdx(page.body);
      return { page, html, toc };
    }
    const base = (process.env.DIFFBOOK_BASE ?? '/').replace(/\/$/, '');
    const rendered = await renderArticle(page.body, {
      slug: page.slug,
      isIndex: page.isIndex,
      document: context.links.document,
      base,
    });
    return { page, ...rendered };
  });
