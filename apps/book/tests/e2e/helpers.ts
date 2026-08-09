import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const cli = path.join(root, 'packages', 'diffbook', 'dist', 'bin.js');

export interface BookFixture {
  root: string;
  home: string;
}

export async function createBook(title: string, mode: 'book' | 'docs' = 'docs'): Promise<BookFixture> {
  const bookRoot = await mkdtemp(path.join(os.tmpdir(), 'diffbook-e2e-book-'));
  const home = await mkdtemp(path.join(os.tmpdir(), 'diffbook-e2e-home-'));
  await mkdir(path.join(bookRoot, 'docs', 'guide'), { recursive: true });
  await writeFile(
    path.join(bookRoot, 'diffbook.yaml'),
    `title: ${title}\ndocs: docs\nmode: ${mode}\ntheme: default\nrepo: https://example.test/repo\n`,
  );
  await writeFile(path.join(bookRoot, 'docs', 'index.md'), `# ${title}\n\nWelcome to ${title}.\n`);
  await writeFile(
    path.join(bookRoot, 'docs', 'guide', 'index.mdx'),
    '# Guide\n\n<Notice title="MDX notice">Island content</Notice>\n\n```mermaid\nflowchart LR\n  Source --> Diagram\n```\n\n<Mermaid code={"flowchart LR\\n  Component --> Diagram"} />\n',
  );
  return { root: bookRoot, home };
}

export async function freePort(): Promise<number> {
  const server = net.createServer();
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('could not reserve a test port');
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  return address.port;
}

function environment(home: string): NodeJS.ProcessEnv {
  return { ...process.env, DIFFBOOK_HOME: home };
}

export async function runCli(args: string[], fixture: BookFixture, cwd = fixture.root): Promise<string> {
  const child = spawn(process.execPath, [cli, ...args], { cwd, env: environment(fixture.home) });
  let output = '';
  child.stdout.on('data', (chunk: Buffer) => {
    output += chunk;
  });
  child.stderr.on('data', (chunk: Buffer) => {
    output += chunk;
  });
  const [code] = (await once(child, 'close')) as [number | null];
  if (code !== 0) throw new Error(`diffbook ${args.join(' ')} failed: ${output}`);
  return output;
}

export async function startCli(args: string[], fixture: BookFixture, port: number): Promise<ChildProcess> {
  const child = spawn(process.execPath, [cli, ...args, '--port', String(port)], {
    cwd: fixture.root,
    detached: true,
    env: environment(fixture.home),
  });
  child.unref();
  await waitFor(`http://127.0.0.1:${port}/`);
  return child;
}

export async function startStatic(directory: string, port: number): Promise<ChildProcess> {
  const server = path.join(root, 'apps', 'book', 'bin', 'serve-static.mjs');
  const child = spawn(process.execPath, [server, directory, '--port', String(port)], { detached: true });
  child.unref();
  await waitForListener(`http://127.0.0.1:${port}/`);
  return child;
}

export async function stopCli(child: ChildProcess): Promise<void> {
  if (child.pid === undefined) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    child.kill('SIGTERM');
  }
}

export async function waitFor(url: string): Promise<void> {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // The command has not opened its listener yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`timed out waiting for ${url}`);
}

async function waitForListener(url: string): Promise<void> {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      await fetch(url);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error(`timed out waiting for ${url}`);
}
