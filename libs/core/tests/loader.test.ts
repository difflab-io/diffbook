import { it, expect } from '@effect/vitest';
import { it as vit, expect as vexpect } from 'vitest';
import { FileSystem } from '@effect/platform';
import { Effect, Schema } from 'effect';
import { loadSiteData, slugFromPath } from '../src/content/loader.js';
import { DiffbookConfigSchema } from '../src/config/schema.js';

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
