import { it, expect } from '@effect/vitest';
import { Effect, Exit } from 'effect';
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
