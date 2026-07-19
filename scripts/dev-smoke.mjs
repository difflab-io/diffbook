// scripts/dev-smoke.mjs
/**
 * Dev smoke test (CLO-14 / CLO-15 gate).
 *
 * Boots `astro dev` against this repo's own book/ and drives /features in
 * headless Chromium, asserting the hydration bug is gone:
 *   1. No console error matching /use-sync-external-store/ or /module is not defined/.
 *   2. The <Quiz> and <Chart> islands actually hydrated (post-mount DOM only present
 *      after client mount): a Recharts <svg.recharts-surface> and an interactive
 *      Quiz <button>.
 *   3. A ```mermaid fence rendered as <svg> (data-mermaid-rendered="true").
 *
 * Requires Phase 1 to be built (`mise run build`) so the integration serves the
 * fixed vite config. Requires `npx playwright install chromium`.
 *
 * Run via `mise run dev-smoke`.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';
import process from 'node:process';

const PORT = 4321;

function log(ok, msg) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
}

function resolveLocalAstro(cwd) {
  const require = createRequire(join(cwd, 'noop.js'));
  const pkgPath = require.resolve('astro/package.json');
  const bin = JSON.parse(readFileSync(pkgPath, 'utf8')).bin;
  const rel = typeof bin === 'string' ? bin : bin?.astro;
  if (!rel) throw new Error('astro package declares no "astro" bin');
  return join(dirname(pkgPath), rel);
}

async function waitForServer(url, timeoutMs = 60_000) {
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

async function main() {
  const cwd = process.cwd();
  const astroBin = resolveLocalAstro(cwd);

  // Boot astro dev. astro auto-increments the port when one is taken, so we
  // parse the actual "Local http://localhost:PORT/" line from its stdout rather
  // than assuming PORT — otherwise we might drive a stale, unrelated server.
  // Pin NODE_ENV=development: the use-sync-external-store shim and Vite's serve
  // behavior both branch on NODE_ENV. If astro dev booted in production mode the
  // CJS code path this gate targets wouldn't trigger, so the test could pass
  // vacuously. Force the exact dev conditions the bug lives in.
  const server = spawn(process.execPath, [astroBin, 'dev', '--port', String(PORT), '--host', 'localhost'], {
    cwd,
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

  let browser;
  let failures = 0;
  const fail = (msg) => {
    failures++;
    log(false, msg);
  };
  const pass = (msg) => log(true, msg);

  // Wait for astro to announce its actual URL (parsed above), then confirm it
  // answers. Falls back to the default port if the banner is never seen.
  async function waitForBanner(timeoutMs = 90_000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (base) return base;
      await new Promise((r) => setTimeout(r, 200));
    }
    return null;
  }

  try {
    const announced = await waitForBanner(90_000);
    const target = announced ?? `http://localhost:${PORT}`;
    const up = await waitForServer(target, 90_000);
    if (!up) {
      fail('astro dev did not become ready within 90s');
      throw new Error('server not ready');
    }
    const PAGE = `${target}/features`;

    const { chromium } = await import('playwright');
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    const consoleErrors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => consoleErrors.push(String(e?.message ?? e)));

    // `domcontentloaded` (not `networkidle`): a Vite dev server streams optimizer
    // requests, so the network never truly idles and `networkidle` is inherently
    // racy. Synchronization instead happens on the concrete post-hydration
    // selectors asserted below (recharts <svg>, Quiz <button>, mermaid <svg>).
    await page.goto(PAGE, { waitUntil: 'domcontentloaded', timeout: 60_000 });

    // Nudge viewport-gated islands/diagrams into view so their client:visible
    // mount fires. No fixed post-scroll wait — the waitForSelector assertions
    // below block until the actual hydrated DOM appears.
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });

    // Assertion 1: no use-sync-external-store / module-is-not-defined console error.
    const offending = consoleErrors.filter(
      (t) => /use-sync-external-store/i.test(t) || /module is not defined/i.test(t),
    );
    if (offending.length === 0) pass('no use-sync-external-store / "module is not defined" console error');
    else fail(`offending console errors:\n    ${offending.join('\n    ')}`);

    // Assertion 2a: Chart island hydrated (Recharts surface only exists client-side).
    const chartSvg = await page
      .waitForSelector('svg.recharts-surface', { timeout: 15_000, state: 'attached' })
      .catch(() => null);
    if (chartSvg) pass('<Chart> island hydrated (recharts <svg> present)');
    else fail('<Chart> island did NOT hydrate (no svg.recharts-surface)');

    // Assertion 2b: Quiz island hydrated (interactive button only after client mount).
    const quizBtn = await page
      .waitForSelector('[data-diffbook-island="Quiz"] button, [data-diffbook-island="SingleChoiceQuestion"] button', {
        timeout: 15_000,
        state: 'attached',
      })
      .catch(() => null);
    if (quizBtn) pass('<Quiz>/<SingleChoiceQuestion> island hydrated (interactive button present)');
    else fail('<Quiz> island did NOT hydrate (no interactive button in island container)');

    // Assertion 3: mermaid fence rendered as <svg>. The mermaid-init script
    // renders lazily once the [data-mermaid-code] container is in view, so bring
    // it into view first, then wait on the concrete rendered <svg> (no fixed
    // sleep — the render can trail the dev optimizer's dynamic mermaid import).
    await page
      .locator('[data-mermaid-code]')
      .first()
      .scrollIntoViewIfNeeded({ timeout: 10_000 })
      .catch(() => {});
    const mermaidSvg = await page
      .waitForSelector('[data-mermaid-code][data-mermaid-rendered="true"] svg', { timeout: 30_000, state: 'attached' })
      .catch(() => null);
    if (mermaidSvg) pass('mermaid fence rendered as <svg> (CLO-15)');
    else fail('mermaid fence did NOT render as <svg> (still raw text) — investigate mermaid path (Phase 3)');
  } catch (e) {
    fail(`smoke run threw: ${e?.message ?? e}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    // Await the child's exit so astro/vite fully releases the port before we
    // return — otherwise a back-to-back local run can hit the just-vacated port
    // mid-teardown and auto-increment onto a stale server.
    if (server.exitCode === null) {
      server.kill('SIGTERM');
      await once(server, 'exit').catch(() => {});
    }
  }

  if (failures > 0) {
    console.error(`\ndev-smoke: ${failures} assertion(s) failed`);
    process.exit(1);
  }
  console.log('\ndev-smoke: all assertions passed');
  process.exit(0);
}

main();
