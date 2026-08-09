import { mkdtemp, readdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { diffbookHome, readRegistry, registryPath, writeRegistry } from '../src/index.js';

const originalHome = process.env.DIFFBOOK_HOME;

afterEach(() => {
  if (originalHome === undefined) delete process.env.DIFFBOOK_HOME;
  else process.env.DIFFBOOK_HOME = originalHome;
});

it('uses DIFFBOOK_HOME, starts empty, and atomically replaces the registry', async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), 'diffbook-registry-'));
  process.env.DIFFBOOK_HOME = home;

  expect(diffbookHome()).toBe(home);
  await expect(readRegistry()).resolves.toEqual({ version: 1, books: {} });

  await writeRegistry({
    version: 1,
    books: {
      handbook: {
        slug: 'handbook',
        title: 'Handbook',
        source: { type: 'local', root: '/tmp/handbook' },
        registeredAt: '2026-08-04T00:00:00.000Z',
        lastOpenedAt: '2026-08-04T00:00:00.000Z',
      },
    },
  });

  expect(await readRegistry()).toMatchObject({ books: { handbook: { source: { root: '/tmp/handbook' } } } });
  expect(await readdir(home)).toEqual([path.basename(registryPath())]);
});

it('rejects malformed persisted registries instead of silently replacing them', async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), 'diffbook-registry-'));
  process.env.DIFFBOOK_HOME = home;
  await writeFile(registryPath(), '{not json');

  await expect(readRegistry()).rejects.toThrow();
});
