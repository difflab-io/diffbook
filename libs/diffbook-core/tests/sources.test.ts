import { expect, it } from 'vitest';
import { GitBookUnavailableError, resolveBookSource } from '../src/index.js';

it('keeps Git descriptors metadata-only and identifies the unavailable source', () => {
  const descriptor = { type: 'git' as const, url: 'https://example.test/handbook.git', ref: 'main' };

  expect(() => resolveBookSource(descriptor)).toThrow(GitBookUnavailableError);
  expect(() => resolveBookSource(descriptor)).toThrow('https://example.test/handbook.git');
  expect(() => resolveBookSource(descriptor)).toThrow('importer is implemented');
});
