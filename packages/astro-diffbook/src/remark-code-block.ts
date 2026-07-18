/**
 * Remark plugin that rewrites DEFAULT fenced ```lang code blocks into a
 * `CodeBlockCopy` island (copy button + filename header), so plain markdown
 * fences render with the theme-aware component instead of a bare Shiki
 * `<pre class="astro-code">`.
 *
 * ## Why remark (mdast), not rehype
 *
 * The fence's meta string (`title="config.ts"`, the text after the language on
 * the opening fence) lives ONLY on the mdast `code` node's `.meta` — Astro's
 * Shiki rehype transformer discards it entirely (post-Shiki `<code>` has no
 * data/meta). Running at the mdast stage, BEFORE Shiki, is the only place the
 * filename/title survives.
 *
 * ## Why a raw HTML node, not an mdxJsxFlowElement
 *
 * `<Content components={mdxComponents} />` renders both `.md` and `.mdx`, but a
 * plain `.md` pipeline cannot compile MDX JSX nodes (`mdxJsxFlowElement`). So we
 * emit the island PLACEHOLDER markup as a raw `html` node — exactly what
 * diffbook-ui's `<Island>` renders at SSR:
 *   `<div data-diffbook-island="CodeBlockCopy" data-diffbook-props="{...}">`
 * The client hydration bridge (`client/islands.ts`) then lazy-loads + hydrates
 * it, identical to an explicit `<CodeBlockCopy />` in MDX. This works in BOTH
 * `.md` and `.mdx`.
 *
 * ## Ordering / guards
 *
 * `mermaid` fences are skipped here — they are handled by `rehypeMermaidBlock`
 * (which still runs post-Shiki on the highlighted `<pre>`). Any language listed
 * in `SKIP_LANGS` is left as a normal fence for another plugin to own.
 */
import type { Code, Root } from 'mdast';
import { visit } from 'unist-util-visit';

/** Fences whose language is owned by another plugin — leave them untouched. */
const SKIP_LANGS = new Set(['mermaid']);

/** Escape a string for safe use inside a double-quoted HTML attribute. */
function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Resolve a fence's filename from its meta string, e.g. ```ts title="config.ts".
 * Accepts `title=` / `filename=` / `file=` (quoted or bare) and, failing that, a
 * lone bare `file.ext` token.
 */
function filenameFromMeta(meta: string | null | undefined): string | undefined {
  if (!meta) return undefined;
  const kv = /(?:title|filename|file)=(?:"([^"]+)"|'([^']+)'|(\S+))/.exec(meta);
  if (kv) return kv[1] ?? kv[2] ?? kv[3];
  const bare = /(^|\s)([\w./-]+\.[A-Za-z0-9]+)(\s|$)/.exec(meta);
  return bare ? bare[2] : undefined;
}

export default function remarkCodeBlock() {
  return (tree: Root) => {
    visit(tree, 'code', (node: Code, index, parent) => {
      if (index == null || !parent) return;

      const language = node.lang ?? 'text';
      if (SKIP_LANGS.has(language)) return;

      const filename = filenameFromMeta(node.meta);

      // Serialize the component props exactly as the <Island> wrapper would.
      const props: Record<string, string> = { code: node.value, language };
      if (filename) props['filename'] = filename;

      const html = `<div data-diffbook-island="CodeBlockCopy" data-diffbook-props="${escapeAttr(
        JSON.stringify(props),
      )}" class="not-prose"></div>`;

      (parent.children as unknown[])[index] = { type: 'html', value: html };
    });
  };
}
