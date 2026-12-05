import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffbookHome, loadBookConfig, readRegistry, uniqueSlug, upsertBook } from 'diffbook-core';
import { runExport, type ExportOptions } from './exporter.js';
import { runPreview } from './preview.js';
import { isAlive, logPath, openBrowser, readState, startUi, stopUi, waitForServer } from './ui-server.js';

type InitOptions = { title?: string; yes?: boolean };
type DevOptions = { port: string };
type AddOptions = { git?: boolean; ref?: string; subdirectory?: string };

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'book';

export function withErrors<A extends unknown[]>(fn: (...args: A) => Promise<void>): (...args: A) => Promise<void> {
  return async (...args: A): Promise<void> => {
    try {
      await fn(...args);
    } catch (error: unknown) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
  };
}

export async function registerLocal(root: string) {
  const absoluteRoot = path.resolve(root);
  const config = await loadBookConfig(absoluteRoot);
  const registry = await readRegistry();
  const existing = Object.values(registry.books).find(
    (book) => book.source.type === 'local' && path.resolve(book.source.root) === absoluteRoot,
  );
  const now = new Date().toISOString();
  return upsertBook({
    slug: existing?.slug ?? uniqueSlug(slugify(config.title || path.basename(absoluteRoot)), registry.books),
    title: config.title,
    source: { type: 'local', root: absoluteRoot },
    registeredAt: existing?.registeredAt ?? now,
    lastOpenedAt: now,
  });
}

async function launchApp(mode: 'registry' | 'project', args: string[], root?: string): Promise<void> {
  const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../apps/book');
  const vite = path.join(
    path.dirname(createRequire(path.join(appRoot, 'package.json')).resolve('vite/package.json')),
    'bin/vite.js',
  );
  const child = spawn(process.execPath, [vite, 'dev', '--bypass-lock', ...args], {
    cwd: appRoot,
    env: { ...process.env, DIFFBOOK_SOURCE_MODE: mode, ...(root ? { DIFFBOOK_PROJECT_ROOT: root } : {}) },
    stdio: 'inherit',
  });
  const [code] = await once(child, 'exit');
  if (code !== 0) throw new Error(`book app exited with ${code}`);
}

export async function initBook(options: InitOptions): Promise<void> {
  const root = process.cwd();
  const title = options.title ?? path.basename(root);
  await mkdir(path.join(root, 'docs'), { recursive: true });
  await writeFile(path.join(root, 'diffbook.yaml'), `title: ${title}\ndocs: docs\nmode: docs\ntheme: helical-ui\n`, {
    flag: 'wx',
  });
  await writeFile(path.join(root, 'docs', 'index.md'), `# ${title}\n`, { flag: 'wx' });
}

export async function up(options: { port: string }): Promise<void> {
  const existing = await readState();
  if (existing && isAlive(existing.pid)) {
    process.stdout.write(`UI already running at ${existing.url} (pid ${existing.pid})\n`);
    return;
  }
  const state = await startUi(Number(options.port));
  const ready = await waitForServer(state.url);
  process.stdout.write(
    ready ? `UI started at ${state.url} (pid ${state.pid})\n` : `Launched ${state.url} (pid ${state.pid})\n`,
  );
  process.stdout.write(`Server logs: ${logPath()}\n`);
}

export async function down(): Promise<void> {
  const stopped = await stopUi();
  process.stdout.write(stopped ? `Stopped UI (pid ${stopped.pid})\n` : 'UI is not running.\n');
}

export async function status(): Promise<void> {
  const state = await readState();
  process.stdout.write(state && isAlive(state.pid) ? `running ${state.url} pid ${state.pid}\n` : 'stopped\n');
}

export async function open(options: { port: string }): Promise<void> {
  let state = await readState();
  if (!state || !isAlive(state.pid)) {
    state = await startUi(Number(options.port));
    await waitForServer(state.url);
  }
  openBrowser(state.url);
  process.stdout.write(`Opening ${state.url}\n`);
}

export async function devBook(options: DevOptions): Promise<void> {
  const root = path.resolve(process.cwd());
  void registerLocal(root).catch(() => undefined);
  process.stdout.write(`http://localhost:${options.port}/\n`);
  await launchApp('project', ['--host', '127.0.0.1', '--port', options.port], root);
}

export async function previewBook(options: { port: string }): Promise<void> {
  await runPreview({ cwd: process.cwd(), port: Number(options.port) });
}

export async function exportBook(options: ExportOptions): Promise<void> {
  if (options.project === undefined) throw new Error('diffbook export requires --project');
  await runExport({ ...options, project: options.project === true ? process.cwd() : options.project });
}

export async function listBooks(): Promise<void> {
  for (const book of Object.values((await readRegistry()).books)) {
    process.stdout.write(`${book.slug}\t${book.title}\t${book.source.type}\n`);
  }
}

export async function addBook(source: string, options: AddOptions): Promise<void> {
  if (!options.git) {
    const book = await registerLocal(source);
    process.stdout.write(`Registered ${book.slug}\n`);
    return;
  }
  const registry = await readRegistry();
  const now = new Date().toISOString();
  const slug = uniqueSlug(
    slugify(
      source
        .replace(/\.git$/, '')
        .split('/')
        .pop() ?? source,
    ),
    registry.books,
  );
  await upsertBook({
    slug,
    title: source,
    source: {
      type: 'git',
      url: source,
      ...(options.ref ? { ref: options.ref } : {}),
      ...(options.subdirectory ? { subdirectory: options.subdirectory } : {}),
    },
    registeredAt: now,
    lastOpenedAt: now,
  });
  process.stdout.write(`Registered ${slug}; Git books are unavailable until an importer exists\n`);
}

export { diffbookHome };
