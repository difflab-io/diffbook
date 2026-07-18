import { it, expect } from '@effect/vitest';
import { it as vit, expect as vexpect, describe as vdescribe } from 'vitest';
import { FileSystem } from '@effect/platform';
import { Effect, Schema } from 'effect';
import { loadSiteData, slugFromPath, buildNav, parseSummary, analyzeContent } from '../src/content.js';
import { buildReadingOrder } from '../src/reading-order.js';
import { DiffbookConfigSchema } from '../src/options.js';
import type { Route } from '../src/types/index.js';

vit('slugFromPath strips extension and index', () => {
  vexpect(slugFromPath('guide/install.md')).toBe('guide/install');
  vexpect(slugFromPath('guide/index.md')).toBe('guide');
  vexpect(slugFromPath('index.md')).toBe('');
});

const config = Schema.decodeUnknownSync(DiffbookConfigSchema)({
  title: 'Test Docs',
  contentPath: 'docs',
});

// Mock FileSystem: one markdown file (docs/index.md), no SUMMARY.md.
const mockFs = FileSystem.layerNoop({
  exists: (p: string) => Effect.succeed(p.endsWith('docs')),
  readDirectory: (p: string) => Effect.succeed(p.endsWith('docs') ? ['index.md'] : []),
  stat: (p: string) =>
    Effect.succeed({
      type: p.endsWith('index.md') ? 'File' : 'Directory',
    } as unknown as FileSystem.File.Info),
  readFileString: () => Effect.succeed('---\ntitle: Home\norder: 1\n---\n# Home\n\nhi'),
});

it.effect('loadSiteData builds routes + home from docs dir', () =>
  Effect.gen(function* () {
    const site = yield* loadSiteData({ config, cwd: '/proj' });
    expect(site.config.title).toBe('Test Docs');
    // Landing title falls back to the top-level config title.
    expect(site.home.title).toBe('Test Docs');
    expect(site.routes.length).toBeGreaterThanOrEqual(1);
    const home = site.routes.find((r) => r.slug === '');
    expect(home?.frontmatter.title).toBe('Home');
  }).pipe(Effect.provide(mockFs)),
);

const route = (slug: string, order?: number, title?: string): Route => ({
  slug,
  url: slug === '' ? '/' : `/${slug}`,
  frontmatter: { slug, order, title: title ?? slug },
  headings: [],
});

vdescribe('buildNav', () => {
  vit('orders top-level routes by frontmatter.order', () => {
    const nav = buildNav([route('b', 2), route('a', 1)]);
    vexpect(nav.map((n) => n.label)).toEqual(['a', 'b']);
  });

  vit('groups nested routes under their first segment', () => {
    const nav = buildNav([route('guide/install', 1), route('guide/usage', 2)]);
    const group = nav.find((n) => n.label === 'Guide');
    vexpect(group?.items?.map((i) => i.link)).toEqual(['/guide/install', '/guide/usage']);
  });

  vit('uses index page label/order for chapter group metadata', () => {
    const nav = buildNav([
      route('api', 2, 'API Reference'),
      route('api/config', 1, 'Configuration'),
      route('api/theming', 2, 'Theming'),
    ]);
    const group = nav.find((n) => n.label === 'API Reference');
    vexpect(group).toBeDefined();
    vexpect(group?.link).toBe('/api');
    vexpect(group?.items?.map((i) => i.link)).toEqual(['/api/config', '/api/theming']);
  });

  vit('uses frontmatter label from index page for chapter group', () => {
    const indexRoute: Route = {
      slug: 'api',
      url: '/api',
      frontmatter: { slug: 'api', order: 2, title: 'API Overview', label: 'API' },
      headings: [],
    };
    const nav = buildNav([indexRoute, route('api/config', 1, 'Configuration')]);
    const group = nav.find((n) => n.label === 'API');
    vexpect(group).toBeDefined();
    vexpect(group?.link).toBe('/api');
  });
});

vdescribe('analyzeContent', () => {
  vit('counts prose words, weights code lines and images, and offsets headings', () => {
    // Constants under test (content.ts): CODE_LINE_WEIGHT = 7, IMAGE_WEIGHT = 80.
    const body = [
      '# Title', // heading @ offset 0, then +1 word ("Title") -> 1
      'one two three', // +3 -> 4
      '## Section A', // heading @ offset 4, then +2 words -> 6
      '```', // fence open (delimiter negligible)
      'code line one', // +7 (code weight) -> 13
      'code line two', // +7 -> 20
      '```', // fence close
      '![alt](img.png)', // +1 word, +80 image weight -> 101
      '## Section B', // heading @ offset 101, then +2 words -> 103
      'end', // +1 -> 104
    ].join('\n');

    const { headings, wordCount } = analyzeContent(body);

    // Hand-computed total word-equivalents.
    vexpect(wordCount).toBe(104);

    // Each heading's offset equals the running word-equivalents before it.
    vexpect(headings.map((h) => ({ text: h.text, offset: h.offset }))).toEqual([
      { text: 'Title', offset: 0 },
      { text: 'Section A', offset: 4 },
      { text: 'Section B', offset: 101 },
    ]);

    // Offsets are monotonically non-decreasing in document order.
    for (let i = 1; i < headings.length; i++) {
      vexpect(headings[i]!.offset!).toBeGreaterThanOrEqual(headings[i - 1]!.offset!);
    }
  });

  vit('weights fenced code lines above equivalent prose lines', () => {
    const prose = analyzeContent('alpha\nbeta\ngamma');
    const code = analyzeContent('```\nalpha\nbeta\ngamma\n```');
    // 3 prose words vs 3 code lines * 7 = 21 word-equivalents.
    vexpect(prose.wordCount).toBe(3);
    vexpect(code.wordCount).toBe(21);
    vexpect(code.wordCount).toBeGreaterThan(prose.wordCount);
  });

  vit('adds image weight on top of surrounding prose', () => {
    // Both lines have the same non-image token count (3); the image line adds the
    // image token itself (1 word) plus IMAGE_WEIGHT (80) => +81 word-equivalents.
    const without = analyzeContent('one two three');
    const withImg = analyzeContent('one ![alt](x.png) two three');
    vexpect(withImg.wordCount - without.wordCount).toBe(81);
    // The image weight dominates the difference.
    vexpect(withImg.wordCount - without.wordCount).toBeGreaterThanOrEqual(80);
  });
});

vdescribe('buildReadingOrder', () => {
  vit('flattens routes into prev/next order (chapter index leads its group)', () => {
    const order = buildReadingOrder(
      [
        route('intro', 1, 'Intro'),
        route('guide', 3, 'Guide'),
        route('guide/install', 1, 'Install'),
        route('guide/usage', 2, 'Usage'),
        route('appendix', 2, 'Appendix'),
      ],
      '/',
    );
    vexpect(order.map((e) => e.href)).toEqual(['/intro', '/appendix', '/guide', '/guide/install', '/guide/usage']);
    vexpect(order.map((e) => e.title)).toEqual(['Intro', 'Appendix', 'Guide', 'Install', 'Usage']);
  });

  vit('prefixes internal hrefs with the base path', () => {
    const order = buildReadingOrder([route('a', 1, 'A'), route('b', 2, 'B')], '/diffbook/');
    vexpect(order.map((e) => e.href)).toEqual(['/diffbook/a', '/diffbook/b']);
  });
});

vdescribe('parseSummary', () => {
  vit('parses a flat list of links', () => {
    const nav = parseSummary('# Summary\n- [Intro](index.md)\n- [Guide](guide.md)\n');
    vexpect(nav.map((n) => n.label)).toEqual(['Intro', 'Guide']);
    vexpect(nav[1]?.link).toBe('/guide');
  });

  vit('nests indented links under their parent', () => {
    const nav = parseSummary('- [Guide](guide.md)\n    - [Sub](guide/sub.md)\n');
    vexpect(nav[0]?.label).toBe('Guide');
    vexpect(nav[0]?.items?.[0]?.label).toBe('Sub');
    vexpect(nav[0]?.items?.[0]?.link).toBe('/guide/sub');
  });
});
