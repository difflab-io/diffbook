---
title: User Guide
order: 2
description: End-to-end guide to authoring, theming, and shipping a diffbook site.
---

# User Guide

This guide walks through everything you need to run diffbook day to day — from a fresh
project to a deployed site.

## Install

diffbook runs as a CLI. Use it via `npx` or install it globally:

```bash
npx diffbook --help
# or
npm i -g diffbook
```

Requirements: **Node.js ≥ 20**.

## Create a project

```bash
diffbook init
```

`init` writes a commented `diffbook.yaml`, a sample `docs/` tree, and a `.diffbook/public/`
assets folder. It does **not** create `.diffbook/components/` or `.diffbook/themes/` — those
are produced on demand by `diffbook export`.

## Author content

Write Markdown or MDX in your docs directory (default `docs/`, configurable via `docs:` in
`diffbook.yaml`). Per-page frontmatter controls the sidebar and metadata:

```markdown
---
title: Configuration
order: 1
author: Jane Doe
date: 2026-01-15
---

# Configuration

Your content…
```

Add a `SUMMARY.md` (mdBook/GitBook syntax) to your docs root to control the sidebar order
and reading sequence explicitly.

## Preview and build

```bash
diffbook dev      # live-reload preview at http://localhost:4321
diffbook build    # static site → ./dist (+ Pagefind search index)
```

Deploy the contents of `./dist` to any static host. For a GitHub Project Page served at
`https://<user>.github.io/<repo>/`, set `base: /<repo>/` in `diffbook.yaml`.

## Theme it

Pick a theme with `theme:` in `diffbook.yaml` (`default`, `vitepress`, `anthropic`, `openai`,
`lambda`, `anycloud`, and the classic `slate`/`rose`/`green`). Override individual design
tokens with `styles:`:

```yaml
theme: anthropic
styles:
  --primary: 0.55 0.15 250
```

See [Theming](/theming) for the full token model.

## Customize components

Theme selection is the primary customization. When you need to change a component itself,
export it and edit your copy:

```bash
diffbook export component Sidebar   # → .diffbook/components/Sidebar.svelte
diffbook export theme anthropic     # → .diffbook/themes/anthropic.css
```

The build resolves `.diffbook/` overrides first. Exported components must keep their
prop/event contract (defined in `diffbook-core`). See [Components](/components).

## Search

`diffbook build` indexes your site with Pagefind and the navbar search box (`⌘K`) queries it.
Search returns results after a build; in `dev` it shows a hint that the index is built on
`diffbook build`.

## Next steps

- [Configuration](/configuration) — every `diffbook.yaml` key
- [Theming](/theming) — themes and token overrides
- [Components](/components) — the component set and overrides
- [CLI](/cli) — command reference
