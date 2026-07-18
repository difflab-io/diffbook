import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { Args, Command, Options } from '@effect/cli';
import { FileSystem, Path } from '@effect/platform';
import { Console, Effect } from 'effect';
import { ExportError } from '../errors.js';

// The override slots astro-diffbook resolves from `.diffbook/components/<Name>.tsx`.
// Kept in sync with astro-diffbook's SLOTS (the diffbook CLI has no dep on it).
export const SLOT_COMPONENTS = ['Sidebar', 'Navbar', 'Hero', 'Card', 'OnThisPage', 'CodeBlock', 'Search'] as const;

// Export targets a user can select. `app` = routes + DocsLayout (resolved from
// `.diffbook/app/`); `components` = the override-slot React components.
export const TARGETS = ['app', 'components'] as const;
type Target = (typeof TARGETS)[number];

/** Source package roots for export (injectable so tests can point at fixtures). */
export interface ExportRoots {
  readonly astroDiffbookRoot: string;
  readonly diffbookUiRoot: string;
}

/** Locate an installed package's root dir (the dir holding its package.json) from cwd. */
function packageRoot(name: string, cwd: string): Effect.Effect<string, ExportError> {
  return Effect.try({
    try: () => dirname(createRequire(join(cwd, 'noop.js')).resolve(`${name}/package.json`)),
    catch: (cause) =>
      new ExportError({
        message: `Cannot resolve "${name}". Install it (e.g. \`npm i ${name}\`) before exporting.`,
        cause,
      }),
  });
}

/** Copy `src` → `dest`, skipping existing files unless `force`. Returns copied paths (cwd-relative). */
function copyFile(
  fs: FileSystem.FileSystem,
  src: string,
  dest: string,
  cwd: string,
  force: boolean,
): Effect.Effect<string[], ExportError> {
  return Effect.gen(function* () {
    const exists = yield* fs.exists(dest).pipe(Effect.orElseSucceed(() => false));
    if (exists && !force) {
      yield* Console.log(`  skip (exists): ${relative(cwd, dest)}`);
      return [];
    }
    yield* fs
      .makeDirectory(dirname(dest), { recursive: true })
      .pipe(Effect.mapError((cause) => new ExportError({ message: `Failed to create ${dirname(dest)}`, cause })));
    yield* fs
      .copyFile(src, dest)
      .pipe(Effect.mapError((cause) => new ExportError({ message: `Failed to copy ${src}`, cause })));
    yield* Console.log(`  ${relative(cwd, dest)}`);
    return [relative(cwd, dest)];
  });
}

/** Recursively collect file paths under `dir`. */
function walk(fs: FileSystem.FileSystem, dir: string): Effect.Effect<string[], ExportError> {
  return Effect.gen(function* () {
    const entries = yield* fs
      .readDirectory(dir)
      .pipe(Effect.mapError((cause) => new ExportError({ message: `Cannot read ${dir}`, cause })));
    const out: string[] = [];
    for (const name of entries) {
      const full = join(dir, name);
      const stat = yield* fs
        .stat(full)
        .pipe(Effect.mapError((cause) => new ExportError({ message: `Cannot stat ${full}`, cause })));
      if (stat.type === 'Directory') out.push(...(yield* walk(fs, full)));
      else out.push(full);
    }
    return out;
  });
}

/** Export astro-diffbook's shipped `src/app` (routes + DocsLayout) into `.diffbook/app`. */
function exportApp(
  fs: FileSystem.FileSystem,
  cwd: string,
  root: string,
  force: boolean,
): Effect.Effect<string[], ExportError> {
  return Effect.gen(function* () {
    const srcApp = resolve(root, 'src', 'app');
    const destApp = resolve(cwd, '.diffbook', 'app');
    const files = yield* walk(fs, srcApp);
    const copied: string[] = [];
    for (const file of files) {
      const dest = join(destApp, relative(srcApp, file));
      copied.push(...(yield* copyFile(fs, file, dest, cwd, force)));
    }
    return copied;
  });
}

/** Export diffbook-ui's override-slot components into `.diffbook/components`. */
function exportComponents(
  fs: FileSystem.FileSystem,
  cwd: string,
  root: string,
  force: boolean,
): Effect.Effect<string[], ExportError> {
  return Effect.gen(function* () {
    const srcComponents = resolve(root, 'src', 'components');
    const destComponents = resolve(cwd, '.diffbook', 'components');
    const copied: string[] = [];
    for (const name of SLOT_COMPONENTS) {
      const src = join(srcComponents, `${name}.tsx`);
      const exists = yield* fs.exists(src).pipe(Effect.orElseSucceed(() => false));
      if (!exists) {
        yield* Console.log(`  skip (not shipped): ${name}.tsx`);
        continue;
      }
      copied.push(...(yield* copyFile(fs, src, join(destComponents, `${name}.tsx`), cwd, force)));
    }
    return copied;
  });
}

/**
 * Core export routine, decoupled from package resolution so it's directly testable.
 * Copies the selected targets from the given package roots into `.diffbook/`.
 */
export function runExport(
  fs: FileSystem.FileSystem,
  cwd: string,
  roots: ExportRoots,
  selected: readonly Target[],
  force: boolean,
): Effect.Effect<string[], ExportError> {
  return Effect.gen(function* () {
    const copied: string[] = [];
    for (const target of selected) {
      yield* Console.log(`${target}:`);
      copied.push(
        ...(yield* target === 'app'
          ? exportApp(fs, cwd, roots.astroDiffbookRoot, force)
          : exportComponents(fs, cwd, roots.diffbookUiRoot, force)),
      );
    }
    return copied;
  });
}

const forceOption = Options.boolean('force').pipe(
  Options.withAlias('f'),
  Options.withDescription('Overwrite files that already exist in .diffbook/.'),
);

const targetArgs = Args.choice(
  TARGETS.map((t) => [t, t] as const),
  { name: 'targets' },
).pipe(Args.repeated);

export const exportCmd = Command.make('export', { force: forceOption, targets: targetArgs }, ({ force, targets }) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const cwd = path.resolve('.');

    const selected: readonly Target[] = targets.length > 0 ? targets : TARGETS;

    // Resolve source package roots from the user's project (they install these).
    const astroDiffbookRoot = yield* packageRoot('astro-diffbook', cwd);
    const diffbookUiRoot = yield* packageRoot('diffbook-ui', cwd);

    yield* Console.log(`diffbook: exporting [${selected.join(', ')}] into .diffbook/`);
    const copied = yield* runExport(fs, cwd, { astroDiffbookRoot, diffbookUiRoot }, selected, force);

    if (copied.length === 0) {
      yield* Console.log('diffbook: nothing exported (files already exist — pass --force to overwrite).');
    } else {
      yield* Console.log(
        `diffbook: exported ${copied.length} file(s). Edit them under .diffbook/ to override the shipped defaults.`,
      );
    }
  }),
);
