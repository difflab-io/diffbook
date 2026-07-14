import { it, expect } from '@effect/vitest';
import { it as vit, expect as vexpect } from 'vitest';
import { Effect } from 'effect';
import { parseFrontmatter, mergeFrontmatter } from '../src/content.js';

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

vit('frontmatter overrides computed defaults', () => {
  const merged = mergeFrontmatter(
    { title: 'getting-started', date: '2026-01-01', slug: 'getting-started' },
    { title: 'Getting Started', author: 'Ada' },
  );
  vexpect(merged.title).toBe('Getting Started');
  vexpect(merged.author).toBe('Ada');
  vexpect(merged.date).toBe('2026-01-01'); // untouched (not in frontmatter)
  vexpect(merged.slug).toBe('getting-started');
});

vit('undefined frontmatter fields do not clobber computed defaults', () => {
  const merged = mergeFrontmatter({ title: 'Computed' }, { title: undefined, author: 'Ada' });
  vexpect(merged.title).toBe('Computed');
  vexpect(merged.author).toBe('Ada');
});
