---
title: Getting Started
description: Scaffold, preview, and build your first diffbook site.
order: 1
---

# Getting Started

## Scaffold a project

```bash
npx diffbook init
```

`init` writes a commented `diffbook.yaml`, a sample `docs/` tree, and a
`.diffbook/public/` assets directory, and appends build outputs to
`.gitignore`. It does **not** create `.diffbook/components/` or
`.diffbook/themes/` — those are created on demand by `diffbook export`
(see [components](/components) and [theming](/theming)).

## Preview

```bash
npx diffbook dev
```

Runs the Astro engine against your `docs/` with live reload.

## Build

```bash
npx diffbook build
```

Renders a static site to `dist/` and runs Pagefind over the output to
produce the search index. Deploy `dist/` to any static host.

## Deploy under a sub-path

For GitHub Project Pages (served at `https://<user>.github.io/<repo>/`),
set `base` in `diffbook.yaml`:

```yaml
base: /<repo>/
```

diffbook threads the base path through every emitted URL and asset link.


