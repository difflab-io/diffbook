import { spawn } from 'node:child_process';
import { Args, Command } from '@effect/cli';
import { NodeContext, NodeRuntime } from '@effect/platform-node';
import { Console, Effect } from 'effect';
import { init } from './commands/init.js';
import { exportCmd } from './commands/export.js';

const VERSION = '0.1.0';

/** Thin proxy: run the project's local `astro` with the given subcommand + args. */
function runAstro(sub: string, extra: readonly string[]): Effect.Effect<void, Error> {
  return Effect.async<void, Error>((resume) => {
    const child = spawn('npx', ['astro', sub, ...extra], { stdio: 'inherit' });
    child.on('error', (e) => resume(Effect.fail(e)));
    child.on('close', (code) =>
      code === 0 ? resume(Effect.void) : resume(Effect.fail(new Error(`astro ${sub} exited ${code ?? 'null'}`))),
    );
  });
}

const passthrough = Args.text({ name: 'args' }).pipe(Args.repeated);

const dev = Command.make('dev', { args: passthrough }, ({ args }) =>
  Effect.gen(function* () {
    yield* Console.log('diffbook: starting astro dev...');
    yield* runAstro('dev', args);
  }),
);

const build = Command.make('build', { args: passthrough }, ({ args }) =>
  Effect.gen(function* () {
    yield* Console.log('diffbook: running astro build...');
    yield* runAstro('build', args);
  }),
);

const cli = Command.make('diffbook').pipe(Command.withSubcommands([init, exportCmd, dev, build]));

const run = Command.run(cli, { name: 'diffbook', version: VERSION });

run(process.argv).pipe(Effect.provide(NodeContext.layer), NodeRuntime.runMain);
