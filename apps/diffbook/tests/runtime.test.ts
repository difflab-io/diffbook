import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { readRegistry } from 'diffbook-core';
import { addBook, exportBook, registerLocal } from '../src/runtime.js';

const originalHome = process.env.DIFFBOOK_HOME;

afterEach(() => {
  vi.restoreAllMocks();
  if (originalHome === undefined) delete process.env.DIFFBOOK_HOME;
  else process.env.DIFFBOOK_HOME = originalHome;
});

async function book(title: string): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-cli-book-'));
  await mkdir(path.join(root, 'docs'));
  await writeFile(path.join(root, 'diffbook.yaml'), `title: ${title}\ndocs: docs\n`);
  return root;
}

it('refreshes an existing local descriptor and suffixes a duplicate title slug', async () => {
  process.env.DIFFBOOK_HOME = await mkdtemp(path.join(os.tmpdir(), 'diffbook-cli-home-'));
  const first = await book('Team Handbook');
  const second = await book('Team Handbook');

  const registered = await registerLocal(first);
  const refreshed = await registerLocal(first);
  const duplicate = await registerLocal(second);

  expect(refreshed.slug).toBe(registered.slug);
  expect(duplicate.slug).toBe('team-handbook-2');
  expect(Object.keys((await readRegistry()).books)).toEqual(['team-handbook', 'team-handbook-2']);
});

it('stores a Git descriptor without attempting a checkout', async () => {
  process.env.DIFFBOOK_HOME = await mkdtemp(path.join(os.tmpdir(), 'diffbook-cli-home-'));
  vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

  await addBook('https://example.test/guide.git', { git: true, ref: 'main' });

  expect((await readRegistry()).books.guide?.source).toEqual({
    type: 'git',
    url: 'https://example.test/guide.git',
    ref: 'main',
  });
});

it('requires an explicit project for static exports', async () => {
  await expect(exportBook({ out: 'dist', base: '/' })).rejects.toThrow('requires --project');
});
