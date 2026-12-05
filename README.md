# Diffbook

[![npm version](https://img.shields.io/npm/v/diffbook)](https://www.npmjs.com/package/diffbook)
[![GitHub tag](https://img.shields.io/github/v/tag/difflab-io/diffbook)](https://github.com/difflab-io/diffbook/tags)
[![CI](https://github.com/difflab-io/diffbook/actions/workflows/on-merge.yml/badge.svg)](https://github.com/difflab-io/diffbook/actions/workflows/on-merge.yml)
[![Docs](https://img.shields.io/badge/docs-difflab--io.github.io-blue)](https://difflab-io.github.io/diffbook/)
[![License: Apache-2.0](https://img.shields.io/github/license/difflab-io/diffbook)](LICENSE)

Diffbook turns Markdown and MDX files into documentation sites and books. Read the live documentation at [difflab-io.github.io/diffbook](https://difflab-io.github.io/diffbook/).

## Getting started

Initialize a book and start the local development server with `npx`:

```bash
npx diffbook init --title "My Docs"
npx diffbook dev
```

Preview a production static build locally, or export it to a folder:

```bash
npx diffbook preview
npx diffbook export --project . --out dist-site --base /my-repo/
```

To use the `diffbook` command directly without `npx`, install it globally:

```bash
npm install -g diffbook
```

Install the Diffbook agent skill globally with [`npx skills`](https://skills.sh/):

```bash
npx skills add difflab-io/diffbook --skill diffbook --global
```

### Publish to GitHub Pages

Add `.github/workflows/docs.yml` to publish your `diffbook.yaml` and `docs/` folder to GitHub Pages on every push to `main`:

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

In your repository settings under **Pages**, set the source to **GitHub Actions**.

## Book configuration

Every project defines `diffbook.yaml` at its root:

```yaml
title: My Team Handbook
description: Procedures and product documentation
docs: docs
mode: docs
theme: helical-ui
repo: https://github.com/example/handbook
```

`mode: docs` renders the documentation home page. `mode: book` renders the book landing page.

## Repository layout

```text
diffbook/
├── apps/
│   ├── book/            TanStack Start documentation and book reader (`diffbook-app`)
│   └── diffbook/        Commander CLI runtime (`diffbook`)
├── libs/
│   ├── diffbook-core/   Book config, search, and Markdown/MDX rendering (`diffbook-core`)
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

## Documentation

- [Live documentation site](https://difflab-io.github.io/diffbook/)
- [Documentation book source](docs/index.md)
- [Configuration reference](docs/api/configuration.md)
- [Software architecture](docs/architecture/index.md)
