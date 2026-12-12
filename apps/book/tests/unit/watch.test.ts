import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { subscribe } from '../../src/lib/server/watch';

const sourceMode = process.env.DIFFBOOK_SOURCE_MODE;
const projectRoot = process.env.DIFFBOOK_PROJECT_ROOT;

afterEach(() => {
  if (sourceMode === undefined) delete process.env.DIFFBOOK_SOURCE_MODE;
  else process.env.DIFFBOOK_SOURCE_MODE = sourceMode;
  if (projectRoot === undefined) delete process.env.DIFFBOOK_PROJECT_ROOT;
  else process.env.DIFFBOOK_PROJECT_ROOT = projectRoot;
});

async function waitFor(check: () => boolean): Promise<void> {
  const deadline = Date.now() + 5_000;
  while (!check()) {
    if (Date.now() >= deadline) throw new Error('timed out waiting for watcher notification');
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

it('watches only the active project docs directory', async () => {
  // Arrange
  const active = await mkdtemp(path.join(os.tmpdir(), 'diffbook-watch-active-'));
  const other = await mkdtemp(path.join(os.tmpdir(), 'diffbook-watch-other-'));
  await Promise.all([mkdir(path.join(active, 'docs')), mkdir(path.join(other, 'docs'))]);
  await Promise.all([
    writeFile(path.join(active, 'diffbook.yaml'), 'docs: docs\n'),
    writeFile(path.join(other, 'diffbook.yaml'), 'docs: docs\n'),
  ]);
  process.env.DIFFBOOK_SOURCE_MODE = 'project';
  process.env.DIFFBOOK_PROJECT_ROOT = active;

  let notifications = 0;
  const unsubscribe = await subscribe(() => {
    notifications++;
  });
  try {
    // Act & Assert (unrelated directory ignored)
    await new Promise((resolve) => setTimeout(resolve, 150));
    await writeFile(path.join(other, 'docs', 'ignored.md'), '# Other\n');
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(notifications).toBe(0);

    // Act & Assert (active directory triggers notification)
    await writeFile(path.join(active, 'docs', 'updated.md'), '# Active\n');
    await waitFor(() => notifications > 0);
  } finally {
    unsubscribe();
  }
});
