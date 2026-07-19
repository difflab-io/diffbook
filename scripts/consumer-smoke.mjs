// scripts/consumer-smoke.mjs
/**
 * REAL-CONSUMER smoke test (CLO-16 / CLO-17 gate).
 *
 * The reason CLO-16 existed: the CLO-14 fix was validated ONLY in the monorepo
 * dev-smoke, which masks consumer-only CJS pre-bundle breakage. This gate closes
 * that hole. It:
 *   1. Scaffolds a FRESH book in an OS temp dir via the built diffbook CLI.
 *   2. `npm install`s the published RC of astro-diffbook (npm `next` tag, or
 *      CONSUMER_SMOKE_RC) — a real, non-workspace dependency tree.
 *   3. Adds a page exercising <Quiz>, <Chart>, a ```mermaid fence, and an `odin`
 *      code fence.
 *   4. Boots `astro dev` from the CONSUMER dir and drives it in headless Chromium,
 *      asserting:
 *        (a) no `module is not defined` / `use-sync-external-store` /
 *            `does not provide an export` console error (CLO-16),
 *        (b) <Chart> (recharts <svg.recharts-surface>) and <Quiz> islands hydrate,
 *        (c) a ```mermaid fence rendered as <svg> (data-mermaid-rendered="true"),
 *        (d) the `odin` fence highlighted with NO ShikiError / "not included in
 *            this bundle" PAGEERROR (CLO-17).
 *
 * The RC must already be published (locally: run `mise run publish-rc` first; CI
 * publishes an RC on push). This script never publishes — it only installs.
 *
 * Requires `npx playwright install chromium`.
 *
 * Run via `mise run consumer-smoke`.
 */
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import process from 'node:process';

const RC = process.env.CONSUMER_SMOKE_RC || 'next';
// Local-pack fallback: when npm auth is unavailable the RC can't be published, so
// `mise run publish-rc` is replaced by `pnpm pack`. Point CONSUMER_SMOKE_RC at the
// astro-diffbook tarball and CONSUMER_SMOKE_UI at the diffbook-ui tarball; the
// latter is forced via an npm `overrides` so astro-diffbook's pinned diffbook-ui
// resolves to the LOCAL packed build (carrying the CLO-17 fix) instead of the
// published registry version.
const UI_TARBALL = process.env.CONSUMER_SMOKE_UI || '';
const PORT = 4331;

function log(ok, msg) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
}

function run(cmd, args, opts) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', ...opts });
  if (r.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} exited ${r.status}`);
  }
}

function resolveLocalAstro(cwd) {
  const require = createRequire(join(cwd, 'noop.js'));
  const pkgPath = require.resolve('astro/package.json');
  const bin = JSON.parse(readFileSync(pkgPath, 'utf8')).bin;
  const rel = typeof bin === 'string' ? bin : bin?.astro;
  if (!rel) throw new Error('astro package declares no "astro" bin');
  return join(dirname(pkgPath), rel);
}

async function waitForServer(url, timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { method: 'GET' });
      if (res.ok || res.status < 500) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

// The smoke page: every surface CLO-16/CLO-17 touch. The `odin` fence is a plain
// markdown fence → remarkCodeBlock turns it into a CodeBlockCopy island → the
// client shiki path (CLO-17). `odin` is NOT in shiki/bundle/web, so before the
// fix it throws a client-side ShikiError.
const SMOKE_PAGE = `---
title: Consumer Smoke
---

# Consumer Smoke

## Mermaid

\`\`\`mermaid
flowchart TD
  A[Read] --> B[Quiz]
  B --> C{Pass?}
  C -->|Yes| D[Next]
  C -->|No| A
\`\`\`

## Odin fence (CLO-17)

\`\`\`odin
package main

import "core:fmt"

main :: proc() {
	fmt.println("hello from odin")
}
\`\`\`

## Chart

<Chart
  type="line"
  xKey="month"
  data={[
    { month: 'Jan', sales: 120 },
    { month: 'Feb', sales: 150 },
    { month: 'Mar', sales: 180 },
  ]}
  series={[{ key: 'sales', label: 'Sales' }]}
/>

## Quiz

<Quiz
  id="smoke-quiz"
  title="Smoke Quiz"
  questions={[
    { id: 'q1', type: 'single', prompt: 'Pick A', choices: ['A', 'B'], correct: 0, explanation: 'A.' },
  ]}
/>
`;

function scaffoldConsumer() {
  const repoRoot = process.cwd();
  const consumerDir = mkdtempSync(join(tmpdir(), 'diffbook-consumer-'));
  console.log(`[consumer] dir: ${consumerDir}`);

  // Scaffold via the BUILT diffbook CLI (non-interactive). Requires `mise run build`.
  const cliBin = join(repoRoot, 'packages', 'diffbook', 'bin', 'diffbook.js');
  run(process.execPath, [cliBin, 'init', '--yes', '--title', 'Consumer Smoke', '--theme', 'default'], {
    cwd: consumerDir,
  });

  // Pin the RC of astro-diffbook so `npm install` pulls the freshly-published fix,
  // not the ^version the scaffold wrote (which resolves to the latest stable).
  const pkgPath = join(consumerDir, 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  pkg.dependencies['astro-diffbook'] = RC;
  // In the local-pack path, force astro-diffbook's transitive diffbook-ui to the
  // locally-packed tarball so the CLO-17 fix is exercised (the registry copy is stale).
  if (UI_TARBALL) {
    pkg.overrides = { ...pkg.overrides, 'diffbook-ui': UI_TARBALL };
  }
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

  // Add the smoke page.
  mkdirSync(join(consumerDir, 'book'), { recursive: true });
  writeFileSync(join(consumerDir, 'book', 'smoke.mdx'), SMOKE_PAGE);

  // Real consumer install. --no-audit/--no-fund keep output terse.
  run('npm', ['install', '--no-audit', '--no-fund'], { cwd: consumerDir });

  return consumerDir;
}

async function main() {
  let consumerDir;
  let server;
  let browser;
  let failures = 0;
  const fail = (msg) => {
    failures++;
    log(false, msg);
  };
  const pass = (msg) => log(true, msg);

  try {
    consumerDir = scaffoldConsumer();
    const astroBin = resolveLocalAstro(consumerDir);

    server = spawn(process.execPath, [astroBin, 'dev', '--port', String(PORT), '--host', 'localhost'], {
      cwd: consumerDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, NODE_ENV: 'development' },
    });
    let base = null;
    const onData = (chunk, sink) => {
      const s = String(chunk);
      sink.write(`[astro] ${s}`);
      if (!base) {
        const m = s.match(/https?:\/\/localhost:(\d+)\//);
        if (m) base = `http://localhost:${m[1]}`;
      }
    };
    server.stdout.on('data', (d) => onData(d, process.stdout));
    server.stderr.on('data', (d) => onData(d, process.stderr));

    const deadline = Date.now() + 90_000;
    while (!base && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 200));
    }
    const target = base ?? `http://localhost:${PORT}`;
    const up = await waitForServer(target, 90_000);
    if (!up) {
      fail('consumer astro dev did not become ready within 90s');
      throw new Error('server not ready');
    }
    const PAGE = `${target}/smoke`;

    const { chromium } = await import('playwright');
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    const consoleErrors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => consoleErrors.push(String(e?.message ?? e)));

    await page.goto(PAGE, { waitUntil: 'domcontentloaded', timeout: 60_000 });

    // Nudge viewport-gated islands/diagrams into view so client:visible mounts fire.
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });

    // Assertion 1 (CLO-16): no CJS-pre-bundle console errors.
    const cjsOffending = consoleErrors.filter(
      (t) =>
        /module is not defined/i.test(t) || /use-sync-external-store/i.test(t) || /does not provide an export/i.test(t),
    );
    if (cjsOffending.length === 0)
      pass('CLO-16: no module-is-not-defined / use-sync-external-store / missing-export errors');
    else fail(`CLO-16 offending console errors:\n    ${cjsOffending.join('\n    ')}`);

    // Assertion 2a: Chart island hydrated.
    const chartSvg = await page
      .waitForSelector('svg.recharts-surface', { timeout: 20_000, state: 'attached' })
      .catch(() => null);
    if (chartSvg) pass('<Chart> island hydrated (recharts <svg> present)');
    else fail('<Chart> island did NOT hydrate (no svg.recharts-surface)');

    // Assertion 2b: Quiz island hydrated.
    const quizBtn = await page
      .waitForSelector('[data-diffbook-island="Quiz"] button, [data-diffbook-island="SingleChoiceQuestion"] button', {
        timeout: 20_000,
        state: 'attached',
      })
      .catch(() => null);
    if (quizBtn) pass('<Quiz> island hydrated (interactive button present)');
    else fail('<Quiz> island did NOT hydrate (no interactive button)');

    // Assertion 3: mermaid fence rendered as <svg>.
    await page
      .locator('[data-mermaid-code]')
      .first()
      .scrollIntoViewIfNeeded({ timeout: 10_000 })
      .catch(() => {});
    const mermaidSvg = await page
      .waitForSelector('[data-mermaid-code][data-mermaid-rendered="true"] svg', { timeout: 30_000, state: 'attached' })
      .catch(() => null);
    if (mermaidSvg) pass('mermaid fence rendered as <svg>');
    else fail('mermaid fence did NOT render as <svg> (still raw text)');

    // Assertion 4 (CLO-17): odin fence highlighted with no ShikiError.
    // The odin fence is a CodeBlockCopy island; wait for its inner shiki <pre>.
    const odinPre = await page
      .waitForSelector('[data-diffbook-island="CodeBlockCopy"] pre.shiki', { timeout: 20_000, state: 'attached' })
      .catch(() => null);
    if (odinPre) pass('odin fence rendered a <pre.shiki> (CodeBlockCopy island hydrated)');
    else fail('odin fence did NOT render a <pre.shiki> (CodeBlockCopy island failed to hydrate)');

    const shikiOffending = consoleErrors.filter(
      (t) => /ShikiError/i.test(t) || /is not included in this bundle/i.test(t),
    );
    if (shikiOffending.length === 0)
      pass('CLO-17: no ShikiError / "not included in this bundle" error for the odin fence');
    else fail(`CLO-17 offending errors:\n    ${shikiOffending.join('\n    ')}`);
  } catch (e) {
    fail(`consumer-smoke run threw: ${e?.message ?? e}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server && server.exitCode === null) {
      server.kill('SIGTERM');
      await once(server, 'exit').catch(() => {});
    }
    if (consumerDir) {
      // Best-effort temp cleanup; never fail the run on a cleanup error.
      try {
        rmSync(consumerDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }

  if (failures > 0) {
    console.error(`\nconsumer-smoke: ${failures} assertion(s) failed`);
    process.exit(1);
  }
  console.log('\nconsumer-smoke: all assertions passed');
  process.exit(0);
}

main();
