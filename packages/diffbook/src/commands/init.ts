import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Command, Prompt } from '@effect/cli';
import { FileSystem } from '@effect/platform';
import { Console, Effect } from 'effect';
import { ConfigError } from '../errors.js';

// init.ts builds to dist/commands/; the shipped template is at ../../src/template
// (src/template is declared in package.json "files").
const TEMPLATE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'template');

// Bundled theme names offered by the picker. Mirrors astro-diffbook's themes;
// the CLI only needs the names (it copies a template, it doesn't render themes).
const themeNames = [
  'default',
  'slate',
  'rose',
  'green',
  'graphite',
  'vitepress',
  'anthropic',
  'openai',
  'lambda',
  'anycloud',
  'supabase',
] as const;

const GITIGNORE_LINES = ['', '# diffbook', 'dist/', '.astro/', '.diffbook/.cache/', ''].join('\n');

export const init = Command.make('init', {}, () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const cwd = process.cwd();

    const title = yield* Prompt.run(Prompt.text({ message: 'Site title:', default: 'My Docs' }));
    const theme = yield* Prompt.run(
      Prompt.select({
        message: 'Theme:',
        choices: themeNames.map((name) => ({ title: name, value: name })),
      }),
    );

    yield* fs
      .copy(TEMPLATE_DIR, cwd)
      .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to copy template', cause: e })));

    // Substitute answers into astro.config.mjs.
    const configPath = join(cwd, 'astro.config.mjs');
    const raw = yield* fs
      .readFileString(configPath, 'utf8')
      .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to read astro.config.mjs', cause: e })));
    const filled = raw.replaceAll('__TITLE__', title).replaceAll('__THEME__', theme);
    yield* fs
      .writeFileString(configPath, filled)
      .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to write astro.config.mjs', cause: e })));

    // Substitute the title into the starter docs index too.
    const indexPath = join(cwd, 'docs', 'index.md');
    const indexRaw = yield* fs
      .readFileString(indexPath, 'utf8')
      .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to read docs/index.md', cause: e })));
    yield* fs
      .writeFileString(indexPath, indexRaw.replaceAll('__TITLE__', title))
      .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to write docs/index.md', cause: e })));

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

    yield* Console.log(
      `diffbook: initialized "${title}" (theme: ${theme}). Run \`npm install\` then \`npm run dev\` to preview.`,
    );
  }),
);
