---
title: Why diffbook?
order: 2
---

# Why diffbook?

Diffbook turns a local Markdown and MDX directory into a polished, searchable documentation site — without moving your content, adding a build pipeline, or learning a proprietary format.

## Your content stays where it is

Diffbook reads files directly from your project on disk. There is no sync step, no content database, and no copy to maintain. Delete a file in your editor and it disappears from the site on the next page load.

## One command to start

```bash
diffbook dev
```

That is the entire local workflow. A live-reloading server starts at `localhost:3000`. Edit a file and the page updates in place — no restart, no rebuild.

## Interactive without configuration

Go beyond static prose. `.mdx` files unlock a library of interactive components — quizzes, charts, Mermaid diagrams, LaTeX math, and animated figures — all available with no imports and no build plugins.

## Deploy anywhere

```bash
diffbook export --project . --out dist --base /my-book/
```

The output is a fully self-contained static site: no server, no CDN, no runtime. Drop it on GitHub Pages, Netlify, Vercel, S3, or any file host.

## What is in this section

- [Features](features) — the complete feature set
- [Rich Interactive Components](components) — MDX component API and live examples
- [Customization](customization) — themes, layout, and appearance controls
- [Static Export](static-export) — deployment and hosting guide
