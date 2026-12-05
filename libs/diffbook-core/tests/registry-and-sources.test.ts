import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  GitBookUnavailableError,
  LocalBookSource,
  loadBookConfig,
  readRegistry,
  registryPath,
  resolveBookSource,
  uniqueSlug,
  upsertBook,
} from '../src/index.js';

const originalHome = process.env.DIFFBOOK_HOME;

afterEach(() => {
  if (originalHome === undefined) delete process.env.DIFFBOOK_HOME;
  else process.env.DIFFBOOK_HOME = originalHome;
});

async function fixture(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-core-'));
  await mkdir(path.join(root, 'docs', 'guide'), { recursive: true });
  await writeFile(path.join(root, 'diffbook.yaml'), 'title: Example Book\ndocs: docs\n');
  await writeFile(path.join(root, 'docs', 'index.md'), '# Welcome\n');
  await writeFile(path.join(root, 'docs', 'guide', 'setup.mdx'), '---\ntitle: Set up\norder: 1\n---\n# Set up\n');
  return root;
}

describe('registry', () => {
  it('persists descriptors atomically in DIFFBOOK_HOME', async () => {
    process.env.DIFFBOOK_HOME = await mkdtemp(path.join(os.tmpdir(), 'diffbook-home-'));
    const now = new Date().toISOString();
    await upsertBook({
      slug: 'example',
      title: 'Example',
      source: { type: 'local', root: '/books/example' },
      registeredAt: now,
      lastOpenedAt: now,
    });

    expect((await readRegistry()).books.example?.source).toEqual({ type: 'local', root: '/books/example' });
    expect(JSON.parse(await readFile(registryPath(), 'utf8'))).toMatchObject({ version: 1 });
    expect(uniqueSlug('example', (await readRegistry()).books)).toBe('example-2');
  });
});

describe('local book sources', () => {
  it('loads default configuration, pages, and normalized tree entries', async () => {
    const root = await fixture();
    const config = await loadBookConfig(root);
    const source = new LocalBookSource(root);

    expect(config).toMatchObject({ title: 'Example Book', docs: 'docs', mode: 'docs', theme: 'helical-ui' });
    expect(await source.tree()).toEqual([
      { title: 'Guide', slug: 'guide', children: [{ title: 'Set up', slug: 'guide/setup' }] },
    ]);
    expect(await source.page('guide/setup')).toMatchObject({ title: 'Set up', isMdx: true });
    expect(await source.page('../outside')).toBeNull();
  });

  it('rejects docs that escape the selected local root', async () => {
    const root = await fixture();
    await writeFile(path.join(root, 'diffbook.yaml'), 'docs: ../outside\n');
    await expect(loadBookConfig(root)).rejects.toThrow('docs must stay within the book root');
  });

  it('rejects unresolved Git descriptors at the source boundary', () => {
    expect(() => resolveBookSource({ type: 'git', url: 'https://example.com/book.git' })).toThrow(
      GitBookUnavailableError,
    );
  });
});
