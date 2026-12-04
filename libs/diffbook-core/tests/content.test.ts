import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { buildBookTree, readBookPage } from '../src/index.js';

it('loads the root index page for an empty route slug', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-content-'));
  const docs = path.join(root, 'docs');
  await mkdir(docs);
  await writeFile(path.join(docs, 'index.md'), '# Home\n');

  await expect(readBookPage(root, 'docs', '')).resolves.toMatchObject({ slug: '', title: 'Home' });
});

it('loads Markdown and MDX pages with index and README normalization', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-content-'));
  const docs = path.join(root, 'docs');
  await mkdir(path.join(docs, 'guide'), { recursive: true });
  await writeFile(path.join(docs, 'guide', 'README.mdx'), '# Guide\n');
  await writeFile(path.join(docs, 'guide', 'setup.mdx'), '---\ntitle: Install\n---\n# Install\n');

  await expect(readBookPage(root, 'docs', 'guide')).resolves.toMatchObject({
    slug: 'guide',
    title: 'Guide',
    isMdx: true,
  });
  await expect(readBookPage(root, 'docs', 'guide/setup')).resolves.toMatchObject({ title: 'Install', isMdx: true });
  await expect(buildBookTree(root, 'docs')).resolves.toEqual([
    { title: 'Guide', slug: 'guide', children: [{ title: 'Install', slug: 'guide/setup' }] },
  ]);
});

it('uses a same-named page as the directory landing page', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-content-'));
  const docs = path.join(root, 'docs');
  await mkdir(path.join(docs, 'architecture'), { recursive: true });
  await writeFile(path.join(docs, 'architecture.md'), '# Architecture\n');
  await writeFile(path.join(docs, 'architecture', 'registry.md'), '# Registry\n');

  await expect(buildBookTree(root, 'docs')).resolves.toEqual([
    { title: 'Architecture', slug: 'architecture', children: [{ title: 'Registry', slug: 'architecture/registry' }] },
  ]);
});

it('omits hidden and empty directories from the navigation tree', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-content-'));
  const docs = path.join(root, 'docs');
  await mkdir(path.join(docs, '.assets'), { recursive: true });
  await mkdir(path.join(docs, 'legacy-book', 'api'), { recursive: true });
  await mkdir(path.join(docs, 'guide'));
  await writeFile(
    path.join(docs, 'guide', 'index.md'),
    `# Guide
`,
  );

  await expect(buildBookTree(root, 'docs')).resolves.toEqual([{ title: 'Guide', slug: 'guide' }]);
});
