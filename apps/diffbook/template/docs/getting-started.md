---
title: Getting Started
order: 1
---

# Getting Started

## Install

Use diffbook without installing it globally:

```bash
npx diffbook dev
```

Or add it as a dev dependency so the version is pinned per project:

```bash
npm install -D diffbook
```

## Write content

Add Markdown files under `docs/`. Frontmatter overrides the computed
defaults (title, date, author, order):

```markdown
---
title: My Page
order: 2
---

# My Page

Your content here.
```

## Configure

Open `diffbook.yaml` to set the site `title`, `logo`, `favicon`, `theme`,
and `nav`. See the diffbook docs for the full configuration reference.

## Build

```bash
diffbook build
```

The static site is written to `dist/` — deploy it to any static host.
