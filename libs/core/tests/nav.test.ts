import { it, expect, describe } from 'vitest';
import { buildNav, parseSummary } from '../src/content/nav.js';
import type { Route } from '../src/contracts/index.js';

const route = (slug: string, order?: number, title?: string): Route => ({
  slug,
  url: slug === '' ? '/' : `/${slug}`,
  frontmatter: { slug, order, title: title ?? slug },
  headings: [],
});

describe('buildNav', () => {
  it('orders top-level routes by frontmatter.order', () => {
    const nav = buildNav([route('b', 2), route('a', 1)]);
    expect(nav.map((n) => n.label)).toEqual(['a', 'b']);
  });

  it('groups nested routes under their first segment', () => {
    const nav = buildNav([route('guide/install', 1), route('guide/usage', 2)]);
    const group = nav.find((n) => n.label === 'guide');
    expect(group?.items?.map((i) => i.link)).toEqual(['/guide/install', '/guide/usage']);
  });
});

describe('parseSummary', () => {
  it('parses a flat list of links', () => {
    const nav = parseSummary('# Summary\n- [Intro](index.md)\n- [Guide](guide.md)\n');
    expect(nav.map((n) => n.label)).toEqual(['Intro', 'Guide']);
    expect(nav[1]?.link).toBe('/guide');
  });

  it('nests indented links under their parent', () => {
    const nav = parseSummary('- [Guide](guide.md)\n    - [Sub](guide/sub.md)\n');
    expect(nav[0]?.label).toBe('Guide');
    expect(nav[0]?.items?.[0]?.label).toBe('Sub');
    expect(nav[0]?.items?.[0]?.link).toBe('/guide/sub');
  });
});
