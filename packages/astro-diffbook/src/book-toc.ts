// packages/astro-diffbook/src/book-toc.ts
//
// Shared module: builds a book-style table of contents (chapter/page/heading
// tree with content-based page numbers) from the route list. Used to render the
// landing page's book table of contents (index.astro) and to derive the
// prev/next reading order in [...slug].astro.

import type { BookChapter, BookPage } from 'diffbook-ui';
import type { Route } from './types/index.js';

/** Convert a directory name like "getting-started" to "Getting Started". */
function humanize(dir: string): string {
  return dir
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** Prepend `base` to an internal link (external URLs left as-is). */
function withBase(link: string, base: string): string {
  if (!link || link.startsWith('http') || link.startsWith('//')) return link;
  return base + link;
}

/**
 * Build book-style TOC chapters from the route list.
 *
 * Pure function: takes routes + base path, no module globals.
 * Includes content-based page-number logic (WORDS_PER_PAGE = 300, display-order
 * accumulation of `route.wordCount` and per-heading `offset`).
 */
export function buildBookChapters(routes: Route[], base: string): BookChapter[] {
  const normalizedBase = base.replace(/\/$/, '');

  // Pre-scan: find directory index pages and extract chapter metadata (label/order).
  const chapterMeta = new Map<string, { label?: string; order?: number; link?: string }>();
  for (const route of routes) {
    const segments = route.slug.split('/').filter(Boolean);
    if (segments.length === 1) {
      const dirName = segments[0]!;
      const hasChildren = routes.some((r) => {
        const s = r.slug.split('/').filter(Boolean);
        return s.length > 1 && s[0] === dirName;
      });
      if (hasChildren) {
        chapterMeta.set(dirName, {
          label: route.frontmatter.label ?? route.frontmatter.title,
          order: route.frontmatter.order,
          link: withBase(route.url, normalizedBase),
        });
      }
    }
  }

  const chapters: BookChapter[] = [];
  const groups = new Map<string, { pages: BookPage[]; order?: number }>();

  const sorted = routes
    .filter((r) => r.slug !== '')
    .sort((a, b) => {
      const ao = a.frontmatter.order ?? Infinity;
      const bo = b.frontmatter.order ?? Infinity;
      if (ao !== bo) return ao - bo;
      return (a.frontmatter.title ?? a.slug).localeCompare(b.frontmatter.title ?? b.slug);
    });

  // Word-equivalents per page (computed in content.ts) -- recorded per BookPage so
  // page numbers can be assigned in a final pass over the DISPLAY order below.
  const pageWords = new Map<BookPage, number>();

  for (const route of sorted) {
    const segments = route.slug.split('/').filter(Boolean);
    const page: BookPage = {
      title: route.frontmatter.title ?? route.slug,
      href: withBase(route.url, normalizedBase),
      headings: route.headings
        .filter((h) => h.depth >= 2 && h.depth <= 3)
        .map((h) => ({ depth: h.depth, text: h.text, slug: h.slug, offset: h.offset })),
    };
    pageWords.set(page, route.wordCount ?? 0);

    if (segments.length <= 1) {
      const dirName = segments[0]!;
      // If this is a chapter index, don't create a standalone chapter -- it becomes
      // the landing of a group chapter.
      if (chapterMeta.has(dirName)) {
        if (!groups.has(dirName)) {
          const meta = chapterMeta.get(dirName)!;
          const groupData = { pages: [page], order: meta.order };
          groups.set(dirName, groupData);
          chapters.push({
            label: meta.label ?? humanize(dirName),
            link: meta.link,
            pages: groupData.pages,
          });
        }
        continue;
      }
      // Top-level page: becomes its own single-page chapter
      chapters.push({ label: page.title, link: page.href, pages: [page] });
    } else {
      // Nested page: group by first segment
      const groupKey = segments[0]!;
      let group = groups.get(groupKey);
      if (!group) {
        const meta = chapterMeta.get(groupKey);
        group = { pages: [], order: meta?.order };
        groups.set(groupKey, group);
        chapters.push({
          label: meta?.label ?? humanize(groupKey),
          link: meta?.link,
          pages: group.pages,
        });
      }
      group.pages.push(page);
    }
  }

  // Sort chapters by order then label
  chapters.sort((a, b) => {
    const groupA = [...groups.entries()].find(([, g]) => g.pages === a.pages);
    const groupB = [...groups.entries()].find(([, g]) => g.pages === b.pages);
    const ao =
      groupA?.[1].order ??
      (a.pages[0] ? sorted.find((r) => withBase(r.url, normalizedBase) === a.link)?.frontmatter.order : undefined) ??
      Infinity;
    const bo =
      groupB?.[1].order ??
      (b.pages[0] ? sorted.find((r) => withBase(r.url, normalizedBase) === b.link)?.frontmatter.order : undefined) ??
      Infinity;
    if (ao !== bo) return ao - bo;
    return a.label.localeCompare(b.label);
  });

  // Assign content-based page numbers in DISPLAY order (chapter -> page): a printed
  // page holds ~WORDS_PER_PAGE word-equivalents, so page numbers accumulate like a
  // real book -- chapter N starts wherever the preceding content ends.
  const WORDS_PER_PAGE = 300;
  let cumWords = 0;
  for (const chapter of chapters) {
    for (const page of chapter.pages) {
      page.page = 1 + Math.floor(cumWords / WORDS_PER_PAGE);
      for (const heading of page.headings) {
        heading.page = 1 + Math.floor((cumWords + (heading.offset ?? 0)) / WORDS_PER_PAGE);
      }
      cumWords += pageWords.get(page) ?? 0;
    }
  }

  return chapters;
}
