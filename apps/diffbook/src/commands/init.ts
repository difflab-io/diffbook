import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { Command, Prompt } from '@effect/cli';
import { FileSystem } from '@effect/platform';
import { ConfigError } from 'diffbook-core/errors';
import { themeNames } from 'diffbook-themes';
import { Console, Effect } from 'effect';

// Absolute path to the bundled scaffold. init.ts compiles to dist/commands/, so the published
// `template/` dir is two levels up (dist/commands -> dist -> package root -> template).
const TEMPLATE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../template');

// Lines appended to .gitignore so build artifacts + caches are not committed.
const GITIGNORE_LINES = ['', '# diffbook', 'dist/', '.diffbook/.cache/', ''].join('\n');

export const init = Command.make('init', {}, () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const cwd = process.cwd();

    // 1. Interactive prompts (effect-patterns.md S1 Prompt.run wizard route).
    const title = yield* Prompt.run(Prompt.text({ message: 'Site title:', default: 'My Docs' }));
    const theme = yield* Prompt.run(
      Prompt.select({
        message: 'Theme:',
        choices: themeNames.map((name) => ({ title: name, value: name })),
      }),
    );

    // 2. Copy the bundled template tree into cwd (assets-only .diffbook/public -- NO
    //    components/themes; those are export-only, _shared-contract.md S".diffbook/ directory").
    yield* fs
      .copy(TEMPLATE_DIR, cwd)
      .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to copy template', cause: e })));

    // 3. Substitute answers into the copied diffbook.yaml.
    const yamlPath = join(cwd, 'diffbook.yaml');
    const raw = yield* fs
      .readFileString(yamlPath, 'utf8')
      .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to read template yaml', cause: e })));
    const filled = raw.replaceAll('__TITLE__', title).replaceAll('__THEME__', theme);
    yield* fs
      .writeFileString(yamlPath, filled)
      .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to write config', cause: e })));

    // 4. Append diffbook ignore lines to .gitignore (create if absent).
    const gitignorePath = join(cwd, '.gitignore');
    const existing = (yield* fs.exists(gitignorePath))
      ? yield* fs
          .readFileString(gitignorePath, 'utf8')
          .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to read .gitignore', cause: e })))
      : '';
    if (!existing.includes('# diffbook')) {
      yield* fs
        .writeFileString(gitignorePath, existing + GITIGNORE_LINES)
        .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to write .gitignore', cause: e })));
    }

    yield* Console.log(`diffbook: initialized "${title}" (theme: ${theme}). Run \`diffbook dev\` to preview.`);
  }),
);
