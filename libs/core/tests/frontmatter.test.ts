import { it, expect } from '@effect/vitest';
import { Effect } from 'effect';
import { parseFrontmatter, mergeFrontmatter } from '../src/frontmatter/merge.js';

it.effect('parses empty/undefined frontmatter to an empty object', () =>
  Effect.gen(function* () {
    const fm = yield* parseFrontmatter(undefined);
    expect(fm.title).toBeUndefined();
  }),
);

it.effect('parses valid frontmatter fields', () =>
  Effect.gen(function* () {
    const fm = yield* parseFrontmatter({
      title: 'Intro',
      author: 'Ada',
      order: 2,
      draft: true,
    });
    expect(fm.title).toBe('Intro');
    expect(fm.author).toBe('Ada');
    expect(fm.order).toBe(2);
    expect(fm.draft).toBe(true);
  }),
);

it('frontmatter overrides computed defaults', () => {
  const merged = mergeFrontmatter(
    { title: 'getting-started', date: '2026-01-01', slug: 'getting-started' },
    { title: 'Getting Started', author: 'Ada' },
  );
  expect(merged.title).toBe('Getting Started');
  expect(merged.author).toBe('Ada');
  expect(merged.date).toBe('2026-01-01'); // untouched (not in frontmatter)
  expect(merged.slug).toBe('getting-started');
});

it('undefined frontmatter fields do not clobber computed defaults', () => {
  const merged = mergeFrontmatter({ title: 'Computed' }, { title: undefined, author: 'Ada' });
  expect(merged.title).toBe('Computed');
  expect(merged.author).toBe('Ada');
});
