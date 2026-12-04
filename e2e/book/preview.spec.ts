import { expect, test } from './fixtures';

test.describe('given a book-mode project', () => {
  test.describe('when preview serves the root', () => {
    test('then the book homepage renders without console errors', { tag: '@smoke' }, async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Field Manual', 'book');
      const { url } = await bookCtx.startCli(['preview']);

      // Act
      await page.goto(`${url}/`);

      // Assert
      await expect(page.getByRole('heading', { name: 'Field Manual' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Guide' })).toHaveAttribute('href', '/guide');
      expect(bookCtx.consoleErrors).toEqual([]);
      await bookCtx.captureScreenshot('book-home');
    });
  });
});

test.describe('given a docs-mode project', () => {
  test.describe('when preview serves the root', () => {
    test('then the docs homepage hydrates without console errors', async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Docs Preview', 'docs');
      const { url } = await bookCtx.startCli(['preview']);

      // Act
      await page.goto(`${url}/`);

      // Assert
      await expect(page.getByRole('heading', { name: 'Docs Preview' })).toBeVisible();
      await expect(page.getByText('Welcome to Docs Preview.')).toBeVisible();
      expect(bookCtx.consoleErrors).toEqual([]);
      await bookCtx.captureScreenshot('docs-preview');
    });
  });
});
