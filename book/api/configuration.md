---
title: Configuration
description: Every diffbook integration option, frontmatter field, and asset convention.
order: 1
---

# Configuration

Configuration is the typed options object you pass to `diffbook({...})` in `astro.config.mjs` -- this is the canonical surface, validated by diffbook's schema (unknown keys are rejected with a typed error). The same keys may also be supplied via a `diffbook.yaml` at the project root, which is read only as a fallback when no inline options are passed.

## Integration Options

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | -- (required) | Site title (Navbar + `<title>`, landing heading). |
| `tagline` | string | -- | Subtitle shown under the landing heading (falls back to `description`). |
| `description` | string | -- | `<meta name="description">`. |
| `favicon` | string | -- | URL or a bare filename in an asset dir. |
| `logo` | string | -- | URL or `.diffbook/`-relative path (Navbar). |
| `contentPath` | string | `"./book"` | Content root (relative to cwd; `"."` = root). |
| `base` | string | -- | Deploy sub-path, e.g. `"/my-project/"`. |
| `srcExclude` | string[] | -- | Glob patterns for files to exclude from the content tree. |
| `home` | object | `{}` | Landing page settings (see below). |
| `theme` | string | `"default"` | Theme registry name. |
| `themePicker` | boolean | `false` | Show the theme-picker palette button in the navbar. |
| `styles` | Record | -- | Token overrides (CSS var name to value). |
| `github` | string | -- | GitHub repository URL (shows link in navbar). |
| `nav` | array | -- | Top navigation links (`{ text, link }`). |
| `sidebar` | `"auto"` or array | `"auto"` | Auto-derived tree or explicit `NavNode[]`. |

> **Deprecated alias:** `docs` is a deprecated alias for `contentPath` (the `0.7.0`
> option name). A config that sets `docs` and not `contentPath` still works and logs a
> one-time deprecation warning; `contentPath` is canonical and wins when both are set.

## Math (KaTeX)

Pages may include LaTeX math rendered with KaTeX. Use `\( … \)` for inline and
`\[ … \]` for display math (the `$…$` delimiter is intentionally not used). Braces such
as `\sqrt{…}` and `\frac{a}{b}` are supported. No configuration is required — the KaTeX
stylesheet ships with the theme.

## Home Options

The landing page heading and tagline come from the top-level `title` and `tagline`
(falling back to `description`), so a `home` block is optional. The `home` key tunes the
rest of the landing:

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `home.cover` | string | -- | Cover image shown beside the hero (image URL or an asset filename). |
| `home.actions` | array | -- | CTA buttons (`{ text, link }`). |
| `home.notice` | object | -- | Banner above the hero (`{ variant, title, body }`). |
| `home.author` | string | -- | Author name (falls back to the GitHub owner). |

## Branding Assets

`favicon`, `logo`, and `home.cover` accept either a URL (`https://...`, `//...`, or `/abs`)
used verbatim, or a bare filename resolved from the conventional asset directories:
`.diffbook/assets/`, `.diffbook/public/`, or `<contentRoot>/.assets/`. You never need to put
`public`, `assets`, or `.assets` in the value (an older `public/<file>` value still resolves
for back-compat). Drop the file in any of those dirs and reference it by name:

```yaml
logo: logo.svg
favicon: favicon.svg
home:
  cover: cover.png
```

## Frontmatter

Per-page frontmatter overrides computed defaults:

```markdown
---
title: My Page
date: 2026-01-15
author: Jane Doe
order: 3
description: A brief summary.
label: Custom Sidebar Label
draft: false
---
```

| Key | Type | Description |
| --- | --- | --- |
| `title` | string | Page title (falls back to the first `# heading`). |
| `date` | string | Publication date. |
| `author` | string | Author name. |
| `order` | number | Sort position in sidebar and TOC. |
| `description` | string | `<meta name="description">` for the page. |
| `label` | string | Override the chapter group label (on a directory's `index.md`). |
| `hidden` | boolean | Hide from the sidebar. |
| `draft` | boolean | Exclude from the build entirely. |
| `cover` | string | Page-specific cover image. |
| `slug` | string | Override the auto-derived URL slug. |

## Nested Directories

diffbook mirrors your `book/` folder structure into routes:

```
book/
  getting-started.md        ->  /getting-started
  features/index.mdx        ->  /features
  api/index.md              ->  /api
  api/configuration.md      ->  /api/configuration
  api/theming.md            ->  /api/theming
```

A nested folder becomes a chapter in the sidebar, grouping the pages inside it. The folder's `index.md` serves as the chapter landing page. Give a chapter a custom label and order with `label` and `order` in the `index.md` frontmatter.

## Navigation Order

The sidebar is auto-derived from the `book/` tree and each page's `order` frontmatter. Add a `book/SUMMARY.md` (mdBook/GitBook syntax) to define an explicit order:

```markdown
# Summary

- [Home](/)
- [Getting Started](/getting-started)
- [Configuration](/configuration)
```
