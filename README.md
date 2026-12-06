# Diffbook

[![npm version](https://img.shields.io/npm/v/diffbook)](https://www.npmjs.com/package/diffbook)
[![GitHub tag](https://img.shields.io/github/v/tag/difflab-io/diffbook)](https://github.com/difflab-io/diffbook/tags)
[![CI](https://github.com/difflab-io/diffbook/actions/workflows/on-merge.yml/badge.svg)](https://github.com/difflab-io/diffbook/actions/workflows/on-merge.yml)
[![Docs](https://img.shields.io/badge/docs-difflab--io.github.io-blue)](https://difflab-io.github.io/diffbook/)
[![License: Apache-2.0](https://img.shields.io/github/license/difflab-io/diffbook)](LICENSE)

Diffbook turns your in-repo docs into mdBook style static docs. Diffbook supports markdown and MDX, rich-text components, search and extensive theming, and more.

Learn more at our docs/demo: [difflab-io.github.io/diffbook](https://difflab-io.github.io/diffbook/).

## Getting started

### Install globally

To run `diffbook` without `npx`, install the package globally:

```bash
npm install -g diffbook
```

### Or run with npx

Initialize a book and start the local development server:

```bash
npx diffbook init --title "My Docs"
npx diffbook dev
```

By default diffbook treats your repo's docs dir as your documentation. But this can be overridden in your `diffbook.yaml` config.

### Install the agent skill

If you want your agent to handle installation, publishing, customization, etc. for you, install the Diffbook agent skill globally with [`npx skills`](https://skills.sh/):

```bash
npx skills add difflab-io/diffbook
```

### Publish to GitHub Pages

By default, Diffbook publishes the contents of your `docs/` directory (no `diffbook.yaml` required; set `docs` in `diffbook.yaml` to change the folder). Add `.github/workflows/docs.yml` to publish to GitHub Pages on every push to `main`:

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
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.diffbook.outputs.page-url }}
    steps:
      - uses: actions/checkout@v4
      - id: diffbook
        uses: difflab-io/diffbook@v0
```

In your repository settings under **Pages**, set the source to **GitHub Actions**.

## Publish Elsewhere

Preview a production static build locally, or export it to `dist-site/` (override with `--out`, `--base`, or `--project`):

```bash
npx diffbook preview
npx diffbook export
```

Diffbook sites are static html/js bundles. So you can publish them anywhere/everywhere.

## Book configuration

`diffbook.yaml` at your project root is optional. By default, Diffbook reads `docs/` with `mode: docs` and `theme: helical-ui`. Add `diffbook.yaml` to override any setting:

```yaml
title: My Team Handbook
description: Procedures and product documentation
docs: docs
mode: docs
theme: helical-ui
repo: https://github.com/example/handbook
```

`mode: docs` renders the documentation home page. `mode: book` renders the book landing page.

## Documentation

- [Live documentation site](https://difflab-io.github.io/diffbook/)
- [Getting started](docs/getting-started.md)
- [Configuration reference](docs/api/configuration.md)
- [Development guide](docs/development-guide.md)
- [Software architecture](docs/architecture/index.md)
