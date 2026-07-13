---
title: Configuration
description: Every diffbook.yaml key, frontmatter field, and asset option.
order: 2
---

# Configuration

All configuration lives in `diffbook.yaml` at your project root and is
validated by `diffbook-core`'s schema. Unknown keys are rejected with a
typed error.

## Keys

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | -- (required) | Site title (Navbar + `<title>`). |
| `description` | string | -- | `<meta name="description">`. |
| `favicon` | string | -- | URL or `.diffbook/`-relative path. |
| `logo` | string | -- | URL or `.diffbook/`-relative path (Navbar). |
| `docs` | string | `docs` | Content root (relative to cwd; `.` = root). |
| `base` | string | -- | Deploy sub-path, e.g. `/my-project/`. |
| `home` | object | `{}` | Landing page (`title`, `tagline`, `cover`, `toc`, `actions`). |
| `theme` | string | `default` | Theme registry name. |
| `styles` | map | -- | Token overrides (css var -> value). |
| `nav` | array | -- | Top navigation (`{ text, link }`). |
| `sidebar` | `"auto"` \| array | `auto` | Auto-derived tree or explicit `NavNode[]`. |

## Branding assets

`favicon`, `logo`, and `home.cover` accept either a URL (`https://...`, `//...`,
or `/abs`) used verbatim, or a relative path resolved against `.diffbook/`
and copied into the output. Put your assets in `.diffbook/public/` and
reference them as `public/<file>`:

```yaml
logo: public/logo.svg
favicon: public/favicon.svg
home:
  cover: public/cover.png
```

## Frontmatter

Per-page frontmatter overrides computed defaults:

```markdown
---
title: My Page
date: 2026-01-15
author: Jane Doe
order: 3
draft: false
---
```

## Navigation order

The sidebar is derived from the `docs/` tree and each page's `order`
frontmatter. Add a `docs/SUMMARY.md` to define an explicit order:

```markdown
# Summary

- [Home](/)
- [Getting Started](/getting-started)
- [Configuration](/configuration)
```
