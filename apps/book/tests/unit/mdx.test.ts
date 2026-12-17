import { expect, it } from 'vitest';
import { renderMdx } from '../../src/lib/mdx';

it('renders MDX components without React and preserves math outside inline code', async () => {
  // Arrange
  const source =
    '# Guide\n\n<Notice title="MDX notice">Island content</Notice>\n\n<Figure src="/img.png" alt="Demo" caption="Demo caption" />\n\n\\(x^2\\) and `\\(code\\)`';

  // Act
  const { html } = await renderMdx(source);

  // Assert
  expect(html).toContain('MDX notice');
  expect(html).toContain('Island content');
  expect(html).toContain('Demo caption');
  expect(html).toContain('katex');
  expect(html).toContain('\\(code\\)');
}, 15_000);

it('marks Mermaid fences and explicit Mermaid components for client rendering', async () => {
  // Arrange
  const source = '# Guide\n\n```mermaid\nflowchart LR\n  A --> B\n```\n\n<Mermaid code="flowchart LR\\n  C --> D" />';

  // Act
  const { html } = await renderMdx(source);

  // Assert
  expect(html).toContain('<pre class="mermaid">flowchart LR\n  A --&gt; B\n</pre>');
  expect(html).toContain('data-mermaid-code="&quot;');
  expect(html).toContain('C --&gt; D');
});

it('anchors headings and collects them into a table of contents', async () => {
  // Arrange
  const source = '# Guide\n\n## First Section\n\nText.\n\n### Nested Detail\n';

  // Act
  const { html, toc } = await renderMdx(source);

  // Assert
  expect(html).toContain('id="first-section"');
  expect(html).toContain('id="nested-detail"');
  expect(toc).toEqual([
    { slug: 'first-section', text: 'First Section', depth: 2 },
    { slug: 'nested-detail', text: 'Nested Detail', depth: 3 },
  ]);
});

it('forwards xKey to nameKey for pie Chart islands when nameKey is omitted', async () => {
  // Arrange
  const source =
    '<Chart type="pie" xKey="kind" data={[{ kind: "Guides", count: 12 }, { kind: "Reference", count: 8 }]} series={[{ key: "count", label: "Pages" }]} />';

  // Act
  const { html } = await renderMdx(source);

  // Assert
  expect(html).toContain('data-diffbook-island="Chart"');
  expect(html).toContain('&quot;nameKey&quot;:&quot;kind&quot;');
});
