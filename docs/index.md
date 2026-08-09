---
title: Diffbook
order: 1
---

# Diffbook

Diffbook turns a local Markdown or MDX directory into a registered documentation book. A book stays in its own project; the global registry records descriptors, not content.

Start with [Getting Started](/getting-started), then read the [User Guide](/user-guide), [Configuration](/api/configuration), and [Sources](/architecture/sources).

## Route Topology

| Command | Home | Documents | Watches documents |
| --- | --- | --- | --- |
| `diffbook up` | `/` catalog | `/:bookSlug` and `/:bookSlug/$` | No |
| `diffbook dev` | `/` project home | `/$` | Current project only |
| `diffbook preview` | `/` project home | `/$` | No |
| `diffbook export --project` | `/` below its configured base | `/$` below its configured base | No |

The homepage at a book's active home route is configured per book: `mode: docs` shows the documentation shell, while `mode: book` shows the book-style landing page.
