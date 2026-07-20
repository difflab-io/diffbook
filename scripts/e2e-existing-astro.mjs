// scripts/e2e-existing-astro.mjs
/**
 * E2E scenario A — add-to-existing-Astro.
 *
 * Builds a MINIMAL bare Astro project from scratch (package.json + astro.config.mjs),
 * adds the astro-diffbook integration pointing at a book/ content root, installs the
 * locally-packed astro-diffbook (diffbook-ui forced via overrides), drops the shared
 * kitchen-sink fixture + manim scene, boots `astro dev`, and asserts every component +
 * the manim animation renders headless.
 *
 * This proves the integration works when a user ALREADY has an Astro app and just adds
 * `diffbook({...})` to astro.config.mjs — no CLI scaffold involved.
 */
import { join } from 'node:path';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import process from 'node:process';
import { packLocalPackages, installFixtures, driveAndAssert, withTempDir, run } from './e2e-lib.mjs';

const PORT = 4342;

/** Use tarballs passed by the runner, else pack once into a persistent temp dir. */
function resolveTarballs() {
  if (process.argv[2] && process.argv[3] && process.argv[4]) {
    return { 'diffbook-ui': process.argv[2], 'astro-diffbook': process.argv[3], diffbook: process.argv[4] };
  }
  const packDir = mkdtempSync(join(tmpdir(), 'diffbook-e2e-pack-'));
  return packLocalPackages(packDir);
}

// A minimal, valid Astro consumer that adds the diffbook integration. astro-diffbook
// bundles @astrojs/mdx + @astrojs/react, so the consumer only needs astro + react(+dom)
// + pagefind. `astro-diffbook` and `diffbook-ui` are injected as packed tarballs by main().
function consumerPackageJson(astroDiffbookTarball, diffbookTarball) {
  return {
    name: 'e2e-existing-astro',
    version: '0.0.0',
    private: true,
    type: 'module',
    scripts: { dev: 'astro dev', build: 'astro build && pagefind --site dist' },
    dependencies: {
      astro: '^5.0.0',
      'astro-diffbook': astroDiffbookTarball,
      // The diffbook CLI is installed so the e2e can boot via the REAL `diffbook dev`
      // command (and smoke `diffbook build`), matching the `npx diffbook dev` user path.
      diffbook: diffbookTarball,
      pagefind: '^1.1.0',
      react: '^19.0.0',
      'react-dom': '^19.0.0',
    },
  };
}

const ASTRO_CONFIG = `import { defineConfig } from 'astro/config';
import diffbook from 'astro-diffbook';

export default defineConfig({
  integrations: [diffbook({ title: 'E2E Existing Astro', contentPath: './book', theme: 'default' })],
});
`;

const BOOK_INDEX = `---
title: Home
---

# E2E Existing Astro

This bare Astro project added the diffbook integration.
`;

async function main() {
  const tarballs = resolveTarballs();

  const failures = await withTempDir('diffbook-e2e-existing-', async (consumerDir) => {
    // Bare Astro project: package.json, astro.config.mjs, book/index.md.
    writeFileSync(
      join(consumerDir, 'package.json'),
      JSON.stringify(
        {
          ...consumerPackageJson(tarballs['astro-diffbook'], tarballs['diffbook']),
          overrides: { 'diffbook-ui': tarballs['diffbook-ui'] },
        },
        null,
        2,
      ),
    );
    writeFileSync(join(consumerDir, 'astro.config.mjs'), ASTRO_CONFIG);
    mkdirSync(join(consumerDir, 'book'), { recursive: true });
    writeFileSync(join(consumerDir, 'book', 'index.md'), BOOK_INDEX);

    installFixtures(consumerDir);
    run('npm', ['install', '--no-audit', '--no-fund'], { cwd: consumerDir });

    return driveAndAssert(consumerDir, PORT, '/kitchen-sink', 'existing-astro');
  });

  if (failures > 0) {
    console.error(`\ne2e-existing-astro: ${failures} assertion(s) failed`);
    process.exit(1);
  }
  console.log('\ne2e-existing-astro: all assertions passed');
  process.exit(0);
}

main();
