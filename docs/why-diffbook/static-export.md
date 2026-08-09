---
title: Static Export
order: 6
---

# Static Export

`diffbook export` produces a fully self-contained static site that can be deployed to any file host — no server, no API, no runtime required.

## Basic export

```bash
diffbook export --project . --out dist
```

This writes all pages, assets, and the search index to `./dist/`. The output is ready to serve at the site root (`/`).

## Export with a base path

If your site lives at a sub-path (e.g., GitHub Pages project sites), pass `--base`:

```bash
diffbook export --project . --out dist --base /my-book/
```

All internal links and asset references are rewritten to use the base path. The base must start and end with `/`.

## Export flags

| Flag | Description |
|------|-------------|
| `--project <path>` | Project root containing `diffbook.yaml` (required) |
| `--out <dir>` | Output directory (required) |
| `--base <path>` | Base path for deployment (default: `/`) |

## Deployment examples

### GitHub Pages

```yaml
# .github/workflows/pages.yml
- name: Export
  run: diffbook export --project . --out dist --base /repository-name/

- name: Upload artifact
  uses: actions/upload-pages-artifact@v3
  with:
    path: dist
```

### Vercel / Netlify

Set the build command to:

```bash
diffbook export --project . --out dist
```

And the publish directory to `dist`. No `--base` flag needed — both hosts serve from `/`.

### Any static host (S3, Cloudflare Pages, etc.)

Run the export locally or in CI, then upload the contents of the output directory. The site is fully self-contained: no server-side rendering, no API calls.

## What gets exported

- All documentation pages as pre-rendered HTML
- The full-text search index (client-side, no server needed)
- All referenced assets (images, fonts) from the project
- Theme CSS and JavaScript bundle

## Limitations

- Export reads only the named `--project`. It does not access the global registry or other registered books.
- File watching is not available in export mode.
- Git-sourced books (registered with `diffbook add <url>`) are not exportable without a local clone.
