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
