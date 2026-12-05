# Diffbook

[![npm version](https://img.shields.io/npm/v/diffbook)](https://www.npmjs.com/package/diffbook)
[![GitHub tag](https://img.shields.io/github/v/tag/difflab-io/diffbook)](https://github.com/difflab-io/diffbook/tags)
[![CI](https://github.com/difflab-io/diffbook/actions/workflows/on-merge.yml/badge.svg)](https://github.com/difflab-io/diffbook/actions/workflows/on-merge.yml)
[![Docs](https://img.shields.io/badge/docs-difflab--io.github.io-blue)](https://difflab-io.github.io/diffbook/)
[![License: Apache-2.0](https://img.shields.io/github/license/difflab-io/diffbook)](LICENSE)

Diffbook serves documentation books from local Markdown and MDX files. A descriptor registry at `~/.diffbook/registry.json` remembers known books without copying their files. Read the live documentation at [difflab-io.github.io/diffbook](https://difflab-io.github.io/diffbook/).

## Install

Install the command-line tool globally with npm:

```bash
npm install -g diffbook
```

Install the Diffbook agent skill globally with [`npx skills`](https://skills.sh/):

```bash
npx skills add difflab-io/diffbook --skill diffbook --global
```

## Commands

- `diffbook init [--title <title>]` creates `diffbook.yaml` and `docs/index.md` in the current project.
- `diffbook dev` serves only the current project at `/` with live reload for its configured `docs` directory.
- `diffbook preview` exports the current project to a temporary directory and serves that static build at `/`.
- `diffbook export --project [dir] --out <dir> --base <path>` builds a static site for one explicit project.
- `diffbook up`, `down`, `status`, and `open` manage the persistent multi-book catalog at `/` and `/:bookSlug`.
- `diffbook books` lists books in `~/.diffbook/registry.json`.
- `diffbook add <path>` registers a local book. `diffbook add <url> --git` records Git metadata only.

## Deploy to GitHub Pages

Deploy any repository with a `diffbook.yaml` and `docs/` folder to GitHub Pages using the reusable workflow:

```yaml
name: Deploy Docs
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  docs:
    uses: difflab-io/diffbook/.github/workflows/deploy-pages.yml@main
```

## Book configuration

Every book defines `diffbook.yaml` at its root:

```yaml
title: My Team Handbook
description: Procedures and product documentation
docs: docs
mode: docs
theme: helical-ui
repo: https://github.com/example/handbook
```

`mode: docs` renders the documentation home page. `mode: book` renders the book landing page. The active mode's home is `/` in project, preview, and static-export modes, and `/:bookSlug` in catalog mode.

## Repository layout

```text
diffbook/
├── apps/
│   ├── book/            TanStack Start documentation and book reader (`diffbook-app`)
│   └── diffbook/        Commander CLI runtime (`diffbook`)
├── libs/
│   ├── diffbook-core/   Book config, registry, search, and rendering (`diffbook-core`)
│   └── ui/              Private UI components built on `@cloudvoyant/helical-ui` (`@diffbook/ui`)
├── e2e/
│   └── book/            Playwright browser end-to-end suite
├── docs/                Diffbook documentation book published to GitHub Pages
└── skills/              Agent skills for authoring and managing Diffbook sites
```

## Development

Install [Mise](https://mise.jdx.dev), then run workspace tasks from the repository root:

```bash
mise install
mise run install
mise run build
mise run lint
mise run test
mise run e2e:smoke
mise run e2e
```

Develop this repository's documentation site locally at `http://localhost:3000/`:

```bash
mise run dev
```

Build the static GitHub Pages output in `dist-site`:

```bash
mise run build:pages
```

The Pages build reads only this repository's `diffbook.yaml` and `docs/` directory. It does not read `~/.diffbook/registry.json`.

## Documentation

- [Live documentation site](https://difflab-io.github.io/diffbook/)
- [Documentation book source](docs/index.md)
- [Configuration reference](docs/api/configuration.md)
- [Software architecture](docs/architecture/index.md)
