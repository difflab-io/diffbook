#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LocalBookSource, buildBookSearchIndex } from 'diffbook-core';

const args = process.argv.slice(2);
const value = (flag) => {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
};
const project = value('--project');
const out = value('--out');
const inputBase = value('--base');
if (!project || !out || !inputBase) throw new Error('export requires --project, --out, and --base');

const root = path.resolve(project);
const output = path.resolve(out);
const base = `${inputBase.startsWith('/') ? inputBase : `/${inputBase}`}`.replace(/\/?$/, '/');
const appRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const vite = path.join(
  path.dirname(createRequire(path.join(appRoot, 'package.json')).resolve('vite/package.json')),
  'bin',
  'vite.js',
);
const syncUi = path.join(appRoot, 'bin', 'sync-ui.mjs');
const server = path.join(appRoot, 'bin', 'wiki-server.mjs');

function run(command, commandArgs, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, options);
    child.once('error', reject);
    child.once('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} exited with ${code}`))));
  });
}

function freePort() {
  return new Promise((resolve, reject) => {
    const listener = net.createServer();
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', () => {
      const address = listener.address();
      if (!address || typeof address === 'string') return reject(new Error('could not reserve a local port'));
      listener.close((error) => (error ? reject(error) : resolve(address.port)));
    });
  });
}

async function waitFor(url) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // The server has not started yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function flatten(nodes) {
  return nodes.flatMap((node) => [...(node.slug ? [node.slug] : []), ...(node.children ? flatten(node.children) : [])]);
}

const source = new LocalBookSource(root);
const pages = [];
for (const slug of flatten(await source.tree())) {
  if (await source.page(slug)) pages.push(slug);
}
const baseSubdir = base.replace(/^\/+|\/+$/g, '');
const buildOutRel = baseSubdir
  ? path.join('.svelte-kit', 'export-dist', baseSubdir.replace(/[^a-zA-Z0-9._-]+/g, '_'))
  : 'dist';
const buildDir = path.join(appRoot, buildOutRel);
const port = await freePort();
const env = {
  ...process.env,
  NODE_ENV: 'production',
  DIFFBOOK_SOURCE_MODE: 'static',
  DIFFBOOK_PROJECT_ROOT: root,
  DIFFBOOK_BASE: base,
  DIFFBOOK_BUILD_OUT: buildOutRel,
  PUBLIC_DIFFBOOK_STATIC: '1',
  HOST: '127.0.0.1',
};

function needsBuild() {
  if (process.env.DIFFBOOK_FORCE_BUILD === '1') return true;
  const targetHandler = path.join(buildDir, 'handler.js');
  if (!existsSync(targetHandler)) return true;
  if (!baseSubdir) return false;
  const defaultHandler = path.join(appRoot, 'dist', 'handler.js');
  if (!existsSync(defaultHandler)) return false;
  return statSync(targetHandler).mtimeMs < statSync(defaultHandler).mtimeMs;
}

if (needsBuild()) {
  await run(process.execPath, [syncUi], { cwd: appRoot, env, stdio: 'inherit' });
  await run(process.execPath, [vite, 'build'], { cwd: appRoot, env, stdio: 'inherit' });
}
await mkdir(output, { recursive: true });
const nestedClientDir = baseSubdir ? path.join(buildDir, 'client', baseSubdir) : '';
const clientDir = nestedClientDir && existsSync(nestedClientDir) ? nestedClientDir : path.join(buildDir, 'client');
await cp(clientDir, output, { recursive: true, force: true });

// Per-book BM25 index, ranked client-side by the static /search page with the
// same scorer the dev/preview server uses (diffbook-core/bm25).
await writeFile(path.join(output, 'search-index.json'), JSON.stringify(await buildBookSearchIndex(source)));

const child = spawn(process.execPath, [server, '--port', String(port)], {
  cwd: appRoot,
  env,
  stdio: 'ignore',
  detached: true,
});
if (!child.pid) throw new Error('failed to start the static renderer');
const shutdown = () => {
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    child.kill('SIGTERM');
  }
};

try {
  const origin = `http://127.0.0.1:${port}`;
  await waitFor(`${origin}${base}`);
  for (const slug of ['', 'search', ...pages]) {
    const route = slug ? `${base}${slug}` : base;
    const response = await fetch(`${origin}${route}`);
    if (response.status === 404) {
      console.warn(`Skipping ${route} (404)`);
      continue;
    }
    if (!response.ok) throw new Error(`Could not render ${route}: ${response.status} ${await response.text()}`);
    const destination = slug ? path.join(output, slug, 'index.html') : path.join(output, 'index.html');
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, await response.text());
  }
} finally {
  shutdown();
}

// GitHub Pages serves 404.html for unmatched paths; ship the app shell so deep links
// boot the SPA instead of GitHub's stock 404.
await cp(path.join(output, 'index.html'), path.join(output, '404.html'));
