# Create A Page

Read the current book's `diffbook.yaml` to identify its `docs` directory, which defaults to `docs/`. Add prose-only documents as `.md`; use `.mdx` only when the page needs an MDX component.

```markdown
---
title: Deployment Guide
description: Publish the handbook safely.
order: 4
---

# Deployment Guide
```

Nested files become nested documents. `docs/guide/deploy.md` is `/guide/deploy` in project/static contexts and `/:bookSlug/guide/deploy` in the catalog. `index.md`, `index.mdx`, and `README.md` represent their containing directory route.

Keep frontmatter to supported page metadata: `title`, `description`, `order`, `label`, `hidden`, `draft`, and `slug`. Use normal Markdown for prose, lists, tables, code fences, Mermaid fences, and KaTeX `\( ... \)` / `\[ ... \]`; use [Components](components.md) for interactive MDX.

Verify the current project with `diffbook dev`. The watcher is scoped to this book only; `up`, `preview`, and `export` never watch documents.
