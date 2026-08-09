---
title: User Guide
order: 3
audience: private
---

# User Guide

Diffbook reads Markdown and MDX from a project-owned directory. Registering a book records only a descriptor, so your documents remain at their original local path.

## Create And Develop A Book

Run these commands from a book project:

```bash
diffbook init --title "Team Handbook"
diffbook dev
```

`init` creates `diffbook.yaml` and `docs/index.md` when they do not already exist. `dev` serves the current working directory directly at `http://127.0.0.1:3000/`. A source file such as `docs/guide/setup.md` is available at `/guide/setup`.

Development does not need a registry. It watches only the current project's configured `docs` directory. Editing another registered project cannot reload the active development server. `up`, `preview`, and `export` do not watch content.

## Register And Browse Books

```bash
diffbook add .
diffbook up
diffbook status
diffbook open
diffbook down
```

`add` registers a local descriptor. `up` starts the managed catalog at `http://127.0.0.1:4321/`; the catalog is `/`, a book home is `/:bookSlug`, and a document is `/:bookSlug/$`. `status` reports whether that managed server is running. `open` starts it when needed and opens the catalog URL. `down` stops the managed server and removes its runtime state.

The registry is `${DIFFBOOK_HOME:-~/.diffbook}/registry.json`: set `DIFFBOOK_HOME` to use an isolated registry, otherwise Diffbook uses `~/.diffbook`. Its versioned JSON contains book slugs, titles, timestamps, and local or Git source descriptors only. It never contains page bodies, copied local books, clones, credentials, or a content cache. Re-adding the same absolute local root refreshes its descriptor; registering a second local book with the same title receives a numeric slug suffix.

## Choose A Homepage

Each book configures its local content and home composition in `diffbook.yaml`:

```yaml
title: Team Handbook
docs: docs
mode: docs
theme: default
```

`mode: docs` is the default and displays the documentation shell, navigation, settings, and document content. `mode: book` displays the book-style hero and document cards. Both modes use the same document tree, Markdown/MDX renderer, interactive islands, and route locations. In catalog mode the active home is `/:bookSlug`; in `dev`, `preview`, and `export` it is `/`.

## Preview And Export

```bash
# Export the current project and serve it in the foreground at root routes.
diffbook preview

# Build a deterministic static site for a host path.
diffbook export --project . --out dist-site --base /team-handbook/
```

`preview` writes disposable static output to `~/.diffbook/<book-slug>/dist` and serves it at `http://127.0.0.1:4321/` by default. It renders only the current project and does not use the catalog registry.

`export` always requires `--project`; it never exports every registered book. `--base` determines the public host path and must be reflected by the server or host, such as `/team-handbook/`. The output routes are rooted below that base, so the example home is `/team-handbook/` and `docs/guide/setup.md` is `/team-handbook/guide/setup`.

## Git Sources

```bash
diffbook add https://example.com/handbook.git --git --ref main
```

Git registration stores metadata only. Opening that entry intentionally shows: `Git book https://example.com/handbook.git is registered but unavailable until a Diffbook importer is implemented`. Diffbook does not clone, checkout, authenticate to, or cache Git repositories yet. Use a local checkout with `diffbook add <path>` to serve a book today.

## Troubleshooting

- A port in use: pass `--port <number>` to `up`, `dev`, or `preview`.
- No book in the catalog: run `diffbook add <local-path>` and verify the target has a readable `diffbook.yaml` plus its configured docs directory.
- A project does not reload: run `dev` from that project's root. Only Markdown and MDX changes under its configured `docs` directory trigger reloads.
- Static output has broken links: serve it under the same `--base` used by `export`.
- A registry parse error: restore valid version-1 JSON in `registry.json`, or set `DIFFBOOK_HOME` to a clean directory for an isolated catalog.
