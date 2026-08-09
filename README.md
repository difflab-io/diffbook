# diffbook

Diffbook serves registered documentation books from local Markdown and MDX sources. A small descriptor registry at `~/.diffbook/registry.json` remembers known books; it never copies their documents.

## Quick Start

```bash
mise install
mise run install
mise run build

# Develop this checked-out book at http://localhost:3000/
mise run dev
```

`diffbook dev` serves only the current project: its home is `/` and its documents are `/$`. It enables live reload only for this project's configured `docs` directory.

To browse registered books, run the persistent catalog application instead:

```bash
mise run run -- up
mise run run -- books
```

The catalog is `/`; each registered book has a home at `/:bookSlug` and documents at `/:bookSlug/$`.

## Commands

- `diffbook init [--title <title>]` creates `diffbook.yaml` and `docs/index.md` in the current project.
- `diffbook up`, `down`, `status`, and `open` manage the persistent registry catalog.
- `diffbook dev` serves the current project with scoped HMR at root routes.
- `diffbook preview` exports the current project to a disposable directory and serves that static output at root routes.
- `diffbook export --project [dir] --out <dir> --base <path>` publishes one explicit project as a static site.
- `diffbook books` lists descriptors in the registry.
- `diffbook add <path>` registers a local book; `diffbook add <url> --git` records Git metadata only.

## Book Configuration

Every book owns `diffbook.yaml`:

```yaml
title: My Team Handbook
description: Procedures and product documentation
docs: docs
mode: docs
theme: default
repo: https://github.com/example/handbook
```

`mode: docs` renders the documentation home; `mode: book` renders the book-style landing page. The active mode's home is `/:bookSlug` in catalog mode and `/` in project, preview, and static-export modes.

## Static Publishing

```bash
mise run build:pages
# Equivalent explicit command after `mise run build`:
# diffbook export --project . --out dist-site --base /diffbook/
```

The Pages build reads this repository's checked-out `diffbook.yaml` and `docs/` only. It does not access the deployer's or a visitor's `~/.diffbook/registry.json`, and a static deployment is not a mutable multi-user catalog.

See [the documentation book](docs/index.md), [configuration](docs/api/configuration.md), and [the architecture](docs/architecture.md).
