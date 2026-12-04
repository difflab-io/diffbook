import { PrevNext } from '@cloudvoyant/helical-react';
import type { BookConfig, BookTreeNode, TocItem } from 'diffbook-core';
import type { ClientBookLinks } from '../lib/book-links';
import { ArticleBody } from './article-body';
import { DocsHome } from './docs-home';
import { MdxIslands } from './mdx-islands';

interface BookDocumentProps {
  config: BookConfig;
  tree: BookTreeNode[];
  pages: { slug: string; title: string }[];
  links: ClientBookLinks;
  page: { slug: string; title: string };
  html: string;
  toc: TocItem[];
  catalogHome?: string;
}

export function BookDocument({ config, tree, pages, links, page, html, toc, catalogHome }: BookDocumentProps) {
  const index = pages.findIndex((candidate) => candidate.slug === page.slug);
  const previous = index > 0 ? pages[index - 1] : undefined;
  const next = index >= 0 ? pages[index + 1] : undefined;
  return (
    <DocsHome
      config={config}
      tree={tree}
      links={links}
      currentPath={links.document(page.slug)}
      headings={toc}
      catalogHome={catalogHome}
    >
      <h1>{page.title}</h1>
      <ArticleBody html={html} />
      <PrevNext
        prev={previous ? { title: previous.title, href: links.document(previous.slug) } : undefined}
        next={next ? { title: next.title, href: links.document(next.slug) } : undefined}
      />
      {/* key by slug so this remounts on client-side navigation between
          documents (same route → React would otherwise reuse the instance and
          its empty-deps effect would never re-run, leaving the new page's
          islands stuck on their loading skeleton). Remounting re-sets the Manim
          scenes global before re-dispatching the hydration event. */}
      <MdxIslands key={page.slug} />
    </DocsHome>
  );
}
