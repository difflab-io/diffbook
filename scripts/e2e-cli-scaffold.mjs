// scripts/e2e-cli-scaffold.mjs
/**
 * E2E scenario B — CLI scaffold.
 *
 * Scaffolds a fresh book via the BUILT `diffbook` CLI, installs the locally-packed
 * astro-diffbook (with diffbook-ui forced via npm overrides), drops the kitchen-sink
 * fixture + manim scene, boots `astro dev`, and asserts every component + the manim
 * animation renders headless.
 *
 * Usage: node scripts/e2e-cli-scaffold.mjs <diffbook-ui.tgz> <astro-diffbook.tgz>
 * The runner (scripts/e2e.mjs) passes the tarball paths so packing happens once. If no
 * args are given, this script packs its own tarballs (standalone run).
 */
import { join } from 'node:path';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import process from 'node:process';
import { REPO_ROOT, packLocalPackages, installFixtures, driveAndAssert, withTempDir, run } from './e2e-lib.mjs';

const PORT = 4341;

/** Use tarballs passed by the runner, else pack once into a persistent temp dir. */
function resolveTarballs() {
  if (process.argv[2] && process.argv[3] && process.argv[4]) {
    return { 'diffbook-ui': process.argv[2], 'astro-diffbook': process.argv[3], diffbook: process.argv[4] };
  }
  const packDir = mkdtempSync(join(tmpdir(), 'diffbook-e2e-pack-'));
  return packLocalPackages(packDir);
}

async function main() {
  const tarballs = resolveTarballs();

  const failures = await withTempDir('diffbook-e2e-cli-', async (consumerDir) => {
    // Scaffold via the BUILT CLI (requires `mise run build`, which the e2e task depends on).
    const cliBin = join(REPO_ROOT, 'packages', 'diffbook', 'bin', 'diffbook.js');
    run(process.execPath, [cliBin, 'init', '--yes', '--title', 'E2E CLI', '--theme', 'default'], {
      cwd: consumerDir,
    });

    // Point astro-diffbook + the diffbook CLI at the packed tarballs; force packed
    // diffbook-ui via overrides (same mechanism as consumer-smoke.mjs's CONSUMER_SMOKE_UI
    // path). Pinning `diffbook` to the local tarball means the e2e boots via the WORKING-TREE
    // CLI (`diffbook dev`/`build`), not the published one that `diffbook init` writes.
    const pkgPath = join(consumerDir, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    pkg.dependencies['astro-diffbook'] = tarballs['astro-diffbook'];
    pkg.dependencies['diffbook'] = tarballs['diffbook'];
    pkg.overrides = { ...pkg.overrides, 'diffbook-ui': tarballs['diffbook-ui'], diffbook: tarballs['diffbook'] };
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

    installFixtures(consumerDir);
    run('npm', ['install', '--no-audit', '--no-fund'], { cwd: consumerDir });

    return driveAndAssert(consumerDir, PORT, '/kitchen-sink', 'CLI scaffold');
  });

  if (failures > 0) {
    console.error(`\ne2e-cli-scaffold: ${failures} assertion(s) failed`);
    process.exit(1);
  }
  console.log('\ne2e-cli-scaffold: all assertions passed');
  process.exit(0);
}

main();
