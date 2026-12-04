import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const cliBin = path.join(repoRoot, 'apps', 'diffbook', 'dist', 'bin.js');

export async function seedBook(bookRoot: string, title: string, mode: 'book' | 'docs' = 'docs'): Promise<void> {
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

export async function spawnLoggedCli(
  args: string[],
  cwd: string,
  home: string,
): Promise<{ code: number; stdout: string; stderr: string; durationMs: number }> {
  const start = Date.now();
  const child = spawn(process.execPath, [cliBin, ...args], {
    cwd,
    env: { ...process.env, DIFFBOOK_HOME: home },
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk: Buffer) => {
    stdout += chunk.toString('utf8');
  });
  child.stderr.on('data', (chunk: Buffer) => {
    stderr += chunk.toString('utf8');
  });
  const [code] = (await once(child, 'close')) as [number | null];
  return { code: code ?? 1, stdout, stderr, durationMs: Date.now() - start };
}

export function startLoggedProcess(
  command: string,
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  onOutput: (chunk: string, isError: boolean) => void,
): ChildProcess {
  const child = spawn(command, args, { cwd, detached: true, env });
  child.stdout?.on('data', (chunk: Buffer) => onOutput(chunk.toString('utf8'), false));
  child.stderr?.on('data', (chunk: Buffer) => onOutput(chunk.toString('utf8'), true));
  child.unref();
  return child;
}

export async function stopProcess(child: ChildProcess): Promise<void> {
  if (child.pid === undefined) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    child.kill('SIGTERM');
  }
}

export async function waitForOk(url: string): Promise<void> {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* listener not ready yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`timed out waiting for ${url}`);
}

export async function waitForListener(url: string): Promise<void> {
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
