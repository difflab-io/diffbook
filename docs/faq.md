---
title: FAQ
order: 50
---

# FAQ

## Where does Diffbook read my content from?

From the `docs` directory specified in `diffbook.yaml` (default: `./docs`). The path must be inside the project root. See [Configuration](api/configuration).

## When should I use `.md` vs `.mdx`?

Use `.md` for prose, tables, code blocks, Mermaid diagrams, and math — anything that is pure content. Use `.mdx` when a page needs an interactive component like `Notice`, `QA`, `Chart`, or `Quiz`. See [Rich Interactive Components](why-diffbook/components) for the full list.

## How do nested chapters work?

Directories become sidebar groups. Add an `index.md` to give the group a title and control its sort position with `order`. See [Customization](why-diffbook/customization#page-frontmatter).

## How do I hide a page from the sidebar?

Add `audience: private` to the page's frontmatter. The page remains accessible at its URL but does not appear in the navigation tree.

## How do I change the homepage layout?

Use `mode: docs` for the sidebar-first documentation layout, or `mode: book` for a cover page with a numbered table of contents. Configure the book home with the `home` block in `diffbook.yaml`. See [Customization](why-diffbook/customization#modes).

## How do I change the theme?

Set `theme: <name>` in `diffbook.yaml` to choose the initial theme. The appearance control in the navbar lets each reader override it locally. See [Theming](api/theming) for all available themes.

## How do I deploy a static site?

Run `diffbook export --project . --out dist`. See [Static Export](why-diffbook/static-export) for deployment guides including GitHub Pages, Vercel, and Netlify.

## How do I add navigation links to the header?

Use the `nav` key in `diffbook.yaml`:

```yaml
nav:
  - text: GitHub
    link: https://github.com/owner/repo
  - text: Changelog
    link: /changelog
```
