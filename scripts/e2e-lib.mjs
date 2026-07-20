// scripts/e2e-lib.mjs
/**
 * Shared E2E harness for diffbook's two install paths.
 *
 * Extends the consumer-smoke.mjs pattern: pack the local packages, install them into a
 * throwaway consumer, boot `astro dev` from the consumer, and drive it in headless
 * Chromium — asserting EVERY MDX content component renders AND a real manim-web
 * animation actually mounts (canvas + player control bar).
 *
 * This module exports building blocks; the two scenario scripts
 * (e2e-cli-scaffold.mjs, e2e-existing-astro.mjs) compose them.
 */
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import process from 'node:process';

export const REPO_ROOT = process.cwd();
export const FIXTURE_DIR = join(REPO_ROOT, 'test', 'e2e', 'fixtures');

export function log(ok, msg) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
}

export function run(cmd, args, opts) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} exited ${r.status}`);
}

/**
 * `pnpm pack` each workspace package into `outDir` and return absolute tarball paths.
 * Mirrors the local-pack fallback documented in consumer-smoke.mjs.
 */
export function packLocalPackages(outDir) {
  mkdirSync(outDir, { recursive: true });
  const packages = {
    'diffbook-ui': join(REPO_ROOT, 'packages', 'diffbook-ui'),
    'astro-diffbook': join(REPO_ROOT, 'packages', 'astro-diffbook'),
    diffbook: join(REPO_ROOT, 'packages', 'diffbook'),
  };
  const tarballs = {};
  for (const [name, dir] of Object.entries(packages)) {
    // `pnpm pack --pack-destination` writes <name>-<version>.tgz and prints the path.
    const r = spawnSync('pnpm', ['pack', '--pack-destination', outDir], {
      cwd: dir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    if (r.status !== 0) throw new Error(`pnpm pack failed for ${name}`);
    // The last non-empty stdout line is the tarball path.
    const printed = r.stdout.trim().split('\n').filter(Boolean).pop().trim();
    const tarball = printed.startsWith('/') ? printed : join(outDir, printed.split('/').pop());
    tarballs[name] = tarball;
    console.log(`[pack] ${name} -> ${tarball}`);
  }
  return tarballs;
}

/** Resolve the consumer's local astro bin (copied from the smoke scripts). */
export function resolveLocalAstro(cwd) {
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

/**
 * Boot `astro dev` in `consumerDir`, parse the announced URL, and wait until it answers.
 * Returns `{ server, base }`. Caller must kill `server` in a finally block.
 */
export async function bootAstroDev(consumerDir, port) {
  const astroBin = resolveLocalAstro(consumerDir);
  const server = spawn(process.execPath, [astroBin, 'dev', '--port', String(port), '--host', 'localhost'], {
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
  while (!base && Date.now() < deadline) await new Promise((r) => setTimeout(r, 200));
  const target = base ?? `http://localhost:${port}`;
  const up = await waitForServer(target, 90_000);
  if (!up) throw new Error('astro dev did not become ready within 90s');
  return { server, base: target };
}

export async function killServer(server) {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await once(server, 'exit').catch(() => {});
  }
}

/**
 * Launch headless Chromium with software-WebGL (SwiftShader) so manim-web's three.js
 * renderer initializes without a GPU. This is the R1 mitigation.
 */
export async function launchBrowserWithWebGL() {
  const { chromium } = await import('playwright');
  return chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--enable-webgl',
    ],
  });
}

/** Scroll the page so every viewport-gated island/diagram mounts. */
export async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
}

/**
 * Assert every MDX content component on the kitchen-sink fixture rendered.
 * Returns the number of failed assertions. `record(ok, msg)` is the caller's logger.
 */
export async function assertAllComponents(page, record) {
  const attached = { timeout: 25_000, state: 'attached' };
  const checks = [
    ['<Chart> recharts <svg>', 'svg.recharts-surface'],
    ['<Quiz> interactive button', '[data-diffbook-island="Quiz"] button'],
    ['<SingleChoiceQuestion> button', '[data-diffbook-island="SingleChoiceQuestion"] button'],
    ['<MultipleChoiceQuestion> button', '[data-diffbook-island="MultipleChoiceQuestion"] button'],
    ['<NumericQuestion> input', '[data-diffbook-island="NumericQuestion"] input'],
    ['<YouTube> lite-youtube facade', '[data-diffbook-island="YouTube"] lite-youtube[videoid]'],
    ['<CodeBlockCopy> shiki <pre>', '[data-diffbook-island="CodeBlockCopy"] pre.shiki'],
    ['<MultiFileCodeBlock> shiki <pre>', '[data-diffbook-island="MultiFileCodeBlock"] pre.shiki'],
    ['<LanguageTabsCodeBlock> shiki <pre>', '[data-diffbook-island="LanguageTabsCodeBlock"] pre.shiki'],
    ['mermaid fence rendered <svg>', '[data-mermaid-code][data-mermaid-rendered="true"] svg'],
    ['<Notice> alert', '[data-slot="alert"][role="alert"]'],
    ['<QA> details/summary', 'details > summary'],
    ['<Figure> img', 'figure img[alt="System diagram"]'],
    // Scope to the Bookmark card's distinguishing markup: it's the only anchor that is a
    // not-prose card (class~="not-prose") opening in a new tab with rel="noopener noreferrer".
    // The URL is also bookmark-only (absent from the prose), so a plain markdown link can't
    // satisfy this even if <Bookmark> rendered nothing.
    [
      '<Bookmark> link card',
      'a[href="https://diffbook.dev/e2e-bookmark"][rel="noopener noreferrer"][class~="not-prose"]',
    ],
  ];
  let fails = 0;
  for (const [name, selector] of checks) {
    // Bring the target into view first (islands are client:visible-gated).
    await page
      .locator(selector)
      .first()
      .scrollIntoViewIfNeeded({ timeout: 8_000 })
      .catch(() => {});
    const el = await page.waitForSelector(selector, attached).catch(() => null);
    if (el) record(true, `component: ${name}`);
    else {
      fails++;
      record(false, `component MISSING: ${name} (selector ${selector})`);
    }
  }
  return fails;
}

/**
 * Matches a genuine WebGL/manim init failure in a console message. Deliberately narrow so
 * incidental log noise (e.g. a message that merely contains the word "three") can't trip a
 * hard-fail: only real GL-context failures or three.js/THREE.* init errors count.
 */
const WEBGL_INIT_ERROR = /\bwebgl2?\b|swiftshader|gl context|\bthree\.?js\b|THREE\./i;

/**
 * Assert the manim animation actually mounted. Primary signal: a <canvas> appears inside
 * the Manim island AND a control-bar <button> mounts (the Player's control bar).
 *
 * CI is strict: SwiftShader is enabled there, so the canvas MUST mount — a missing canvas
 * hard-fails (non-zero) rather than falling back, so a real manim regression can't produce a
 * vacuous green run. Locally (no `process.env.CI`) the soft fallback remains for machines
 * without headless GL, but it logs loudly that it fell back. Either way, if the island shows
 * its error box we hard-fail.
 */
export async function assertManim(page, record, consoleErrors) {
  const island = '[data-diffbook-island="Manim"]';
  await page
    .locator(island)
    .first()
    .scrollIntoViewIfNeeded({ timeout: 10_000 })
    .catch(() => {});

  // Hard fail if the island rendered its error box.
  const errored = await page
    .waitForSelector(`${island} .text-destructive`, { timeout: 3_000, state: 'attached' })
    .catch(() => null);
  if (errored) {
    const msg = await errored.textContent().catch(() => '');
    record(false, `manim island ERRORED: ${String(msg).trim()}`);
    return 1;
  }

  const canvas = await page
    .waitForSelector(`${island} canvas`, { timeout: 30_000, state: 'attached' })
    .catch(() => null);
  if (canvas) {
    record(true, 'manim: <canvas> mounted inside the Manim island');
    const controlBtn = await page
      .waitForSelector(`${island} button`, { timeout: 15_000, state: 'attached' })
      .catch(() => null);
    if (controlBtn) record(true, 'manim: player control bar mounted (button present)');
    else record(true, 'manim: canvas present (control bar not detected — non-fatal)');
    return 0;
  }

  // No canvas mounted. In CI this is always a failure — SwiftShader guarantees the canvas
  // should render, so a missing one means a real manim regression, never a GL gap.
  if (process.env.CI) {
    const gl = consoleErrors.filter((t) => WEBGL_INIT_ERROR.test(t));
    record(
      false,
      `manim: no <canvas> mounted in CI — hard fail (SwiftShader should render it; not falling back)${
        gl.length ? `. WebGL errors: ${gl.join(' | ')}` : ''
      }`,
    );
    return 1;
  }

  // Local fallback: distinguish "GL unavailable in headless" from a real failure. A genuine
  // WebGL/three.js init error still hard-fails; otherwise pass but log loudly that we fell back.
  const glError = consoleErrors.some((t) => WEBGL_INIT_ERROR.test(t));
  record(
    !glError,
    glError
      ? `manim: no canvas AND WebGL console error seen (headless GL unavailable — R1). Errors: ${consoleErrors
          .filter((t) => WEBGL_INIT_ERROR.test(t))
          .join(' | ')}`
      : 'manim: FELL BACK — no canvas but island mounted without error (headless GL likely unavailable locally — non-fatal, R1). This soft-pass is DISABLED in CI.',
  );
  return glError ? 1 : 0;
}

/**
 * Copy the shared fixtures into a scaffolded consumer:
 *   - kitchen-sink.mdx  -> <consumer>/book/kitchen-sink.mdx
 *   - e2e-square-to-circle.ts -> <consumer>/book/.assets/e2e-square-to-circle.ts
 */
export function installFixtures(consumerDir) {
  const bookDir = join(consumerDir, 'book');
  const assetsDir = join(bookDir, '.assets');
  mkdirSync(assetsDir, { recursive: true });
  copyFileSync(join(FIXTURE_DIR, 'kitchen-sink.mdx'), join(bookDir, 'kitchen-sink.mdx'));
  copyFileSync(join(FIXTURE_DIR, 'e2e-square-to-circle.ts'), join(assetsDir, 'e2e-square-to-circle.ts'));
}

/**
 * Make a temp dir, run `fn(dir)`, and best-effort clean it up. Returns fn's result.
 */
export async function withTempDir(prefix, fn) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  try {
    return await fn(dir);
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }
}

/**
 * The full drive-and-assert routine shared by both scenarios: boot dev, open the fixture
 * page, scroll, assert all components + manim, tear down. Returns the failure count.
 * The `label` prefixes every log line so both scenarios' output is distinguishable.
 */
export async function driveAndAssert(consumerDir, port, pagePath, label) {
  let server;
  let browser;
  let failures = 0;
  const record = (ok, msg) => {
    if (!ok) failures++;
    log(ok, `[${label}] ${msg}`);
  };
  try {
    const booted = await bootAstroDev(consumerDir, port);
    server = booted.server;
    const base = booted.base;

    browser = await launchBrowserWithWebGL();
    const page = await browser.newPage();
    const consoleErrors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => consoleErrors.push(String(e?.message ?? e)));

    await page.goto(`${base}${pagePath}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await scrollThrough(page);

    failures += await assertAllComponents(page, record);
    failures += await assertManim(page, record, consoleErrors);
  } catch (e) {
    record(false, `scenario threw: ${e?.message ?? e}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await killServer(server);
  }
  return failures;
}
