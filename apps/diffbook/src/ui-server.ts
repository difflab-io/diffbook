import { spawn } from 'node:child_process';
import { openSync } from 'node:fs';
import { readFile, mkdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { createRequire } from 'node:module';
import { platform } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffbookHome } from 'diffbook-core';

export interface UiState {
  pid: number;
  port: number;
  url: string;
  startedAt: string;
}

function statePath(): string {
  return path.join(diffbookHome(), 'ui.json');
}

/** Where the catalog server's Vite output is captured (was previously discarded). */
export function logPath(): string {
  return path.join(diffbookHome(), 'ui.log');
}

async function clearState(): Promise<void> {
  await rm(statePath(), { force: true });
}

export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export async function readState(): Promise<UiState | undefined> {
  try {
    const state = JSON.parse(await readFile(statePath(), 'utf8')) as UiState;
    if (!Number.isInteger(state.pid) || !Number.isInteger(state.port) || typeof state.url !== 'string')
      return undefined;
    if (!isAlive(state.pid)) {
      await clearState();
      return undefined;
    }
    return state;
  } catch {
    return undefined;
  }
}

async function writeState(state: UiState): Promise<void> {
  await mkdir(diffbookHome(), { recursive: true });
  await writeFile(statePath(), `${JSON.stringify(state, null, 2)}\n`, 'utf8');
}

export function openBrowser(url: string): void {
  const command = platform() === 'darwin' ? 'open' : platform() === 'win32' ? 'cmd' : 'xdg-open';
  const args = platform() === 'win32' ? ['/c', 'start', '', url] : [url];
  spawn(command, args, { detached: true, stdio: 'ignore' }).unref();
}

export function waitForServer(url: string, timeoutMs = 30_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve) => {
    const check = (): void => {
      const request = http.get(url, (response) => {
        response.resume();
        resolve(true);
      });
      request.on('error', () => (Date.now() >= deadline ? resolve(false) : setTimeout(check, 500)));
    };
    check();
  });
}

export async function startUi(port = 4321): Promise<UiState> {
  const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../apps/book');
  const vite = path.join(
    path.dirname(createRequire(path.join(appRoot, 'package.json')).resolve('vite/package.json')),
    'bin/vite.js',
  );
  // Capture Vite's stdout/stderr to a log file (previously `stdio: 'ignore'`
  // discarded everything, so server-side errors were invisible). Tail it with
  // `tail -f "$(diffbook)"/ui.log` — path is reported by `startUi`/`up`.
  await mkdir(diffbookHome(), { recursive: true });
  const logFd = openSync(logPath(), 'a');
  // Bind to 127.0.0.1 (reliable IPv4) but advertise `localhost` — the browser
  // reaches the same socket, and embeds like the YouTube IFrame API trust a
  // `localhost` origin where they reject a raw-IP http one. Vite's allowedHosts
  // (see vite.config.ts) permits the localhost Host header so it does not 500.
  const child = spawn(process.execPath, [vite, 'dev', '--bypass-lock', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: appRoot,
    env: { ...process.env, DIFFBOOK_SOURCE_MODE: 'registry', HOST: 'localhost' },
    detached: true,
    stdio: ['ignore', logFd, logFd],
  });
  if (child.pid === undefined) throw new Error('failed to spawn Diffbook app');
  child.once('close', () => void clearState());
  child.unref();
  const state = { pid: child.pid, port, url: `http://localhost:${port}`, startedAt: new Date().toISOString() };
  await writeState(state);
  return state;
}

export async function stopUi(): Promise<UiState | undefined> {
  const state = await readState();
  if (!state) return undefined;
  try {
    if (platform() === 'win32') process.kill(state.pid);
    else process.kill(-state.pid);
  } catch {
    // The process has already exited; remove its state either way.
  }
  await clearState();
  return state;
}
