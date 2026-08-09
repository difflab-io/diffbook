import { expect, it } from 'vitest';
import { normalizeBase, runExport } from '../src/exporter.js';

it('normalizes static export base paths and refuses unscoped exports', async () => {
  expect(normalizeBase('docs')).toBe('/docs/');
  expect(normalizeBase('/docs/')).toBe('/docs/');
  await expect(runExport({ out: 'dist', base: '/' })).rejects.toThrow('requires --project');
});
