---
title: CLI
description: The init, dev, build, and export command reference.
order: 5
---

# CLI

diffbook ships a single command with four subcommands.

## `diffbook init`

Scaffolds `diffbook.yaml`, a sample `docs/` tree, and `.diffbook/public/`,
and appends build outputs to `.gitignore`. It does **not** scaffold
`.diffbook/components/` or `.diffbook/themes/`.

```bash
npx diffbook init
```

## `diffbook dev`

Live-reload preview via the programmatic Astro dev server.

```bash
npx diffbook dev --port 4321
```

## `diffbook build`

Renders a static site to `dist/` and runs Pagefind over the output for
search.

```bash
npx diffbook build
```

## `diffbook export`

Copies a packaged component or theme source into `.diffbook/` for editing.

```bash
diffbook export component <Name>   # -> .diffbook/components/<Name>.svelte
diffbook export theme <name>       # -> .diffbook/themes/<name>.css
```

Overrides are resolved before the packaged defaults. Commit your
`.diffbook/components/**` and `.diffbook/themes/**`; ignore `.diffbook/.cache/`
and `dist/`.
