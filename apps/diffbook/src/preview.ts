import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffbookHome, loadBookConfig } from 'diffbook-core';
import { runExport } from './exporter.js';
import { openBrowser, waitForServer } from './ui-server.js';

export interface PreviewOptions {
  cwd: string;
  port: number;
}

export async function findFreePort(start: number, host = '127.0.0.1'): Promise<number> {
  for (let port = start; port < start + 100; port += 1) {
    const free = await new Promise<boolean>((resolve) => {
      const server = net.createServer();
      server.once('error', () => resolve(false));
      server.once('listening', () => server.close(() => resolve(true)));
      server.listen(port, host);
    });
    if (free) return port;
  }
  throw new Error(`No free port available in ${start}..${start + 99}`);
}

function staticServer(): string {
  const candidates = [
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../apps/book/bin/serve-static.mjs'),
    path.resolve(process.cwd(), 'apps/book/bin/serve-static.mjs'),
  ];
  const server = candidates.find(existsSync);
  if (!server) throw new Error('Diffbook static server is unavailable');
  return server;
}

export async function runPreview(options: PreviewOptions): Promise<void> {
  const root = path.resolve(options.cwd);
  const config = await loadBookConfig(root);
  const slug =
    config.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'book';
  const out = path.join(diffbookHome(), slug, 'dist');
  await runExport({ project: root, out, base: '/' });
  const port = await findFreePort(options.port);
  const url = `http://localhost:${port}`;
  const child = spawn(process.execPath, [staticServer(), out, '--port', String(port)], {
    stdio: 'inherit',
    detached: true,
  });
  const stop = (): void => {
    if (child.pid === undefined) return;
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  if (await waitForServer(url)) openBrowser(url);
  await once(child, 'close');
  process.off('SIGINT', stop);
  process.off('SIGTERM', stop);
}
