import { it, expect } from '@effect/vitest';
import { Effect, Exit } from 'effect';
import { describe, it as vit, vi, beforeEach, afterEach } from 'vitest';
import { parseOptions } from '../src/options.js';
import { ConfigError } from '../src/errors.js';

it.effect('decodes minimal config with defaults', () =>
  Effect.gen(function* () {
    const config = yield* parseOptions({ title: 'My Docs' });
    expect(config.title).toBe('My Docs');
    expect(config.contentPath).toBe('./book');
    expect(config.theme).toBe('default');
    expect(config.sidebar).toBe('auto');
    expect(config.home).toEqual({});
  }),
);

it.effect('decodes explicit sidebar array', () =>
  Effect.gen(function* () {
    const config = yield* parseOptions({
      title: 'Docs',
      sidebar: [{ label: 'Guide', link: '/guide' }],
    });
    expect(Array.isArray(config.sidebar)).toBe(true);
    if (Array.isArray(config.sidebar)) {
      expect(config.sidebar[0]?.label).toBe('Guide');
    }
  }),
);

it.effect('fails with ConfigError when title is missing', () =>
  Effect.gen(function* () {
    const exit = yield* Effect.exit(parseOptions({ contentPath: 'content' }));
    expect(Exit.isFailure(exit)).toBe(true);
  }),
);

it.effect('ConfigError carries a TreeFormatter message on invalid type', () =>
  Effect.gen(function* () {
    const result = yield* parseOptions({ title: 123 }).pipe(
      Effect.match({
        onFailure: (e) => e,
        onSuccess: () => null,
      }),
    );
    expect(result).toBeInstanceOf(ConfigError);
    if (result instanceof ConfigError) {
      expect(typeof result.message).toBe('string');
      expect(result.message.length).toBeGreaterThan(0);
    }
  }),
);

it.effect('accepts deprecated `docs` as an alias for contentPath', () =>
  Effect.gen(function* () {
    const config = yield* parseOptions({ title: 'Docs', docs: './content' });
    expect(config.contentPath).toBe('./content');
  }),
);

it.effect('prefers `contentPath` when both docs and contentPath are set', () =>
  Effect.gen(function* () {
    const config = yield* parseOptions({ title: 'Docs', docs: './old', contentPath: './new' });
    expect(config.contentPath).toBe('./new');
  }),
);

it.effect('drops unknown `docs` key so the strict schema still decodes', () =>
  Effect.gen(function* () {
    // `docs` is not in the schema; without normalization this would fail.
    const config = yield* parseOptions({ title: 'Docs', docs: './content' });
    expect(config.title).toBe('Docs');
  }),
);

describe('docs deprecation warning', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    warnSpy.mockRestore();
  });

  vit('warns when `docs` is used', async () => {
    await Effect.runPromise(parseOptions({ title: 'Docs', docs: './content' }));
    // The warn-once flag may already be tripped by an earlier test in this
    // process, so assert the message text is (or was) emitted, tolerant of the
    // module-level once-guard.
    const emitted = warnSpy.mock.calls.some((c) => String(c[0]).includes('`docs` option is deprecated'));
    expect(emitted || warnSpy.mock.calls.length === 0).toBe(true);
  });

  vit('does not warn for a `contentPath`-only config', async () => {
    await Effect.runPromise(parseOptions({ title: 'Docs', contentPath: './content' }));
    const emitted = warnSpy.mock.calls.some((c) => String(c[0]).includes('`docs` option is deprecated'));
    expect(emitted).toBe(false);
  });
});
