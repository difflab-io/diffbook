// scripts/copy-app.mjs — bundle diffbook-core's built app assets into the CLI
// publish set (apps/diffbook/dist/app), so the published `diffbook` package
// ships the engine's static templates alongside the compiled command code.
// (research/cli-distribution.md S7 — "the app is built into dist/app … the same
// way VitePress ships a pre-built client/".)
import { cp, mkdir, access } from "node:fs/promises";
import { constants } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");

// Source: diffbook-core's app directory (Astro templates — .astro, .ts, .css).
const CORE_APP = resolve(repoRoot, "libs/core/app");
// Dest: the CLI package's publish set.
const CLI_APP = resolve(repoRoot, "apps/diffbook/dist/app");

async function exists(p) {
  try {
    await access(p, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!(await exists(CORE_APP))) {
    // diffbook-core's app dir may not exist if the layout hasn't been built yet.
    // The CLI resolves diffbook-core/app/* at runtime via package exports, so
    // skip copying rather than fail.
    console.warn(
      `[copy-app] ${CORE_APP} not found — skipping (CLI will resolve diffbook-core/app/* at runtime).`,
    );
    return;
  }
  await mkdir(dirname(CLI_APP), { recursive: true });
  await cp(CORE_APP, CLI_APP, { recursive: true });
  console.log(`[copy-app] copied ${CORE_APP} → ${CLI_APP}`);
}

main().catch((err) => {
  console.error("[copy-app] failed:", err);
  process.exit(1);
});
