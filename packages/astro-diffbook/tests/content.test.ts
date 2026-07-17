import { it, expect } from '@effect/vitest';
import { it as vit, expect as vexpect, describe as vdescribe } from 'vitest';
import { FileSystem } from '@effect/platform';
import { Effect, Schema } from 'effect';
import { loadSiteData, slugFromPath, buildNav, parseSummary, analyzeContent } from '../src/content.js';
import { buildBookChapters } from '../src/book-toc.js';
import { DiffbookConfigSchema } from '../src/options.js';
import type { Route } from '../src/types/index.js';

vit('slugFromPath strips extension and index', () => {
  vexpect(slugFromPath('guide/install.md')).toBe('guide/install');
  vexpect(slugFromPath('guide/index.md')).toBe('guide');
  vexpect(slugFromPath('index.md')).toBe('');
});

const config = Schema.decodeUnknownSync(DiffbookConfigSchema)({
  title: 'Test Docs',
  docs: 'docs',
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
    expect(site.home.toc).toBe(true);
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

vdescribe('buildBookChapters page numbers', () => {
  const pageRoute = (
    slug: string,
    order: number,
    wordCount: number,
    headings: { text: string; slug: string; offset: number }[] = [],
  ): Route => ({
    slug,
    url: slug === '' ? '/' : `/${slug}`,
    frontmatter: { slug, order, title: slug || 'Home' },
    headings: headings.map((h) => ({ depth: 2, text: h.text, slug: h.slug, offset: h.offset })),
    wordCount,
  });

  vit('assigns monotonically non-decreasing page numbers in display order', () => {
    // WORDS_PER_PAGE = 300. Three single-page chapters, each ~1.5 pages of content.
    const chapters = buildBookChapters(
      [pageRoute('intro', 1, 450), pageRoute('middle', 2, 450), pageRoute('last', 3, 450)],
      '/',
    );

    const pages = chapters.flatMap((c) => c.pages);
    vexpect(pages.map((p) => p.title)).toEqual(['intro', 'middle', 'last']);

    const pageNumbers = pages.map((p) => p.page!);
    // First page always starts at 1.
    vexpect(pageNumbers[0]).toBe(1);
    // Page numbers accumulate like a real book (non-decreasing across display order).
    for (let i = 1; i < pageNumbers.length; i++) {
      vexpect(pageNumbers[i]!).toBeGreaterThanOrEqual(pageNumbers[i - 1]!);
    }
    // 450 word-equivalents per page => second chapter begins past page 1.
    vexpect(pageNumbers[1]!).toBeGreaterThan(pageNumbers[0]!);
    vexpect(pageNumbers[2]!).toBeGreaterThan(pageNumbers[1]!);
  });

  vit('assigns heading page numbers using per-heading offsets', () => {
    // A single chapter with a heading 600 word-equivalents in (2 pages past start).
    const chapters = buildBookChapters(
      [pageRoute('long', 1, 900, [{ text: 'Deep Section', slug: 'deep-section', offset: 600 }])],
      '/',
    );

    const page = chapters[0]!.pages[0]!;
    vexpect(page.page).toBe(1);
    const heading = page.headings[0]!;
    // offset 600 / WORDS_PER_PAGE 300 => 2 pages past the page-1 start.
    vexpect(heading.page).toBe(3);
    vexpect(heading.page!).toBeGreaterThanOrEqual(page.page!);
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
