// scripts/e2e.mjs
/**
 * E2E runner: pack the local packages ONCE, then run both install-path scenarios
 * (CLI scaffold + add-to-existing-Astro) as child processes, passing the tarball paths.
 * Exits non-zero if either scenario fails.
 *
 * Run via `mise run e2e` (which depends on `build`, so the CLI bin + package dists exist).
 * Requires `pnpm exec playwright install chromium` beforehand (CI installs it).
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import process from 'node:process';
import { packLocalPackages } from './e2e-lib.mjs';

function runScenario(script, tarballs) {
  const r = spawnSync(
    process.execPath,
    [join('scripts', script), tarballs['diffbook-ui'], tarballs['astro-diffbook'], tarballs['diffbook']],
    {
      stdio: 'inherit',
    },
  );
  return r.status ?? 1;
}

function main() {
  const packDir = mkdtempSync(join(tmpdir(), 'diffbook-e2e-pack-'));
  const tarballs = packLocalPackages(packDir);

  let failed = 0;
  console.log('\n=== E2E scenario: CLI scaffold ===');
  failed += runScenario('e2e-cli-scaffold.mjs', tarballs) === 0 ? 0 : 1;
  console.log('\n=== E2E scenario: add-to-existing-Astro ===');
  failed += runScenario('e2e-existing-astro.mjs', tarballs) === 0 ? 0 : 1;

  if (failed > 0) {
    console.error(`\ne2e: ${failed} scenario(s) failed`);
    process.exit(1);
  }
  console.log('\ne2e: both scenarios passed');
  process.exit(0);
}

main();
