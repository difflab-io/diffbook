import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { loadBookConfig } from '../src/index.js';

it('applies docs defaults and accepts explicit book-mode overrides', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-config-'));
  await mkdir(path.join(root, 'docs'));
  await expect(loadBookConfig(root)).resolves.toMatchObject({
    title: path.basename(root),
    docs: './docs',
    mode: 'docs',
    theme: 'helical-ui',
  });

  await mkdir(path.join(root, 'guide'));
  await writeFile(path.join(root, 'diffbook.yaml'), 'title: Field Guide\ndocs: guide\nmode: book\ntheme: graphite\n');
  await expect(loadBookConfig(root)).resolves.toMatchObject({
    title: 'Field Guide',
    docs: 'guide',
    mode: 'book',
    theme: 'graphite',
  });
});

it('inlines local logo, favicon, and home.cover assets and rejects traversal', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-assets-'));
  await mkdir(path.join(root, 'docs', 'assets'), { recursive: true });
  await writeFile(path.join(root, 'docs', 'assets', 'logo.svg'), '<svg></svg>');
  await writeFile(
    path.join(root, 'diffbook.yaml'),
    'title: Branded\nlogo: docs/assets/logo.svg\nfavicon: https://example.com/icon.svg\nhome:\n  cover: docs/assets/logo.svg\n',
  );

  const cfg = await loadBookConfig(root);
  expect(cfg.logo).toBe(`data:image/svg+xml;base64,${Buffer.from('<svg></svg>').toString('base64')}`);
  expect(cfg.favicon).toBe('https://example.com/icon.svg');
  expect(cfg.home?.cover).toBe(cfg.logo);

  await writeFile(path.join(root, 'diffbook.yaml'), 'title: Bad\nlogo: ../secret.svg\n');
  await expect(loadBookConfig(root)).rejects.toThrow('logo must stay within the book root');
});
