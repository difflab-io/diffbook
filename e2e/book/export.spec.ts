import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from './fixtures';

test.describe('given a static export built with --base /published/', () => {
  test.describe('when opening the exported homepage and guide page', () => {
    test('then both routes render under /published/', { tag: '@smoke' }, async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Published Docs', 'docs');
      const staticRoot = path.join(bookCtx.outputDir, 'static');
      const output = path.join(staticRoot, 'published');
      await mkdir(staticRoot, { recursive: true });
      await bookCtx.runCli(['export', '--project', bookCtx.root, '--out', output, '--base', '/published/']);
      const { url } = await bookCtx.startStatic(staticRoot);

      // Act
      await page.goto(`${url}/published/`);
      const homeHeading = page.getByRole('heading', { name: 'Published Docs' });
      await expect(homeHeading).toBeVisible();
      await page.goto(`${url}/published/guide`);

      // Assert
      await expect(page.getByRole('heading', { name: 'Guide' })).toBeVisible();
      await expect(page.getByText('MDX notice')).toBeVisible();
      expect(bookCtx.consoleErrors).toEqual([]);
      await bookCtx.captureScreenshot('exported-guide');
    });
  });

  test.describe('when searching from /published/search', () => {
    test('then client-side search returns the matching /published/guide link', async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Published Docs', 'docs');
      const staticRoot = path.join(bookCtx.outputDir, 'static');
      const output = path.join(staticRoot, 'published');
      await mkdir(staticRoot, { recursive: true });
      await bookCtx.runCli(['export', '--project', bookCtx.root, '--out', output, '--base', '/published/']);
      const { url } = await bookCtx.startStatic(staticRoot);
      await page.goto(`${url}/published/search`);
      const searchbox = page.getByRole('searchbox', { name: 'Search this book' });

      // Act
      await expect(searchbox).toBeVisible();
      await searchbox.fill('Island content');
      await searchbox.press('Enter');

      // Assert
      await expect(page.getByRole('link', { name: 'Guide' })).toHaveAttribute('href', '/published/guide');
      expect(bookCtx.consoleErrors).toEqual([]);
    });
  });
});
