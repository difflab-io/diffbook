import { expect, test } from '@playwright/test';
import { createBook, freePort, startCli, stopCli } from './helpers';

test('preview serves a root-scoped static book homepage', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  const fixture = await createBook('Field Manual', 'book');
  const port = await freePort();
  const preview = await startCli(['preview'], fixture, port);
  try {
    await page.goto(`http://127.0.0.1:${port}/`);
    await expect(page.getByRole('heading', { name: 'Field Manual' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Guide' })).toHaveAttribute('href', '/guide');
    expect(consoleErrors).toEqual([]);
  } finally {
    await stopCli(preview);
  }
});

test('preview hydrates the docs homepage without console errors', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  const fixture = await createBook('Docs Preview');
  const port = await freePort();
  const preview = await startCli(['preview'], fixture, port);
  try {
    await page.goto(`http://127.0.0.1:${port}/`);
    await expect(page.getByRole('heading', { name: 'Docs Preview' })).toBeVisible();
    await expect(page.getByText('Welcome to Docs Preview.')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  } finally {
    await stopCli(preview);
  }
});
