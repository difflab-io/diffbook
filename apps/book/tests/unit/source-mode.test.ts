import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { createBookLinks } from '../../src/lib/book-links';
import { currentSourceMode, resolveSourceContext } from '../../src/lib/server/source-mode';

const sourceMode = process.env.DIFFBOOK_SOURCE_MODE;
const projectRoot = process.env.DIFFBOOK_PROJECT_ROOT;

afterEach(() => {
  if (sourceMode === undefined) delete process.env.DIFFBOOK_SOURCE_MODE;
  else process.env.DIFFBOOK_SOURCE_MODE = sourceMode;
  if (projectRoot === undefined) delete process.env.DIFFBOOK_PROJECT_ROOT;
  else process.env.DIFFBOOK_PROJECT_ROOT = projectRoot;
});

it('resolves project books without a registry and keeps project links root-scoped', async () => {
  // Arrange
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-app-project-'));
  await mkdir(path.join(root, 'docs'));
  await writeFile(path.join(root, 'diffbook.yaml'), 'title: Project Book\ndocs: docs\nmode: docs\n');
  process.env.DIFFBOOK_SOURCE_MODE = 'project';
  process.env.DIFFBOOK_PROJECT_ROOT = root;

  // Act
  const context = await resolveSourceContext();

  // Assert
  expect(currentSourceMode()).toBe('project');
  expect(context.book.title).toBe('Project Book');
  expect(context.links.home).toBe('/');
  expect(context.links.document('guide/setup')).toBe('/guide/setup');
  expect(createBookLinks('registry', 'project-book').document('guide/setup')).toBe('/project-book/guide/setup');
});
