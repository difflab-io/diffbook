import { rankDocs, tokenize, type BookSearchDoc } from './bm25.js';
import type { BookSource, BookTreeNode } from './types.js';

/**
 * Build the search index for a book: one {@link BookSearchDoc} per page,
 * carrying routing metadata (slug/title) AND the pre-tokenized fields BM25
 * ranks. The static exporter serialises this to `search-index.json`; the
 * browser ranks it with the shared `rankDocs` (same algorithm as the server's
 * native search), so keyword search works fully offline on the static site.
 */
export async function buildBookSearchIndex(source: BookSource): Promise<BookSearchDoc[]> {
  const out: BookSearchDoc[] = [];

  // The book's root index page is the home route, not a tree node — index it too.
  const home = await source.page('');
  if (home) {
    out.push({
      slug: '',
      title: home.title,
      fields: { title: tokenize(home.title), body: tokenize(home.body) },
    });
  }

  async function visit(nodes: BookTreeNode[]): Promise<void> {
    for (const node of nodes) {
      if (node.slug) {
        const page = await source.page(node.slug);
        if (page) {
          out.push({
            slug: page.slug,
            title: page.title,
            fields: { title: tokenize(page.title), body: tokenize(page.body) },
          });
        }
      }
      if (node.children) await visit(node.children);
    }
  }

  await visit(await source.tree());
  return out;
}

/** A ranked search hit: the doc plus its normalized score and a match snippet. */
export interface BookSearchHit extends BookSearchDoc {
  score?: number;
  snippet?: string;
}

/** Collapse markup/whitespace so snippets read as prose, not raw Markdown. */
function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`_~|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract a short excerpt around the first query-term occurrence in `text`.
 * Falls back to the leading excerpt when no term matches (e.g. the hit came
 * from the title while the body text differs).
 */
export function makeSnippet(text: string, query: string, radius = 80): string {
  const plain = plainText(text);
  if (!plain) return '';
  const lower = plain.toLowerCase();
  let at = -1;
  for (const term of tokenize(query)) {
    const found = lower.indexOf(term);
    if (found !== -1 && (at === -1 || found < at)) at = found;
  }
  if (at === -1) return plain.length > radius * 2 ? `${plain.slice(0, radius * 2).trimEnd()}…` : plain;
  const start = Math.max(0, at - radius);
  const end = Math.min(plain.length, at + radius);
  return `${start > 0 ? '…' : ''}${plain.slice(start, end).trim()}${end < plain.length ? '…' : ''}`;
}

/**
 * Native server-side search: build the index from the book's current pages and
 * rank it with BM25, attaching a body snippet to each hit. Rebuilt per call so
 * dev-mode edits are searchable immediately (no stale index).
 */
export async function searchBookPages(source: BookSource, query: string, limit = 20): Promise<BookSearchHit[]> {
  const ranked = rankDocs(query, await buildBookSearchIndex(source));
  const hits: BookSearchHit[] = [];
  for (const doc of ranked.slice(0, limit)) {
    const page = await source.page(doc.slug);
    hits.push({ ...doc, ...(page ? { snippet: makeSnippet(page.body, query) } : {}) });
  }
  return hits;
}
