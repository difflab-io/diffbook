import { expect, test } from '@playwright/test';
import { createBook, freePort, runCli } from './helpers';

test('up serves a registry catalog, registered book route, and unavailable Git boundary', async ({ page }) => {
  const fixture = await createBook('Team Handbook');
  const port = await freePort();
  try {
    await runCli(['add', fixture.root], fixture);
    await runCli(['add', 'https://example.test/unavailable.git', '--git', '--ref', 'main'], fixture);
    await runCli(['up', '--port', String(port)], fixture);

    await page.goto(`http://127.0.0.1:${port}/`);
    await expect(page.getByRole('heading', { name: 'Your registered books' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Team Handbook' })).toHaveAttribute('href', '/team-handbook');

    await page.getByRole('link', { name: 'Team Handbook' }).click();
    await expect(page.getByRole('heading', { name: 'Team Handbook' })).toBeVisible();
    await page.goto(`http://127.0.0.1:${port}/team-handbook/guide`);
    await expect(page.getByRole('heading', { name: 'Guide' })).toBeVisible();
    await expect(page.getByText('MDX notice')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open settings' })).toBeVisible();

    await page.goto(`http://127.0.0.1:${port}/unavailable`);
    await expect(page.getByText('https://example.test/unavailable.git')).toBeVisible();
    await expect(page.getByText('importer is implemented')).toBeVisible();
  } finally {
    await runCli(['down'], fixture);
  }
});
