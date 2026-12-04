import { expect, test } from './fixtures';
import { freePort } from './helpers';

test.describe('given a registry with a local book and an unavailable Git book', () => {
  test.describe('when opening the catalog root', () => {
    test('then it lists the registered book link', { tag: '@smoke' }, async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Team Handbook', 'docs');
      const port = await freePort();
      await bookCtx.runCli(['add', bookCtx.root]);
      await bookCtx.runCli(['add', 'https://example.test/unavailable.git', '--git', '--ref', 'main']);
      await bookCtx.runCli(['up', '--port', String(port)]);

      try {
        // Act
        await page.goto(`http://127.0.0.1:${port}/`);

        // Assert
        await expect(page.getByRole('heading', { name: 'Your library' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Team Handbook' })).toHaveAttribute('href', '/team-handbook');
        expect(bookCtx.consoleErrors).toEqual([]);
        await bookCtx.captureScreenshot('library-catalog');
      } finally {
        await bookCtx.runCli(['down']);
      }
    });
  });

  test.describe('when opening a registered book and its guide page', () => {
    test('then the docs shell and MDX Notice render', async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Team Handbook', 'docs');
      const port = await freePort();
      await bookCtx.runCli(['add', bookCtx.root]);
      await bookCtx.runCli(['up', '--port', String(port)]);

      try {
        // Act
        await page.goto(`http://127.0.0.1:${port}/`);
        await page.getByRole('link', { name: 'Team Handbook' }).click();
        await expect(page.getByRole('heading', { name: 'Team Handbook' })).toBeVisible();
        await page.goto(`http://127.0.0.1:${port}/team-handbook/guide`);

        // Assert
        await expect(page.getByRole('heading', { name: 'Guide' })).toBeVisible();
        await expect(page.getByText('MDX notice')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Open settings' })).toBeVisible();
        expect(bookCtx.consoleErrors).toEqual([]);
      } finally {
        await bookCtx.runCli(['down']);
      }
    });
  });

  test.describe('when opening the unavailable Git route', () => {
    test('then it shows the Git importer boundary', async ({ page, bookCtx }) => {
      // Arrange
      await bookCtx.createBook('primary', 'Team Handbook', 'docs');
      const port = await freePort();
      await bookCtx.runCli(['add', 'https://example.test/unavailable.git', '--git', '--ref', 'main']);
      await bookCtx.runCli(['up', '--port', String(port)]);

      try {
        // Act
        await page.goto(`http://127.0.0.1:${port}/unavailable`);

        // Assert
        await expect(page.getByText('https://example.test/unavailable.git')).toBeVisible();
        await expect(page.getByText('importer is implemented')).toBeVisible();
        expect(bookCtx.consoleErrors).toEqual([]);
      } finally {
        await bookCtx.runCli(['down']);
      }
    });
  });
});
