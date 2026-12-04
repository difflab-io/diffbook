import { type ChildProcess } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { test as base, expect } from '@playwright/test';
import {
  cliBin,
  freePort,
  repoRoot,
  seedBook,
  spawnLoggedCli,
  startLoggedProcess,
  stopProcess,
  waitForListener,
  waitForOk,
} from './helpers';
import { createLogWriter, type E2eLogWriter } from './logs';

export interface E2eBookContext {
  root: string;
  home: string;
  outputDir: string;
  consoleErrors: string[];
  logs: E2eLogWriter;
  createBook(name: string, title: string, mode?: 'book' | 'docs'): Promise<string>;
  runCli(args: string[], cwd?: string): Promise<string>;
  startCli(args: string[], cwd?: string): Promise<{ port: number; url: string }>;
  startStatic(directory: string): Promise<{ port: number; url: string }>;
  captureScreenshot(name: string, fullPage?: boolean): Promise<string>;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 72) || 'scenario'
  );
}

export const test = base.extend<{ bookCtx: E2eBookContext }>({
  bookCtx: async ({ page }, use, testInfo) => {
    const specSlug = path.basename(testInfo.file, '.spec.ts');
    const scenarioSlug = slugify(testInfo.title);
    const outputDir = path.join(repoRoot, 'e2e', 'outputs', 'book', specSlug, scenarioSlug);
    await rm(outputDir, { recursive: true, force: true });

    const home = path.join(outputDir, 'home');
    const root = path.join(outputDir, 'workspace', 'primary');
    const screenshotsDir = path.join(outputDir, 'screenshots');
    await Promise.all([
      mkdir(home, { recursive: true }),
      mkdir(root, { recursive: true }),
      mkdir(screenshotsDir, { recursive: true }),
    ]);

    const logs = await createLogWriter(outputDir);
    const consoleErrors: string[] = [];
    const processes: ChildProcess[] = [];

    page.on('console', (msg) => {
      const text = msg.text();
      const type = msg.type();
      const level = type === 'error' ? 'error' : type === 'warning' ? 'warn' : 'debug';
      if (type === 'error') consoleErrors.push(text);
      void logs.append('browser', level, text, { consoleType: type });
    });

    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
      void logs.append('browser', 'error', err.message, { stack: err.stack });
    });

    await logs.append('cli', 'debug', 'Initialized E2E scenario context', { specSlug, scenarioSlug, home, root });

    const ctx: E2eBookContext = {
      root,
      home,
      outputDir,
      consoleErrors,
      logs,
      async createBook(name, title, mode = 'docs') {
        const dir = name === 'primary' ? root : path.join(outputDir, 'workspace', slugify(name));
        await seedBook(dir, title, mode);
        await logs.append('cli', 'debug', `Seeded book fixture "${title}"`, { dir, mode });
        return dir;
      },
      async runCli(args, cwd = root) {
        const result = await spawnLoggedCli(args, cwd, home);
        await logs.append('cli', result.code === 0 ? 'info' : 'error', `diffbook ${args.join(' ')}`, {
          cwd,
          exitCode: result.code,
          duration_ms: result.durationMs,
          stdout: result.stdout.trim(),
          stderr: result.stderr.trim(),
        });
        if (result.code !== 0) {
          throw new Error(`diffbook ${args.join(' ')} failed (${result.code}): ${result.stdout}${result.stderr}`);
        }
        return result.stdout + result.stderr;
      },
      async startCli(args, cwd = root) {
        const port = await freePort();
        const fullArgs = [cliBin, ...args, '--port', String(port)];
        await logs.append('server', 'info', `Starting diffbook ${args.join(' ')}`, { cwd, port });
        const child = startLoggedProcess(
          process.execPath,
          fullArgs,
          cwd,
          { ...process.env, DIFFBOOK_HOME: home },
          (chunk, isError) => {
            for (const line of chunk.split('\n').filter(Boolean)) {
              void logs.append('server', isError ? 'warn' : 'debug', line, { command: args[0], port });
            }
          },
        );
        processes.push(child);
        const url = `http://127.0.0.1:${port}`;
        await waitForOk(`${url}/`);
        return { port, url };
      },
      async startStatic(directory) {
        const port = await freePort();
        const server = path.join(repoRoot, 'apps', 'book', 'bin', 'serve-static.mjs');
        await logs.append('server', 'info', 'Starting static server', { directory, port });
        const child = startLoggedProcess(
          process.execPath,
          [server, directory, '--port', String(port)],
          repoRoot,
          process.env,
          (chunk, isError) => {
            for (const line of chunk.split('\n').filter(Boolean)) {
              void logs.append('server', isError ? 'warn' : 'debug', line, { command: 'serve-static', port });
            }
          },
        );
        processes.push(child);
        const url = `http://127.0.0.1:${port}`;
        await waitForListener(`${url}/`);
        return { port, url };
      },
      async captureScreenshot(name, fullPage = false) {
        const filePath = path.join(screenshotsDir, `${slugify(name)}.png`);
        await page.screenshot({ path: filePath, fullPage });
        await logs.append('browser', 'info', `Captured screenshot ${name}`, { filePath });
        return filePath;
      },
    };

    try {
      await use(ctx);
    } finally {
      for (const proc of processes) {
        await stopProcess(proc);
      }
      await logs.append('server', 'debug', 'Cleaned up scenario processes', { count: processes.length });
    }
  },
});

export { expect, repoRoot };
