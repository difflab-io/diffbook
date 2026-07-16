---
title: CLI
description: The init, dev, and build command reference.
order: 5
---

# CLI

The `diffbook` command is a thin convenience layer for non-Astro users. It has
three subcommands: `init` scaffolds a pre-wired Astro project; `dev` and `build`
are thin proxies to `astro dev` / `astro build`. In a normal Astro project you
can just use Astro's own commands (`astro dev`, `astro build`) directly.

## `diffbook init`

Scaffolds a minimal Astro project pre-wired with the `diffbook()` integration:
`astro.config.mjs`, `package.json`, a starter `docs/` tree, the brand favicon
under `.diffbook/public/`, and `.gitignore` entries. Prompts for the site title
and theme.

```bash
npx diffbook init
```

Pass flags to skip the prompts (useful in scripts / CI, where there's no TTY):

| Flag | Description |
| --- | --- |
| `--title <name>` | Site title (skips the title prompt). |
| `--theme <name>` | Theme name (skips the theme prompt); must be a bundled theme. |
| `--yes`, `-y` | Non-interactive: accept the defaults (`My Docs`, `default`) for anything not passed. |

```bash
npx diffbook init --title "My Docs" --theme anthropic --yes
```

## `diffbook dev`

Live-reload preview — a thin proxy that runs the project's local `astro dev`.

```bash
npx diffbook dev --port 4321   # equivalent to: astro dev --port 4321
```

## `diffbook build`

A thin proxy that runs the project's local `astro build`, producing a static
site in `dist/`. Add Pagefind (`pagefind --site dist`) after the build for
full-text search — the `init` template's `build` script does this for you.

```bash
npx diffbook build            # equivalent to: astro build
```

## Component & theme overrides

diffbook resolves `.diffbook/components/<Name>.tsx` and
`.diffbook/themes/<name>.css` before the packaged defaults. Create those files
to override a component or add a custom theme; commit
`.diffbook/components/**` and `.diffbook/themes/**`, and ignore
`.diffbook/.cache/` and `dist/`.
