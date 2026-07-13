import type { NavNode, Route } from '../contracts/index.js';

/**
 * Build a nav tree from routes: group by first path segment, order by
 * frontmatter.order (Infinity when absent) then by title.
 * content-pipeline.md §3 (auto-generate from tree + frontmatter order).
 */
export function buildNav(routes: Route[]): NavNode[] {
  const roots = new Map<string, NavNode>();
  const top: NavNode[] = [];

  const sorted = [...routes]
    .filter((r) => r.slug !== '')
    .sort((a, b) => {
      const ao = a.frontmatter.order ?? Number.POSITIVE_INFINITY;
      const bo = b.frontmatter.order ?? Number.POSITIVE_INFINITY;
      if (ao !== bo) return ao - bo;
      return (a.frontmatter.title ?? a.slug).localeCompare(b.frontmatter.title ?? b.slug);
    });

  for (const route of sorted) {
    const label = route.frontmatter.title ?? route.slug;
    const segments = route.slug.split('/').filter(Boolean);
    if (segments.length <= 1) {
      top.push({ label, link: route.url, order: route.frontmatter.order });
      continue;
    }
    const group = segments[0]!;
    let node = roots.get(group);
    if (!node) {
      node = { label: group, items: [] };
      roots.set(group, node);
      top.push(node);
    }
    node.items!.push({
      label,
      link: route.url,
      order: route.frontmatter.order,
    });
  }

  return top;
}

/**
 * Parse a mdBook/GitBook-style SUMMARY.md (nested list of links) into NavNode[].
 * Each `- [Label](path.md)` becomes a node; indentation defines nesting.
 * content-pipeline.md §6.
 */
export function parseSummary(text: string): NavNode[] {
  const LINE_RE = /^(\s*)[-*]\s+\[([^\]]+)\]\(([^)]*)\)/;
  const root: NavNode[] = [];
  const stack: { indent: number; node: NavNode }[] = [];

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(LINE_RE);
    if (!match) continue;
    const indent = match[1]!.length;
    const label = match[2]!.trim();
    const target = match[3]!.trim();
    const link = target ? `/${target.replace(/\.(md|mdx)$/, '').replace(/(^|\/)(index|README)$/, '')}` : undefined;
    const node: NavNode = link ? { label, link } : { label };

    while (stack.length && stack[stack.length - 1]!.indent >= indent) {
      stack.pop();
    }
    if (stack.length === 0) {
      root.push(node);
    } else {
      const parent = stack[stack.length - 1]!.node;
      (parent.items ??= []).push(node);
    }
    stack.push({ indent, node });
  }

  return root;
}
