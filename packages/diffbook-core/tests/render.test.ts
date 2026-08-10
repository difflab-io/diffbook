import { expect, it } from 'vitest';
import { renderArticle } from '../src/index.js';

it('renders headings and rewrites relative Markdown links through the active book route', async () => {
  const rendered = await renderArticle('# Guide\n\n## Install\n\n[Next](next.md#details)', {
    slug: 'guide/start',
    document: (slug) => `/handbook/${slug}`,
  });

  expect(rendered.html).toContain('href="/handbook/guide/next#details"');
  expect(rendered.toc).toEqual([{ slug: 'install', text: 'Install', depth: 2 }]);
});

it('resolves relative links on a directory-index page against the page folder', async () => {
  const rendered = await renderArticle('[Sub](sub)', {
    slug: 'guide',
    isIndex: true,
    document: (slug) => `/handbook/${slug}`,
  });

  expect(rendered.html).toContain('href="/handbook/guide/sub"');
});

it('resolves relative links on a leaf page against the parent folder', async () => {
  const rendered = await renderArticle('[Sub](sub)', {
    slug: 'guide/page',
    isIndex: false,
    document: (slug) => `/handbook/${slug}`,
  });

  expect(rendered.html).toContain('href="/handbook/guide/sub"');
});

it('resolves relative links on the root index page against the book root', async () => {
  const rendered = await renderArticle('[Sub](sub)', {
    slug: '',
    isIndex: true,
    document: (slug) => `/handbook/${slug}`,
  });

  expect(rendered.html).toContain('href="/handbook/sub"');
});
