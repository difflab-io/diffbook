# diffbook — help

The `diffbook` skill teaches an agent to drive **diffbook**: the `astro-diffbook` Astro integration, the `diffbook` CLI, and the `diffbook-ui` MDX component library. Use it to scaffold a docs site, customize its look, and author content correctly against the current diffbook surface.

## Verbs

| Verb        | Command               | What it does                                                                                                                                                                         |
| ----------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `init`      | `/diffbook init`      | Scaffold a new diffbook site with `diffbook init`, or add the `astro-diffbook` integration to an existing Astro project, then run it.                                                |
| `customize` | `/diffbook customize` | Change config options in `astro.config.mjs`, switch or override themes, override slot components (`.diffbook/components/<Name>.tsx`), and export routes/layout with `diffbook export`. |
| `create-page` | `/diffbook create-page` | Create one page under `book/`: pick `.md` (prose) or `.mdx` (interactive), frontmatter, sidebar order, standard markdown, and math. Components optional.                            |
| `components`  | `/diffbook components`  | Codified prop API + a worked example for each MDX content component. Manim scene authoring has its own deep guide (`references/components/manim.md`).                               |
| `help`        | `/diffbook help`        | This reference.                                                                                                                                                                      |

## Aliases

- `scaffold`, `new`, `create` → `init`
- `config`, `configure`, `theme`, `export`, `override` → `customize`
- `write`, `page`, `content`, `author` → `create-page`
- `component`, `components` → `components`

Any unknown verb falls back to this help.

## What diffbook is

diffbook ships two npm packages:

- **`astro-diffbook`** — an Astro integration you add to `astro.config.mjs`. It injects the routes, the React-island theme (navbar, sidebar, search, TOC), single-file OKLCH themes, and the markdown/Shiki pipeline. `astro` is a peer dependency.
- **`diffbook`** — a small CLI that scaffolds a pre-wired Astro project and proxies `astro dev` / `astro build`, plus an `export` command.

The `diffbook-ui` package provides the React components (both the layout slot components and the MDX content components). Your repository stays content-only: write markdown in `book/`, pick a theme, ship.

- The content-root option is `contentPath` (default `./book`). The old `0.7.0` name `docs` is a deprecated alias that still resolves to `contentPath` with a one-time warning.

## CLI verbs (exactly four)

| Command                    | Description                                                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `diffbook init`            | Scaffold a pre-wired Astro project (`astro.config.mjs`, `book/`, `.diffbook/`, `.gitignore`). Flags: `--title`, `--theme`, `--yes`/`-y`. |
| `diffbook export [targets]` | Copy shipped routes/layout (`app`) and/or slot components (`components`) into `.diffbook/` for editing. Flag: `--force`/`-f`.            |
| `diffbook dev [args]`      | Proxy to the project's local `astro dev` (live-reload preview).                                                                          |
| `diffbook build [args]`    | Proxy to the project's local `astro build` (+ Pagefind search index).                                                                    |

There is no other CLI verb. When unsure of a fact, read the source of truth rather than guessing:

- Config options: `packages/astro-diffbook/src/options.ts`
- CLI verbs: `packages/diffbook/src/cli.ts`
- MDX content components: `packages/diffbook-ui/src/mdx-components.ts`
- Slot components / export targets: `packages/diffbook/src/commands/export.ts`
- Themes: `packages/astro-diffbook/src/themes/`
- Prose docs: `book/getting-started.md`, `book/api/{configuration,components,theming}.md`
