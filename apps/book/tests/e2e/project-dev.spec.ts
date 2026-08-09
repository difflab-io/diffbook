import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { createBook, freePort, startCli, stopCli } from './helpers';

test.use({ viewport: { width: 1440, height: 720 } });

const projectRoot = fileURLToPath(new URL('../../../../', import.meta.url));

test('dev is root-scoped and reloads only its active project', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  const active = await createBook('Active Docs');
  const other = await createBook('Other Docs');
  const port = await freePort();
  const dev = await startCli(['dev'], active, port);
  try {
    await page.goto(`http://127.0.0.1:${port}/`);
    await expect(page.getByRole('heading', { name: 'Active Docs' })).toBeVisible();
    await expect(page.getByText('Welcome to Active Docs.')).toBeVisible();
    await expect(page.locator('[data-sidebar-ready="true"]')).toBeVisible();
    expect(consoleErrors).toEqual([]);
    const sidebar = page.getByTestId('book-sidebar');
    const navbar = page.locator('.db-docs-navbar');
    const main = page.locator('.db-docs-main');
    await expect(sidebar.getByRole('link', { name: 'Guide' })).toBeVisible();
    await expect(navbar.getByRole('button', { name: 'Open settings' })).toBeVisible();
    await expect(navbar.getByRole('link', { name: 'GitHub' })).toBeVisible();
    await expect(sidebar.getByRole('button', { name: 'Open settings' })).toHaveCount(0);
    await expect(navbar).toHaveCSS('width', '1440px');
    await expect(main).toHaveCSS('width', '768px');
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await expect(page.locator('html')).toHaveClass(/db-sidebar-collapsed/);
    await expect(navbar).toHaveCSS('width', '1440px');
    await expect(sidebar).toHaveJSProperty('offsetLeft', 0);
    await expect(sidebar).toHaveCSS('pointer-events', 'none');
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await expect(page.locator('html')).not.toHaveClass(/db-sidebar-collapsed/);
    await expect(sidebar).toHaveCSS('pointer-events', 'auto');

    // Tablet regime (lg–84rem): the open sidebar squeezes the body; collapsing
    // it releases the push so the page spans the full viewport.
    await page.setViewportSize({ width: 1200, height: 720 });
    await expect(navbar).toHaveCSS('width', '944px');
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await expect(navbar).toHaveCSS('width', '1200px');
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await expect(navbar).toHaveCSS('width', '944px');
    await navbar.getByRole('link', { name: 'Search' }).click();
    await expect(page).toHaveURL(new RegExp(`${port}/search[?]q=$`));
    const searchbox = page.getByRole('searchbox', { name: 'Search this book' });
    await expect(searchbox).toBeVisible();
    await expect(page.getByText('Type a query and press Enter to search this book.')).toBeVisible();
    await searchbox.fill('Island content');
    await searchbox.press('Enter');
    await expect(main.getByRole('link', { name: 'Guide' })).toBeVisible({ timeout: 30_000 });
    await page.goto(`http://127.0.0.1:${port}/guide`);
    await expect(page.getByText('Island content')).toBeVisible();
    await expect(page.locator('[data-mermaid-src] svg')).toHaveCount(2);

    await writeFile(path.join(other.root, 'docs', 'guide', 'index.mdx'), '# Guide\n\nOther project change\n');
    await page.waitForTimeout(500);
    await expect(page.getByText('Other project change')).not.toBeVisible();

    await writeFile(path.join(active.root, 'docs', 'guide', 'index.mdx'), '# Guide\n\nActive project change\n');
    await expect(page.getByText('Active project change')).toBeVisible({ timeout: 10_000 });
    expect(consoleErrors).toEqual([]);
  } finally {
    await stopCli(dev);
  }
});

test('project docs render Mermaid and component demos', async ({ page }) => {
  const fixture = await createBook('Fixture');
  fixture.root = projectRoot;
  const port = await freePort();
  const dev = await startCli(['dev'], fixture, port);
  try {
    await page.goto(`http://127.0.0.1:${port}/features`);
    await expect(page.locator('[data-mermaid-src] svg')).toHaveCount(1);

    await page.goto(`http://127.0.0.1:${port}/api/components`);
    await expect(page.locator('[data-mermaid-src] svg')).toHaveCount(2);
    // MDX pages get a sticky "On this page" rail in the right gutter (≥84rem).
    const toc = page.getByRole('navigation', { name: 'Table of contents' });
    await expect(toc).toBeVisible();
    await expect(toc.getByRole('link', { name: 'Notice', exact: true })).toBeVisible();
    await expect(page.getByText('Information', { exact: true })).toBeVisible();
    await expect(page.getByText('Success', { exact: true })).toBeVisible();
    await expect(page.getByText('Warning', { exact: true })).toBeVisible();
    await expect(page.getByText('Error', { exact: true })).toBeVisible();
    await expect(page.getByText('Neutral', { exact: true })).toBeVisible();
    // Every status variant must render its own tinted border (i.e. the theme's
    // info/success/warning/destructive tokens resolve, not the default border).
    const alertStyle = (label: string) =>
      page
        .locator('[data-slot="alert"]', { has: page.getByText(label, { exact: true }) })
        .first()
        .evaluate((el) => getComputedStyle(el).borderColor);
    const neutralBorder = await alertStyle('Neutral');
    for (const label of ['Information', 'Success', 'Warning', 'Error']) {
      expect(await alertStyle(label)).not.toBe(neutralBorder);
    }
    await expect(page.getByText('Timestamps')).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => Object.keys(window.__DIFFBOOK_MANIM_SCENES__ ?? {})))
      .toContain('square-to-circle');
    await expect(page.locator('[data-diffbook-island="Manim"] canvas')).toHaveCount(1, { timeout: 30_000 });
  } finally {
    await stopCli(dev);
  }
});
