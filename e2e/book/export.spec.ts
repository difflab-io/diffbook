import { mkdir, writeFile } from 'node:fs/promises';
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

  test.describe('when configured with custom local logo, favicon, and book cover', () => {
    test('then navbar logo, favicon, cover, and page titles render on home and doc pages', async ({
      page,
      bookCtx,
    }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Branded Docs', 'book');
      const assetsDir = path.join(bookCtx.root, 'docs', 'assets');
      await mkdir(assetsDir, { recursive: true });
      const logoSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#6366f1"/></svg>';
      const coverSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><rect width="200" height="300" fill="#0f172a"/></svg>';
      await writeFile(path.join(assetsDir, 'logo.svg'), logoSvg);
      await writeFile(path.join(assetsDir, 'cover.svg'), coverSvg);
      await writeFile(
        path.join(bookCtx.root, 'diffbook.yaml'),
        [
          'title: Branded Docs',
          'description: Branded test book',
          'logo: docs/assets/logo.svg',
          'favicon: docs/assets/logo.svg',
          'docs: docs',
          'mode: book',
          'theme: helical-ui',
          'home:',
          '  cover: docs/assets/cover.svg',
          '',
        ].join('\n'),
      );

      const staticRoot = path.join(bookCtx.outputDir, 'static');
      const output = path.join(staticRoot, 'published');
      await mkdir(staticRoot, { recursive: true });
      await bookCtx.runCli(['export', '--project', bookCtx.root, '--out', output, '--base', '/published/']);
      const { url } = await bookCtx.startStatic(staticRoot);

      const expectedLogoUri = `data:image/svg+xml;base64,${Buffer.from(logoSvg).toString('base64')}`;
      const expectedCoverUri = `data:image/svg+xml;base64,${Buffer.from(coverSvg).toString('base64')}`;

      // Act — home page
      await page.goto(`${url}/published/`);

      // Assert — home page navbar logo, favicon, cover, title
      await expect(page).toHaveTitle('Branded Docs');
      await expect(page.locator('header img[alt="Branded Docs"]')).toHaveAttribute('src', expectedLogoUri);
      await expect(page.locator(`head link[rel="icon"][href="${expectedLogoUri}"]`)).toHaveCount(1);
      await expect(page.locator(`main img[src="${expectedCoverUri}"]`)).toBeVisible();
      await bookCtx.captureScreenshot('exported-branded-home');

      // Act — doc page
      await page.goto(`${url}/published/guide`);

      // Assert — doc page navbar logo, favicon, title
      await expect(page).toHaveTitle('Guide | Branded Docs');
      await expect(page.locator('header img[alt="Branded Docs"]')).toHaveAttribute('src', expectedLogoUri);
      await expect(page.locator(`head link[rel="icon"][href="${expectedLogoUri}"]`)).toHaveCount(1);
      expect(bookCtx.consoleErrors).toEqual([]);
    });
  });
});
