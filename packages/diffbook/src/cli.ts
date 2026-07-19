import { Command } from '@effect/cli';
import { NodeContext, NodeRuntime } from '@effect/platform-node';
import { Effect } from 'effect';
import { init } from './commands/init.js';
import { exportCmd } from './commands/export.js';
import { dev, build } from './commands/astro.js';

const VERSION = '0.1.0';

const cli = Command.make('diffbook').pipe(Command.withSubcommands([init, exportCmd, dev, build]));

const run = Command.run(cli, { name: 'diffbook', version: VERSION });

run(process.argv).pipe(Effect.provide(NodeContext.layer), NodeRuntime.runMain);
