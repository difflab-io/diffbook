import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { Args, Command } from '@effect/cli';
import { Console, Effect } from 'effect';

/**
 * Resolve the JS entry of the project's LOCALLY-installed astro CLI (its
 * `bin.astro`) starting from `cwd`. Throws if astro isn't installed there.
 *
 * We deliberately do NOT shell out to `npx astro`: when no local astro exists,
 * npx silently downloads the latest astro from the registry (e.g. 7.x) and runs
 * that against astro-diffbook, which pins `astro@^5`. The version mismatch then
 * crashes deep inside Vite with a baffling `Cannot find module 'astro/app'`.
 * Running the local astro directly guarantees the pinned version, and a missing
 * install turns into a clear, actionable error instead of a wrong-version boot.
 */
export function resolveLocalAstro(cwd: string): string {
  const require = createRequire(join(cwd, 'noop.js'));
  const pkgPath = require.resolve('astro/package.json');
  const bin = (JSON.parse(readFileSync(pkgPath, 'utf8')) as { bin?: string | Record<string, string> }).bin;
  const rel = typeof bin === 'string' ? bin : bin?.astro;
  if (!rel) throw new Error('the installed astro package declares no "astro" bin entry');
  return join(dirname(pkgPath), rel);
}

/** Thin proxy: run the project's local `astro` with the given subcommand + args. */
function runAstro(sub: string, extra: readonly string[]): Effect.Effect<void, Error> {
  return Effect.suspend(() => {
    let astroBin: string;
    try {
      astroBin = resolveLocalAstro(process.cwd());
    } catch (e) {
      return Effect.fail(
        new Error(
          'diffbook: no local astro install found in this directory.\n' +
            '  Run this from the folder that holds your astro.config.mjs, and\n' +
            '  install dependencies first (`npm install`). To scaffold a new\n' +
            '  site here instead, run `diffbook init`.',
          { cause: e },
        ),
      );
    }
    return Effect.async<void, Error>((resume) => {
      const child = spawn(process.execPath, [astroBin, sub, ...extra], { stdio: 'inherit' });
      child.on('error', (e) => resume(Effect.fail(e)));
      child.on('close', (code) =>
        code === 0 ? resume(Effect.void) : resume(Effect.fail(new Error(`astro ${sub} exited ${code ?? 'null'}`))),
      );
    });
  });
}

const passthrough = Args.text({ name: 'args' }).pipe(Args.repeated);

export const dev = Command.make('dev', { args: passthrough }, ({ args }) =>
  Effect.gen(function* () {
    yield* Console.log('diffbook: starting astro dev...');
    yield* runAstro('dev', args);
  }),
);

export const build = Command.make('build', { args: passthrough }, ({ args }) =>
  Effect.gen(function* () {
    yield* Console.log('diffbook: running astro build...');
    yield* runAstro('build', args);
  }),
);
