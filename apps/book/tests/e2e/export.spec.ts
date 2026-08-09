import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createBook, freePort, runCli, startStatic, stopCli } from './helpers';

test('export uses the requested project without a registry and preserves its base path', async ({ page }) => {
  const fixture = await createBook('Published Docs');
  const staticRoot = await mkdtemp(path.join(os.tmpdir(), 'diffbook-e2e-static-'));
  const output = path.join(staticRoot, 'published');
  const port = await freePort();
  await runCli(['export', '--project', fixture.root, '--out', output, '--base', '/published/'], fixture);
  const server = await startStatic(staticRoot, port);
  try {
    await page.goto(`http://127.0.0.1:${port}/published/`);
    await expect(page.getByRole('heading', { name: 'Published Docs' })).toBeVisible();
    await page.goto(`http://127.0.0.1:${port}/published/guide`);
    await expect(page.getByRole('heading', { name: 'Guide' })).toBeVisible();

    // The static /search page ranks the exported search-index.json client-side
    // (no server functions on a static host).
    await page.goto(`http://127.0.0.1:${port}/published/search`);
    const searchbox = page.getByRole('searchbox', { name: 'Search this book' });
    await expect(searchbox).toBeVisible();
    await searchbox.fill('Island content');
    await searchbox.press('Enter');
    await expect(page.getByRole('link', { name: 'Guide' })).toHaveAttribute('href', '/published/guide');
  } finally {
    await stopCli(server);
  }
});
