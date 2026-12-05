import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { expect, repoRoot, test } from './fixtures';

test.use({ viewport: { width: 1440, height: 720 } });

test.describe('given a running dev server for a fixture book', () => {
  test.describe('when loading the docs homepage', () => {
    test(
      'then the navbar, sidebar, and main lane render without console errors',
      { tag: '@smoke' },
      async ({ page, bookCtx }) => {
        // Arrange
        await bookCtx.createBook('primary', 'Active Docs', 'docs');
        const { url } = await bookCtx.startCli(['dev']);

        // Act
        await page.goto(`${url}/`);

        // Assert
        await expect(page.getByRole('heading', { name: 'Active Docs' })).toBeVisible();
        await expect(page.getByText('Welcome to Active Docs.')).toBeVisible();
        await expect(page.locator('[data-sidebar-ready="true"]')).toBeVisible();
        const sidebar = page.getByTestId('book-sidebar');
        const navbar = page.locator('.db-docs-navbar');
        const main = page.locator('.db-docs-main');
        await expect(sidebar.getByRole('link', { name: 'Guide' })).toBeVisible();
        await expect(navbar.getByRole('button', { name: 'Open settings' })).toBeVisible();
        await expect(navbar.getByRole('link', { name: 'GitHub' })).toBeVisible();
        await expect(sidebar.getByRole('button', { name: 'Open settings' })).toHaveCount(0);
        await expect(navbar).toHaveCSS('width', '1440px');
        await expect(main).toHaveCSS('width', '768px');
        expect(bookCtx.consoleErrors).toEqual([]);
        await bookCtx.captureScreenshot('docs-shell-1440');
      },
    );
  });

  test.describe('when toggling the sidebar', () => {
    test('then desktop (1440px) collapses the sidebar overlay without narrowing the navbar', async ({
      page,
      bookCtx,
    }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Active Docs', 'docs');
      const { url } = await bookCtx.startCli(['dev']);
      await page.goto(`${url}/`);
      await expect(page.locator('[data-sidebar-ready="true"]')).toBeVisible();
      const sidebar = page.getByTestId('book-sidebar');
      const navbar = page.locator('.db-docs-navbar');

      // Act
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();

      // Assert
      await expect(page.locator('html')).toHaveClass(/db-sidebar-collapsed/);
      await expect(navbar).toHaveCSS('width', '1440px');
      await expect(sidebar).toHaveJSProperty('offsetLeft', 0);
      await expect(sidebar).toHaveCSS('pointer-events', 'none');

      // Act (re-expand)
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();

      // Assert
      await expect(page.locator('html')).not.toHaveClass(/db-sidebar-collapsed/);
      await expect(sidebar).toHaveCSS('pointer-events', 'auto');
      expect(bookCtx.consoleErrors).toEqual([]);
    });

    test('then tablet (1200px) releases the body squeeze on collapse', async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Active Docs', 'docs');
      const { url } = await bookCtx.startCli(['dev']);
      await page.setViewportSize({ width: 1200, height: 720 });
      await page.goto(`${url}/`);
      await expect(page.locator('[data-sidebar-ready="true"]')).toBeVisible();
      const navbar = page.locator('.db-docs-navbar');
      await expect(navbar).toHaveCSS('width', '944px');
      await bookCtx.captureScreenshot('docs-shell-1200');

      // Act
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();

      // Assert
      await expect(navbar).toHaveCSS('width', '1200px');
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();
      await expect(navbar).toHaveCSS('width', '944px');
      expect(bookCtx.consoleErrors).toEqual([]);
    });
  });

  test.describe('when changing color mode and theme in SettingsDialog', () => {
    test('then html classes and localStorage update', async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Active Docs', 'docs');
      const { url } = await bookCtx.startCli(['dev']);
      await page.goto(`${url}/`);
      await expect(page.locator('[data-sidebar-ready="true"]')).toBeVisible();
      await page.getByRole('button', { name: 'Open settings' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await bookCtx.captureScreenshot('settings-dialog-light');

      // Act
      await page.getByRole('button', { name: 'Dark', exact: true }).click();
      await page.getByRole('button', { name: 'Catppuccin', exact: true }).click();

      // Assert
      await expect(page.locator('html')).toHaveClass(/dark/);
      await expect(page.locator('html')).toHaveClass(/theme-catppuccin/);
      const stored = await page.evaluate(() => ({
        mode: localStorage.getItem('diffbook:color-mode'),
        theme: localStorage.getItem('diffbook:theme'),
      }));
      expect(stored).toEqual({ mode: 'dark', theme: 'catppuccin' });
      expect(bookCtx.consoleErrors).toEqual([]);
      await bookCtx.captureScreenshot('settings-dialog-dark');
    });
  });

  test.describe('when searching from the navbar', () => {
    test('then matching pages appear in results', async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Active Docs', 'docs');
      const { url, port } = await bookCtx.startCli(['dev']);
      await page.goto(`${url}/`);
      const navbar = page.locator('.db-docs-navbar');
      const main = page.locator('.db-docs-main');

      // Act
      await navbar.getByRole('link', { name: 'Search' }).click();
      await expect(page).toHaveURL(new RegExp(`${port}/search[?]q=$`));
      const searchbox = page.getByRole('searchbox', { name: 'Search this book' });
      await expect(searchbox).toBeVisible();
      await expect(page.getByText('Type a query and press Enter to search this book.')).toBeVisible();
      await searchbox.fill('Island content');
      await searchbox.press('Enter');

      // Assert
      await expect(main.getByRole('link', { name: 'Guide' })).toBeVisible({ timeout: 30_000 });
      expect(bookCtx.consoleErrors).toEqual([]);
    });
  });

  test.describe('when viewing /guide and editing files on disk', () => {
    test('then edits in another project do not alter the active page and active edits reload it', async ({
      page,
      bookCtx,
    }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Active Docs', 'docs');
      const otherRoot = await bookCtx.createBook('other', 'Other Docs', 'docs');
      const { url } = await bookCtx.startCli(['dev']);
      await page.goto(`${url}/guide`);
      await expect(page.getByText('Island content')).toBeVisible();
      await expect(page.locator('[data-mermaid-src] svg')).toHaveCount(2, { timeout: 30_000 });

      // Act (edit unrelated project)
      await writeFile(path.join(otherRoot, 'docs', 'guide', 'index.mdx'), '# Guide\n\nOther project change\n');
      await page.waitForTimeout(500);

      // Assert (active page unchanged)
      await expect(page.getByText('Other project change')).not.toBeVisible();

      // Act (edit active project)
      await writeFile(path.join(bookCtx.root, 'docs', 'guide', 'index.mdx'), '# Guide\n\nActive project change\n');

      // Assert (active page reloads)
      await expect(page.getByText('Active project change')).toBeVisible({ timeout: 10_000 });
      expect(bookCtx.consoleErrors).toEqual([]);
    });
  });
});

test.describe('given a running dev server for the diffbook repository docs', () => {
  test.describe('when opening /why-diffbook/features', () => {
    test('then the fenced Mermaid diagram renders an SVG', async ({ page, bookCtx }) => {
      // Arrange
      const { url } = await bookCtx.startCli(['dev'], repoRoot);

      // Act
      await page.goto(`${url}/why-diffbook/features`);

      // Assert
      await expect(page.locator('[data-mermaid-src] svg')).toHaveCount(1, { timeout: 30_000 });
      expect(bookCtx.consoleErrors).toEqual([]);
    });
  });

  test.describe('when opening /why-diffbook/components', () => {
    test('then TableOfContents, Notice variants, and interactive islands render cleanly', async ({ page, bookCtx }) => {
      // Arrange
      const { url } = await bookCtx.startCli(['dev'], repoRoot);

      // Act
      await page.goto(`${url}/why-diffbook/components`);

      // Assert (Mermaid + TOC)
      await expect(page.locator('[data-mermaid-src] svg')).toHaveCount(1, { timeout: 30_000 });
      const toc = page.getByRole('navigation', { name: 'Table of contents' });
      await expect(toc).toBeVisible();
      await expect(toc.getByRole('link', { name: 'Callouts', exact: true })).toBeVisible();

      // Assert (Notice semantic variants render distinct tinted borders via Helical theme tokens)
      for (const label of ['Information', 'Warning', 'Done', 'Error']) {
        await expect(page.getByText(label, { exact: true })).toBeVisible();
      }
      const noticeBorder = (label: string) =>
        page
          .locator('[role="status"], [role="alert"]')
          .filter({ has: page.getByText(label, { exact: true }) })
          .first()
          .evaluate((el) => getComputedStyle(el).borderColor);
      const infoBorder = await noticeBorder('Information');
      for (const label of ['Warning', 'Done', 'Error']) {
        expect(await noticeBorder(label)).not.toBe(infoBorder);
      }

      // Assert (Interactive islands: YouTube timestamps + Manim canvas)
      await expect(page.getByText('Timestamps')).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(() =>
            Object.keys(
              (window as unknown as { __DIFFBOOK_MANIM_SCENES__?: Record<string, unknown> })
                .__DIFFBOOK_MANIM_SCENES__ ?? {},
            ),
          ),
        )
        .toContain('square-to-circle');
      await expect(page.locator('[data-diffbook-island="Manim"] canvas')).toHaveCount(1, { timeout: 30_000 });
      expect(bookCtx.consoleErrors).toEqual([]);
      await bookCtx.captureScreenshot('components-demo', true);
    });
  });
});
