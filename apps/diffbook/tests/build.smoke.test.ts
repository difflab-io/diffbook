import { spawn } from 'node:child_process';
import { access, mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import svelte from '@astrojs/svelte';
import { build as astroBuild } from 'astro';
import { buildInlineConfig } from 'diffbook-core/astro';
import { resolveConfig } from 'diffbook-core/config';
import { NodeContext } from '@effect/platform-node';
import { Effect } from 'effect';
import { describe, expect, it, beforeAll } from 'vitest';

const cliRequire = createRequire(import.meta.url);
const CLI_PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CLI_NODE_MODULES = resolve(CLI_PKG_ROOT, 'node_modules');

function resolveProviderRoot(provider: string): string {
  return dirname(cliRequire.resolve(`${provider}/package.json`));
}

const DIFFBOOK_YAML = `title: Smoke Test
docs: docs
theme: default
home:
  title: Smoke Test
  toc: true
sidebar: auto
`;

const INDEX_MD = `---
title: Home
---

# Smoke Heading

Body content for the smoke test.
`;

/** Create a temp fixture repo with diffbook.yaml + docs/index.md; return its path. */
async function makeFixture(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'diffbook-smoke-'));
  await writeFile(join(dir, 'diffbook.yaml'), DIFFBOOK_YAML, 'utf8');
  await mkdir(join(dir, 'docs'), { recursive: true });
  await writeFile(join(dir, 'docs', 'index.md'), INDEX_MD, 'utf8');
  return dir;
}

/** Drive the same engine steps as build.ts: resolveConfig -> astro build -> pagefind. */
async function runBuild(cwd: string): Promise<void> {
  const { config } = await Effect.runPromise(resolveConfig(cwd).pipe(Effect.provide(NodeContext.layer)));
  const providerRoot = resolveProviderRoot(config.componentProvider);
  const inline = buildInlineConfig({
    cwd,
    config,
    mode: 'build',
    providerRoot,
    callerNodeModules: CLI_NODE_MODULES,
  });
  inline.integrations = [...(inline.integrations ?? []), svelte()];
  await astroBuild(inline);
  await new Promise<void>((resolvePromise, rejectPromise) => {
    const child = spawn('npx', ['-y', 'pagefind', '--site', resolve(cwd, 'dist')], {
      stdio: 'inherit',
    });
    child.on('error', rejectPromise);
    child.on('close', (code) => (code === 0 ? resolvePromise() : rejectPromise(new Error(`pagefind exit ${code}`))));
  });
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

// Single suite that runs one build then asserts both conditions (avoids Vite cache race).
describe('diffbook build (vertical-slice gate)', () => {
  let cwd: string;

  beforeAll(async () => {
    cwd = await makeFixture();
    await runBuild(cwd);
  }, 120_000);

  it('renders docs/index.md -> dist/index.html with the site title', async () => {
    const html = await readFile(join(cwd, 'dist', 'index.html'), 'utf8');
    // The site title appears in the Hero, Navbar, and <title> tag.
    expect(html).toContain('Smoke Test');
  });

  it('writes a dist/pagefind/ search bundle', async () => {
    expect(await pathExists(join(cwd, 'dist', 'pagefind'))).toBe(true);
  });
});
