---
title: CLI Reference
order: 11
---

# CLI Reference

## `diffbook init`

Initialize a new diffbook project in the current directory.

```bash
diffbook init [--title "My Book"] [--docs ./docs]
```

Creates `diffbook.yaml` and `docs/index.md`. Safe to run in an existing project — it will not overwrite files that already exist.

| Flag | Default | Description |
|------|---------|-------------|
| `--title` | Directory name | Book title written into `diffbook.yaml` |
| `--docs` | `./docs` | Path to the documentation directory |

---

## `diffbook dev`

Start a live-reloading development server for the current project.

```bash
diffbook dev [--port 3000]
```

Serves the project at `http://localhost:3000/`. Pages update immediately when files change. Does not require the project to be registered in the catalog.

| Flag | Default | Description |
|------|---------|-------------|
| `--port` | `3000` | Port to listen on |

---

## `diffbook add`

Register a book in the global catalog.

```bash
# Register a local project
diffbook add .
diffbook add /path/to/project

# Register a remote Git repository
diffbook add https://github.com/owner/repo
diffbook add https://github.com/owner/repo --ref main --subdirectory docs
```

The catalog entry stores only a descriptor (path or URL) — no content is copied. Use `diffbook up` to serve registered books.

| Flag | Description |
|------|-------------|
| `--title` | Override the title from `diffbook.yaml` |
| `--ref` | Git branch, tag, or commit (Git sources only) |
| `--subdirectory` | Sub-path within the repository (Git sources only) |

---

## `diffbook up`

Start the catalog server that serves all registered books.

```bash
diffbook up [--port 3000]
```

Books are accessible at `/<slug>/`. The home route `/` shows the catalog. Run `diffbook add .` first to register your project.

| Flag | Default | Description |
|------|---------|-------------|
| `--port` | `3000` | Port to listen on |

---

## `diffbook status`

List all books currently registered in the catalog.

```bash
diffbook status
```

Outputs each book's slug, title, source type, and last-opened timestamp.

---

## `diffbook open`

Open a registered book in the default browser.

```bash
diffbook open <slug>
```

Requires `diffbook up` to be running.

---

## `diffbook down`

Stop the running catalog server.

```bash
diffbook down
```

---

## `diffbook preview`

Start a static preview server for the current project.

```bash
diffbook preview [--project .] [--port 3001]
```

Builds and serves a static snapshot of the project. Unlike `diffbook dev`, the preview does not watch for file changes.

| Flag | Default | Description |
|------|---------|-------------|
| `--project` | `.` | Project root containing `diffbook.yaml` |
| `--port` | `3001` | Port to listen on |

---

## `diffbook export`

Export the project as a fully self-contained static site.

```bash
diffbook export --project . --out dist [--base /my-book/]
```

See [Static Export](../why-diffbook/static-export) for deployment details.

| Flag | Required | Description |
|------|----------|-------------|
| `--project` | Yes | Project root containing `diffbook.yaml` |
| `--out` | Yes | Output directory |
| `--base` | No | Base path for deployment (default: `/`) |
