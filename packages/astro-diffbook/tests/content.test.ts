import { it, expect } from '@effect/vitest';
import { it as vit, expect as vexpect, describe as vdescribe } from 'vitest';
import { FileSystem } from '@effect/platform';
import { Effect, Schema } from 'effect';
import { loadSiteData, slugFromPath, buildNav, parseSummary } from '../src/content.js';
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
    const nav = buildNav([
      indexRoute,
      route('api/config', 1, 'Configuration'),
    ]);
    const group = nav.find((n) => n.label === 'API');
    vexpect(group).toBeDefined();
    vexpect(group?.link).toBe('/api');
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
