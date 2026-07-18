import { describe, expect, it } from 'vitest';
import type { Code, Html, Root } from 'mdast';
import remarkCodeBlock from '../src/remark-code-block.js';

/** Build a minimal mdast root containing a single fenced code node. */
function codeTree(lang: string | null, value: string, meta?: string): Root {
  const code: Code = { type: 'code', lang, meta: meta ?? null, value };
  return { type: 'root', children: [code] };
}

/** Run the plugin and return the (possibly replaced) first child. */
function transform(tree: Root) {
  remarkCodeBlock()(tree);
  return tree.children[0];
}

/** Parse the JSON props out of the emitted island <div> html. */
function propsOf(node: Html): Record<string, unknown> {
  const m = /data-diffbook-props="([^"]*)"/.exec(node.value);
  if (!m) throw new Error(`no props in: ${node.value}`);
  const json = m[1]!
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  return JSON.parse(json) as Record<string, unknown>;
}

describe('remarkCodeBlock', () => {
  it('rewrites a plain fence into a CodeBlockCopy island div', () => {
    const node = transform(codeTree('ts', 'const x = 1;'));
    expect(node.type).toBe('html');
    const html = (node as Html).value;
    expect(html).toContain('data-diffbook-island="CodeBlockCopy"');
    expect(html).toContain('class="not-prose"');
    const props = propsOf(node as Html);
    expect(props).toEqual({ code: 'const x = 1;', language: 'ts' });
  });

  it('extracts filename from title= meta', () => {
    const node = transform(codeTree('ts', 'x', 'title="config.ts"'));
    expect(propsOf(node as Html)['filename']).toBe('config.ts');
  });

  it('extracts filename from a bare file.ext meta token', () => {
    const node = transform(codeTree('js', 'x', 'button.js'));
    expect(propsOf(node as Html)['filename']).toBe('button.js');
  });

  it('falls back to language "text" for an unlabelled fence', () => {
    const node = transform(codeTree(null, 'plain'));
    expect(propsOf(node as Html)['language']).toBe('text');
  });

  it('leaves ```mermaid fences untouched (handled by rehypeMermaidBlock)', () => {
    const tree = codeTree('mermaid', 'graph TD; A-->B');
    const node = transform(tree);
    expect(node.type).toBe('code');
    expect((node as Code).lang).toBe('mermaid');
  });

  it('rewrites plain fences but preserves a mermaid fence in a mixed document', () => {
    // Regression guard: a doc with BOTH a plain fence and a mermaid fence must
    // yield exactly one CodeBlockCopy island AND leave the mermaid `code` node
    // intact so rehypeMermaidBlock (post-Shiki) can turn it into <Mermaid>. If
    // the plugin ever swallowed the mermaid fence, diagrams would stop rendering.
    const tree: Root = {
      type: 'root',
      children: [
        { type: 'code', lang: 'ts', meta: null, value: 'const x = 1;' },
        { type: 'code', lang: 'mermaid', meta: null, value: 'flowchart TD; A-->B' },
      ],
    };
    remarkCodeBlock()(tree);

    const [first, second] = tree.children;
    expect(first!.type).toBe('html');
    expect((first as Html).value).toContain('data-diffbook-island="CodeBlockCopy"');
    // The mermaid fence survives untouched as a `code` node with its source.
    expect(second!.type).toBe('code');
    expect((second as Code).lang).toBe('mermaid');
    expect((second as Code).value).toBe('flowchart TD; A-->B');
  });

  it('HTML-escapes code so quotes/tags cannot break out of the attribute', () => {
    const node = transform(codeTree('html', '<a href="x">& </a>'));
    const html = (node as Html).value;
    // The raw double-quote/angle brackets from the code must be entity-encoded.
    expect(html).not.toMatch(/data-diffbook-props="[^"]*"[^>]*href/);
    expect(propsOf(node as Html)['code']).toBe('<a href="x">& </a>');
  });
});
