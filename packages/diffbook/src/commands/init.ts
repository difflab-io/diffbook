import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Command, Options, Prompt } from '@effect/cli';
import { FileSystem } from '@effect/platform';
import { Console, Effect, Option } from 'effect';
import { ConfigError } from '../errors.js';

// init.ts builds to dist/commands/; the shipped template is at ../../src/template
// (src/template is declared in package.json "files").
const HERE = dirname(fileURLToPath(import.meta.url));
const TEMPLATE_DIR = resolve(HERE, '..', '..', 'src', 'template');

// The CLI, astro-diffbook, and diffbook-ui are lockstep-versioned, so the CLI's
// own version IS the astro-diffbook version to pin in the scaffold. (A static
// `^0.1.0` in the template can never resolve 0.2.0+ under major-0 caret rules.)
const CLI_VERSION = JSON.parse(readFileSync(resolve(HERE, '..', '..', 'package.json'), 'utf8')).version as string;

// Bundled theme names offered by the picker. Mirrors astro-diffbook's themes;
// the CLI only needs the names (it copies a template, it doesn't render themes).
const themeNames = [
  // shadcn base
  'default',
  'slate',
  'rose',
  'green',
  // tweakcn preset library (alphabetical)
  'amber-minimal',
  'amethyst-haze',
  'bold-tech',
  'bubblegum',
  'caffeine',
  'candyland',
  'catppuccin',
  'claymorphism',
  'clean-slate',
  'cosmic-night',
  'cyberpunk',
  'darkmatter',
  'doom-64',
  'elegant-luxury',
  'kodama-grove',
  'midnight-bloom',
  'mocha-mousse',
  'modern-minimal',
  'mono',
  'nature',
  'neo-brutalism',
  'northern-lights',
  'notebook',
  'ocean-breeze',
  'pastel-dreams',
  'perpetuity',
  'quantum-rose',
  'retro-arcade',
  'sage-garden',
  'soft-pop',
  'solar-dusk',
  'starry-night',
  'sunset-horizon',
  't3-chat',
  'tangerine',
  'twitter',
  'vintage-paper',
  'violet-bloom',
  // brand + tool themes
  'anthropic',
  'openai',
  'claude',
  'anyscale',
  'supabase',
  'vercel',
  'lambda',
  'anycloud',
  'graphite',
  'vitepress',
] as const;

const GITIGNORE_LINES = ['', '# diffbook', 'dist/', '.astro/', '.diffbook/.cache/', ''].join('\n');

// Flags so `init` can run without a TTY (scripts / CI). A flag wins over the
// prompt; `--yes` fills in defaults for anything not passed.
const titleOption = Options.text('title').pipe(
  Options.optional,
  Options.withDescription('Site title (skips the interactive prompt).'),
);
const themeOption = Options.choice('theme', themeNames).pipe(
  Options.optional,
  Options.withDescription(`Theme name (skips the prompt). One of: ${themeNames.join(', ')}.`),
);
const yesOption = Options.boolean('yes').pipe(
  Options.withAlias('y'),
  Options.withDescription('Non-interactive: accept defaults for anything not passed via a flag.'),
);

export const init = Command.make(
  'init',
  { title: titleOption, theme: themeOption, yes: yesOption },
  ({ title: titleOpt, theme: themeOpt, yes }) =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const cwd = process.cwd();

      const title = Option.isSome(titleOpt)
        ? titleOpt.value
        : yes
          ? 'My Docs'
          : yield* Prompt.run(Prompt.text({ message: 'Site title:', default: 'My Docs' }));

      // Options.choice validated --theme at parse time, so themeOpt is always a
      // valid theme name here.
      const theme = Option.isSome(themeOpt)
        ? themeOpt.value
        : yes
          ? 'default'
          : yield* Prompt.run(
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

      // Pin the current (lockstep) astro-diffbook version into the scaffold's
      // package.json so `npm install` pulls the matching release, not an old 0.1.x.
      const pkgPath = join(cwd, 'package.json');
      const pkgRaw = yield* fs
        .readFileString(pkgPath, 'utf8')
        .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to read package.json', cause: e })));
      yield* fs
        .writeFileString(pkgPath, pkgRaw.replaceAll('__ASTRO_DIFFBOOK_VERSION__', `^${CLI_VERSION}`))
        .pipe(Effect.mapError((e) => new ConfigError({ message: 'failed to write package.json', cause: e })));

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
