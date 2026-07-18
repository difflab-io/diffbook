import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FileSystem } from '@effect/platform';
import { NodeContext } from '@effect/platform-node';
import { Effect } from 'effect';
import { describe, expect, it } from 'vitest';
import { runExport, SLOT_COMPONENTS } from '../src/commands/export.js';

// The real shipped app dir (../astro-diffbook/src/app relative to this package).
const HERE = dirname(fileURLToPath(import.meta.url));
const SHIPPED_APP = resolve(HERE, '..', '..', 'astro-diffbook', 'src', 'app');

// Build a fake astro-diffbook + diffbook-ui package layout under a temp dir.
function makeFixture() {
  const root = mkdtempSync(join(tmpdir(), 'diffbook-export-'));
  const astroRoot = join(root, 'astro-diffbook');
  const uiRoot = join(root, 'diffbook-ui');
  const cwd = join(root, 'project');

  const appDir = join(astroRoot, 'src', 'app');
  mkdirSync(join(appDir, 'routes'), { recursive: true });
  mkdirSync(join(appDir, 'layouts'), { recursive: true });
  writeFileSync(join(appDir, 'routes', 'index.astro'), '---\n// index\n---\n');
  writeFileSync(join(appDir, 'routes', '[...slug].astro'), '---\n// slug\n---\n');
  writeFileSync(join(appDir, 'layouts', 'DocsLayout.astro'), '---\n// layout\n---\n');

  const compDir = join(uiRoot, 'src', 'components');
  mkdirSync(compDir, { recursive: true });
  for (const name of SLOT_COMPONENTS) {
    writeFileSync(join(compDir, `${name}.tsx`), `export default function ${name}() { return null; }`);
  }

  mkdirSync(cwd, { recursive: true });
  return { cwd, roots: { astroDiffbookRoot: astroRoot, diffbookUiRoot: uiRoot } };
}

const run = (eff: Effect.Effect<string[], unknown, NodeContext.NodeContext>) =>
  Effect.runPromise(eff.pipe(Effect.provide(NodeContext.layer)) as Effect.Effect<string[]>);

describe('runExport', () => {
  it('copies app routes + layout into .diffbook/app', async () => {
    const { cwd, roots } = makeFixture();
    const copied = await run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        return yield* runExport(fs, cwd, roots, ['app'], false);
      }),
    );
    expect(existsSync(join(cwd, '.diffbook', 'app', 'routes', 'index.astro'))).toBe(true);
    expect(existsSync(join(cwd, '.diffbook', 'app', 'routes', '[...slug].astro'))).toBe(true);
    expect(existsSync(join(cwd, '.diffbook', 'app', 'layouts', 'DocsLayout.astro'))).toBe(true);
    expect(copied.length).toBe(3);
  });

  it('copies all override-slot components into .diffbook/components', async () => {
    const { cwd, roots } = makeFixture();
    const copied = await run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        return yield* runExport(fs, cwd, roots, ['components'], false);
      }),
    );
    for (const name of SLOT_COMPONENTS) {
      expect(existsSync(join(cwd, '.diffbook', 'components', `${name}.tsx`))).toBe(true);
    }
    expect(copied.length).toBe(SLOT_COMPONENTS.length);
  });

  it('skips existing files unless --force', async () => {
    const { cwd, roots } = makeFixture();
    const dest = join(cwd, '.diffbook', 'components', 'Navbar.tsx');
    mkdirSync(join(cwd, '.diffbook', 'components'), { recursive: true });
    writeFileSync(dest, 'CUSTOM');

    const first = await run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        return yield* runExport(fs, cwd, roots, ['components'], false);
      }),
    );
    // Navbar was skipped, so it was not among the copied files and keeps its content.
    expect(first).not.toContain('.diffbook/components/Navbar.tsx');
    expect(readFileSync(dest, 'utf8')).toBe('CUSTOM');

    const forced = await run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        return yield* runExport(fs, cwd, roots, ['components'], true);
      }),
    );
    // With --force, Navbar is overwritten with the shipped default.
    expect(readFileSync(dest, 'utf8')).toContain('export default function Navbar');
    expect(forced.length).toBe(SLOT_COMPONENTS.length);
  });
});

// Recursively collect files under a dir (sync — used against a small fixture tree).
function walkSync(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, name.name);
    if (name.isDirectory()) out.push(...walkSync(full));
    else out.push(full);
  }
  return out;
}

// Extract the specifiers of every `import ... from '<spec>'` and `import '<spec>'` line.
function importSpecifiers(source: string): string[] {
  const specs: string[] = [];
  const re = /\bimport\b[^;'"]*?(?:from\s+)?["']([^"']+)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) !== null) specs.push(m[1]);
  return specs;
}

// Guards the BLOCKING export regression: a shipped app file that imports via a
// deep-relative path OUT of `src/app` (e.g. `../../assets.js`) breaks after export,
// because export copies only `src/app` → `.diffbook/app`, so `../../` then points at
// `.diffbook/*` where the module doesn't exist. The exported app must build, so every
// relative import in the exported files must resolve to a path that still exists post-export.
describe('exported app imports resolve post-export', () => {
  it('no shipped app file escapes app/ via a relative import', () => {
    // Runs against the REAL shipped app dir, not the fixture — that's where the bug lives.
    const files = walkSync(SHIPPED_APP).filter((f) => /\.(astro|ts|tsx)$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    const escapes: string[] = [];
    for (const file of files) {
      for (const spec of importSpecifiers(readFileSync(file, 'utf8'))) {
        if (!spec.startsWith('.')) continue; // bare specifier (e.g. astro-diffbook/runtime) — stable
        // Resolve the relative target and confirm it stays inside the copied app/ tree.
        const target = resolve(dirname(file), spec);
        if (!target.startsWith(SHIPPED_APP)) escapes.push(`${file}: ${spec}`);
      }
    }
    expect(escapes, `relative imports leaving src/app break after export:\n${escapes.join('\n')}`).toEqual([]);
  });

  it('exported files keep the same import specifiers as the source (copy is verbatim)', async () => {
    const { cwd, roots } = makeFixture();
    // Seed the fixture app files with realistic imports: a bare runtime specifier
    // (stable post-export) plus an intra-app relative import (copied alongside).
    const srcApp = join(roots.astroDiffbookRoot, 'src', 'app');
    writeFileSync(
      join(srcApp, 'routes', 'index.astro'),
      '---\nimport { resolveAsset } from "astro-diffbook/runtime";\nimport DocsLayout from "../layouts/DocsLayout.astro";\n---\n',
    );
    await run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        return yield* runExport(fs, cwd, roots, ['app'], false);
      }),
    );
    const exported = readFileSync(join(cwd, '.diffbook', 'app', 'routes', 'index.astro'), 'utf8');
    const specs = importSpecifiers(exported);
    // Bare specifier survives; intra-app relative still points at a copied sibling.
    expect(specs).toContain('astro-diffbook/runtime');
    expect(existsSync(join(cwd, '.diffbook', 'app', 'layouts', 'DocsLayout.astro'))).toBe(true);
    // No relative import escapes the exported app tree.
    const appRoot = join(cwd, '.diffbook', 'app');
    for (const spec of specs) {
      if (!spec.startsWith('.')) continue;
      expect(resolve(join(appRoot, 'routes'), spec).startsWith(appRoot)).toBe(true);
    }
  });
});
