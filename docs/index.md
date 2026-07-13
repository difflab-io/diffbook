---
title: diffbook
description: A monorepo documentation static-site generator.
---

# diffbook

diffbook turns a `docs/` folder and a single `diffbook.yaml` into a fast,
themeable, searchable static site. The engine is an **opaque Astro core**
(`diffbook-core`), rendered with **Svelte 5 components** (`diffbook-svelte`)
that honor core-defined contracts, and styled by **single-file themes**
(`diffbook-themes`). Your repository stays content-only.

## Why diffbook

- **Content-only repos** — the Astro engine, components, and themes live in
  the published packages; you commit Markdown + `diffbook.yaml`.
- **Branding via config** — set `title`, `logo`, and `favicon` in
  `diffbook.yaml` (a URL or a path under `.diffbook/`).
- **Themeable** — pick a theme (`default`, `anthropic`, `openai`, `lambda`,
  `anycloud`, ...) or override tokens; export components/themes to customize.
- **Functional search** — full-text search powered by Pagefind, wired into
  the Navbar.
- **Fully responsive** — mobile drawer sidebar, collapsing nav, reflowing grids.

```bash
npx diffbook init     # scaffold diffbook.yaml + docs/
npx diffbook dev      # live preview
npx diffbook build    # static output -> dist/
```

Continue with the [getting started](/getting-started) guide.
