# diffbook — init

Scaffold a new diffbook site (or add the `astro-diffbook` integration to an existing Astro project), then run it. Every fact below is from the current source (`packages/diffbook/src/commands/init.ts`, `packages/diffbook/src/cli.ts`, `packages/astro-diffbook/src/options.ts`).

## Path A: Scaffold a new site with the CLI

Run `diffbook init` in an empty (or new) directory:

```bash
npx diffbook init
```

`init` is interactive by default — it prompts for a **site title** (default `My Docs`) and a **theme** (default `default`). Pass flags to skip the prompts, which is required in CI or any non-TTY environment:

| Flag             | Description                                                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `--title <name>` | Site title. Skips the title prompt.                                                                                               |
| `--theme <name>` | Theme name. Skips the theme prompt. Must be a bundled theme (see the theme list below); invalid names are rejected at parse time. |
| `--yes`, `-y`    | Non-interactive. Accept defaults (`My Docs`, `default`) for anything not passed via a flag.                                       |

```bash
npx diffbook init --title "My Docs" --theme anthropic --yes
```

`init` copies a pre-wired template into the current directory and:

- writes `astro.config.mjs` with `diffbook({ title, theme, ... })` (substituting your answers);
- pins the matching `astro-diffbook` version into `package.json` (the CLI, `astro-diffbook`, and `diffbook-ui` are lockstep-versioned);
- writes a starter `book/` tree (with `book/index.md`);
- drops the brand favicon under `.diffbook/assets/`;
- appends diffbook entries to `.gitignore` (`dist/`, `.astro/`, `.diffbook/.cache/`).

Bundled theme names (choose one for `--theme`): `default`, `slate`, `rose`, `green`, `graphite`, `vitepress`, `anthropic`, `openai`, `lambda`, `anycloud`, `supabase`.

## Path B: Add the integration to an existing Astro project

If the project is already an Astro site, install the integration instead of scaffolding:

```bash
npm install astro-diffbook astro
```

Then add `diffbook({...})` to `astro.config.mjs`:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import diffbook from 'astro-diffbook';

export default defineConfig({
  integrations: [diffbook({ title: 'My Docs', contentPath: './book', theme: 'anthropic' })],
});
```

`astro-diffbook` bundles `@astrojs/mdx` and `@astrojs/react`, so you do not install those separately. `astro` is a peer dependency. `title` is the only required option; everything else has a default (see `customize.md`).

## Run the site

diffbook's CLI proxies the project's local `astro`:

```bash
npx diffbook dev      # astro dev — live-reload preview
npx diffbook build    # astro build → dist/ (+ Pagefind search index)
```

If you scaffolded via `diffbook init`, the generated `package.json` also wires `npm run dev` / `npm run build`. Run `npm install` first, then `npm run dev`.

## Verify

- `astro.config.mjs` exists and imports `diffbook` from `astro-diffbook`.
- `book/` (or the `contentPath` value you set) contains at least `index.md`.
- `npx diffbook dev` boots without a config error. A `ConfigError` here almost always means an unknown/misspelled option key — the schema rejects unknown keys (see `customize.md` for the exact option surface).

## Next

- Change theme, config, or components → `customize.md`.
- Write pages and add MDX components → `author.md`.
