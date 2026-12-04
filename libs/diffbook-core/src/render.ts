import path from 'node:path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSlug from 'rehype-slug';
import rehypeShiki from '@shikijs/rehype';
import rehypeStringify from 'rehype-stringify';
import { visit, SKIP } from 'unist-util-visit';
import { toString as hastToString } from 'hast-util-to-string';
import type { Root, Element } from 'hast';
import type { TocItem } from './types';

export type { TocItem };
// Re-exported so host apps can anchor + collect MDX headings without depending
// on rehype-slug directly (keeps the slugger version pinned here).
export { default as rehypeSlug } from 'rehype-slug';

/**
 * Route context for an article being rendered. Relative inter-page links are
 * rewritten with the active source mode's document route strategy.
 */
export interface RenderContext {
  /** Article route slug (path within the book, no extension), e.g. "a/b/deep". */
  slug: string;
  /**
   * True for a directory index page: relative links resolve against the folder
   * (`slug`) itself, not its parent — so `./sub` from `guide/index.md` resolves
   * to `guide/sub`.
   */
  isIndex?: boolean;
  /**
   * Builds a route for a book-relative document slug.
   */
  document(slug: string): string;
  /**
   * Deploy base path (e.g. `/diffbook`), no trailing slash. When set, root-absolute
   * author links (`/api/x`) and assets are prefixed with it so they resolve under a
   * based static host. Empty/undefined in dev, where the router owns the base.
   */
  base?: string;
}

/** True for hrefs that must pass through untouched: empty, root-absolute, pure
 *  anchor/query, protocol-relative, or any `scheme:` URL (http, mailto, tel, …). */
function isNonRelativeHref(href: string): boolean {
  if (href === '') return true;
  if (href.startsWith('/') || href.startsWith('#') || href.startsWith('?')) return true;
  if (href.startsWith('//')) return true;
  return /^[a-z][a-z0-9+.-]*:/i.test(href);
}

/**
 * rehype plugin: rewrite relative links between book pages into in-app routes.
 * A relative href is resolved against the current
 * article's slug directory, has its `.md`/`.mdx` extension stripped, and a
 * trailing `index`/`readme` segment dropped (folder index → folder route).
 * Any `#hash`/`?query` suffix is preserved. Links that escape the book root, or
 * absolute / protocol / pure-anchor hrefs, are left unchanged.
 */
function rehypeRewriteLinks(ctx: RenderContext) {
  const slugDir = ctx.isIndex ? ctx.slug || '.' : path.posix.dirname(ctx.slug || '.');
  return (tree: Root) => {
    visit(tree, 'element', (node: Element) => {
      if (node.tagName !== 'a') return;
      const raw = node.properties?.href;
      if (typeof raw !== 'string') return;

      // Root-absolute author links (`/api/x`) are real app routes that omit the deploy
      // base; prefix it so they resolve on a based static host (skip protocol-relative
      // `//`, and anything already under the base). Anchors/queries/scheme URLs fall
      // through to isNonRelativeHref below untouched.
      if (
        ctx.base &&
        raw.startsWith('/') &&
        !raw.startsWith('//') &&
        raw !== ctx.base &&
        !raw.startsWith(`${ctx.base}/`)
      ) {
        node.properties = { ...node.properties, href: `${ctx.base}${raw}` };
        return;
      }

      if (isNonRelativeHref(raw)) return;

      // Split off a trailing #hash/?query so it survives the rewrite.
      const suffixMatch = /[#?].*$/.exec(raw);
      const suffix = suffixMatch ? suffixMatch[0] : '';
      const pathPart = suffix ? raw.slice(0, raw.length - suffix.length) : raw;
      if (pathPart === '') return;

      const joined = path.posix.join(slugDir === '.' ? '' : slugDir, pathPart);
      const normalized = path.posix.normalize(joined);

      // Strip .md/.mdx, drop a trailing index/readme, then trim slashes.
      const toRoute = (p: string) =>
        p
          .replace(/\.(mdx?)$/i, '')
          .replace(/(^|\/)(index|readme)$/i, '$1')
          .replace(/\/+$/, '')
          .replace(/^\/+/, '');

      if (normalized.startsWith('..')) return;

      const resolved = toRoute(normalized);
      node.properties = {
        ...node.properties,
        href: `${ctx.document(resolved)}${suffix}`,
      };
    });
  };
}

/** The result of rendering an article body to HTML. */
export interface RenderedArticle {
  /** Fully-rendered, Shiki-highlighted HTML — mounted directly on the client (no eval). */
  html: string;
  /** h2/h3 headings collected during render, in document order. */
  toc: TocItem[];
}

/** Fence-tag aliases → Shiki language ids (so ```c#``` / ```c++``` / ```hs``` work). */
const LANG_ALIASES: Record<string, string> = {
  'c#': 'csharp',
  cs: 'csharp',
  'c++': 'cpp',
  cxx: 'cpp',
  hs: 'haskell',
  ex: 'elixir',
  mdx: 'jsx',
};

/** rehype plugin: collect h2/h3 headings (with their anchor id) into `toc`. */
export function rehypeCollectToc(toc: TocItem[]) {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element) => {
      if (node.tagName !== 'h2' && node.tagName !== 'h3') return;
      const id = node.properties?.id;
      if (!id) return;
      toc.push({ slug: String(id), text: hastToString(node), depth: node.tagName === 'h2' ? 2 : 3 });
    });
  };
}

/** rehype plugin: remove the first h1 (the title is rendered from frontmatter). */
function rehypeStripLeadingH1() {
  return (tree: Root) => {
    let removed = false;
    visit(tree, 'element', (node: Element, index, parent) => {
      if (!removed && node.tagName === 'h1' && parent && index != null) {
        parent.children.splice(index, 1);
        removed = true;
        return [SKIP, index];
      }
    });
  };
}

/**
 * rehype plugin: turn ```mermaid fences into `<pre class="mermaid">…source…</pre>`
 * so Shiki skips them and the client renders them with mermaid.
 */
export function rehypeMarkMermaid() {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element) => {
      if (node.tagName !== 'pre') return;
      const code = node.children.find((c): c is Element => c.type === 'element' && c.tagName === 'code');
      const cls = (code?.properties?.className as string[] | undefined) ?? [];
      if (!code || !cls.includes('language-mermaid')) return;
      const source = hastToString(code);
      node.properties = { className: ['mermaid'] };
      node.children = [{ type: 'text', value: source }];
    });
  };
}

/**
 * Render an article body (markdown) to Shiki-highlighted HTML plus its table of
 * contents. Rewrites relative inter-page links to in-app routes. Runs entirely
 * server-side; the client mounts the HTML directly with no
 * `eval`/`new Function`, so it works under a strict CSP. Code is highlighted here
 * (dual github-light/github-dark via CSS variables); mermaid fences are marked for
 * client rendering.
 */
export async function renderArticle(body: string, ctx: RenderContext): Promise<RenderedArticle> {
  const toc: TocItem[] = [];
  const pipeline = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeCollectToc, toc);
  const file = await pipeline
    .use(rehypeStripLeadingH1)
    .use(rehypeMarkMermaid)
    .use(rehypeRewriteLinks, ctx)
    .use(rehypeShiki, {
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
      langAlias: LANG_ALIASES,
      // `defaultLanguage` styles fences with no language, `fallbackLanguage` those
      // with an unknown one — both as plaintext, so every code block renders as a
      // themed `pre.shiki` (light background + copy button), never a bare dark <pre>.
      defaultLanguage: 'plaintext',
      fallbackLanguage: 'plaintext',
    })
    .use(rehypeStringify)
    .process(body);
  return { html: String(file), toc };
}
