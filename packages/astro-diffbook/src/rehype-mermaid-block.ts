/**
 * Rehype plugin that rewrites fenced ```mermaid code blocks into an MDX
 * `<Mermaid code={...} />` element. This allows plain markdown fenced blocks to
 * render as interactive, theme-aware Mermaid diagrams without requiring an
 * explicit import in MDX files.
 *
 * The plugin runs as a rehype pass. It locates `<pre><code class="language-mermaid">`
 * nodes (the standard hast representation of a fenced code block) and replaces
 * the parent `<pre>` with an `mdxJsxFlowElement` for `Mermaid`. The component
 * name resolves through the MDX components map (`mdxComponents` from diffbook-ui)
 * which is passed to `<Content components={mdxComponents} />` in the route.
 */
import type { Element, Root, Text } from 'hast';
import { visit } from 'unist-util-visit';

/** Decode common HTML entities that may appear in raw code text. */
function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/');
}

/** Recursively extract the text content of a hast node tree. */
function textContent(node: Element | Text): string {
  if (node.type === 'text') return node.value;
  if ('children' in node) {
    return (node.children as (Element | Text)[]).map(textContent).join('');
  }
  return '';
}

/** Check whether a <code> element has a `language-mermaid` class. */
function isMermaidCode(node: Element): boolean {
  const className = node.properties?.['className'];
  if (Array.isArray(className)) {
    return className.some((c) => String(c) === 'language-mermaid');
  }
  return false;
}

/** Check whether a <pre> element is a mermaid block (pre-Shiki or post-Shiki). */
function isMermaidPre(node: Element): boolean {
  // Post-Shiki: <pre data-language="mermaid" class="astro-code ...">
  if (node.properties?.['dataLanguage'] === 'mermaid') return true;
  // Pre-Shiki: <pre> containing <code class="language-mermaid">
  return node.children.some(
    (child): child is Element => child.type === 'element' && child.tagName === 'code' && isMermaidCode(child),
  );
}

export default function rehypeMermaidBlock() {
  return (tree: Root) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'pre' || index == null || !parent) return;
      if (!isMermaidPre(node)) return;

      // Find the <code> child inside this <pre> to extract its text.
      const codeChild = node.children.find(
        (child): child is Element => child.type === 'element' && child.tagName === 'code',
      );
      if (!codeChild) return;

      const rawCode = decodeEntities(textContent(codeChild)).trim();

      // Replace the <pre> node with an MDX JSX flow element.
      // The MDX compiler resolves `Mermaid` from the components map.
      const mdxNode = {
        type: 'mdxJsxFlowElement' as const,
        name: 'Mermaid',
        attributes: [
          {
            type: 'mdxJsxAttribute' as const,
            name: 'code',
            value: rawCode,
          },
        ],
        children: [],
        data: { _mdxExplicitJsx: true },
      };

      (parent.children as unknown[])[index] = mdxNode;
    });
  };
}
