import { it, expect } from '@effect/vitest';
import { Effect, Exit } from 'effect';
import { parseConfig } from '../src/config/load.js';
import { ConfigError } from '../src/errors.js';

it.effect('decodes minimal config with defaults', () =>
  Effect.gen(function* () {
    const config = yield* parseConfig({ title: 'My Docs' });
    expect(config.title).toBe('My Docs');
    expect(config.docs).toBe('docs');
    expect(config.theme).toBe('default');
    expect(config.componentProvider).toBe('diffbook-svelte');
    expect(config.sidebar).toBe('auto');
    expect(config.home.toc).toBe(true);
  }),
);

it.effect('decodes explicit sidebar array', () =>
  Effect.gen(function* () {
    const config = yield* parseConfig({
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
    const exit = yield* Effect.exit(parseConfig({ docs: 'content' }));
    expect(Exit.isFailure(exit)).toBe(true);
  }),
);

it.effect('ConfigError carries a TreeFormatter message on invalid type', () =>
  Effect.gen(function* () {
    const result = yield* parseConfig({ title: 123 }).pipe(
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
