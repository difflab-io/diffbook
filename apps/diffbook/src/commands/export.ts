import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { Args, Command } from '@effect/cli';
import { FileSystem } from '@effect/platform';
import { ExportError } from 'diffbook-core/errors';
import { Console, Effect } from 'effect';

const require = createRequire(import.meta.url);

/** Absolute root dir of an installed workspace package, via its package.json entry. */
const pkgRoot = (spec: string): Effect.Effect<string, ExportError> =>
  Effect.try({
    try: () => dirname(require.resolve(`${spec}/package.json`)),
    catch: (e) => new ExportError({ message: `cannot resolve package ${spec}`, cause: e }),
  });

/** Copy a single source file into a target dir, creating the dir on demand. */
const copyInto = (srcFile: string, destDir: string, destName: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const exists = yield* fs
      .exists(srcFile)
      .pipe(Effect.mapError((e) => new ExportError({ message: 'stat failed', cause: e })));
    if (!exists) {
      return yield* Effect.fail(new ExportError({ message: `source not found: ${srcFile}` }));
    }
    // The .diffbook/{components,themes} dir is created HERE, on demand (never by init).
    yield* fs
      .makeDirectory(destDir, { recursive: true })
      .pipe(Effect.mapError((e) => new ExportError({ message: 'mkdir failed', cause: e })));
    const contents = yield* fs
      .readFileString(srcFile, 'utf8')
      .pipe(Effect.mapError((e) => new ExportError({ message: 'read failed', cause: e })));
    yield* fs
      .writeFileString(join(destDir, destName), contents)
      .pipe(Effect.mapError((e) => new ExportError({ message: 'write failed', cause: e })));
  });

const componentArg = Args.text({ name: 'component' });
const component = Command.make('component', { name: componentArg }, ({ name }) =>
  Effect.gen(function* () {
    const cwd = process.cwd();
    const root = yield* pkgRoot('diffbook-svelte');
    const srcFile = resolve(root, 'src', `${name}.svelte`);
    const destDir = resolve(cwd, '.diffbook', 'components');
    yield* copyInto(srcFile, destDir, `${name}.svelte`);
    yield* Console.log(`diffbook: exported component ${name} -> .diffbook/components/${name}.svelte`);
  }),
);

const themeArg = Args.text({ name: 'theme' });
const theme = Command.make('theme', { name: themeArg }, ({ name }) =>
  Effect.gen(function* () {
    const cwd = process.cwd();
    const root = yield* pkgRoot('diffbook-themes');
    const srcFile = resolve(root, 'src', `${name}.css`);
    const destDir = resolve(cwd, '.diffbook', 'themes');
    yield* copyInto(srcFile, destDir, `${name}.css`);
    yield* Console.log(`diffbook: exported theme ${name} -> .diffbook/themes/${name}.css`);
  }),
);

export const exportCmd = Command.make('export').pipe(Command.withSubcommands([component, theme]));
