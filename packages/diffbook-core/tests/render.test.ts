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
