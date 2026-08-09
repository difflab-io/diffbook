---
title: Getting Started
order: 1
---

# Getting Started

Create a book from its project root:

```bash
diffbook init --title "Team Handbook"
diffbook dev
```

`diffbook init` writes `diffbook.yaml` and `docs/index.md`. `diffbook dev` reads the current directory directly and serves the book at `http://localhost:3000/`; a page such as `docs/guide/setup.md` is at `/guide/setup`.

## Register A Local Book

Development can work without a registry. To add the project to the persistent catalog, run:

```bash
diffbook add .
diffbook up
```

The managed app serves the catalog at `/`. If its assigned slug is `team-handbook`, its home is `/team-handbook` and the setup page is `/team-handbook/guide/setup`.

## Preview Or Publish

```bash
# Foreground static preview of the current project
diffbook preview

# Reproducible static output for a host such as GitHub Pages
diffbook export --project . --out dist-site --base /team-handbook/
```

`preview` and `export` render only the named project at root-relative routes. They do not read the global catalog registry and do not watch files.
