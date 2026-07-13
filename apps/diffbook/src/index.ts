import { Command } from '@effect/cli';
import { NodeContext, NodeRuntime } from '@effect/platform-node';
import { Effect } from 'effect';
import { build } from './commands/build.js';
import { dev } from './commands/dev.js';
import { exportCmd } from './commands/export.js';
import { init } from './commands/init.js';
import { version } from './version.js';

// Root command with the four subcommands (effect-patterns.md S1 Command.withSubcommands).
const cli = Command.make('diffbook').pipe(Command.withSubcommands([init, dev, build, exportCmd]));

// Command.run returns (argv) => Effect<void, E | ValidationError, R | CliApp.Environment>.
const run = Command.run(cli, {
  name: 'diffbook',
  version,
});

// Bootstrap: provide the all-in-one Node layer (FileSystem, Path, Terminal, Prompt.Environment)
// and hand the program to NodeRuntime.runMain (effect-patterns.md S1 bootstrap, verbatim shape).
run(process.argv).pipe(Effect.provide(NodeContext.layer), NodeRuntime.runMain);
