---
title: Customization
order: 5
---

# Customization

Diffbook is configured through a single `diffbook.yaml` file at the project root. Readers can additionally override theme and color mode from within the documentation interface.

## diffbook.yaml reference

```yaml
# Book identity
title: My Documentation       # Displayed in the navbar and browser tab
description: Short summary    # Used in Open Graph meta tags

# Content
docs: ./docs                  # Path to the documentation directory (default: ./docs)

# Layout
mode: book                    # "book" (cover + numbered TOC) or "docs" (sidebar navigation)

# Appearance
theme: default                # Initial theme name (see Theming)

# Links
repo: https://github.com/you/project   # Adds a GitHub icon to the navbar

# Top navigation links
nav:
  - text: Changelog
    link: /changelog

# Book-mode home page
home:
  tagline: One sentence about your book.
  cover: /images/cover.png    # Optional cover image (aspect ratio 2:3)
  actions:
    - text: Start reading
      link: /getting-started
  notice:                     # Optional notice shown above the cover
    variant: info             # info | success | warning | error | none
    title: Beta
    body: This documentation is a work in progress.

# Footer
copyright:
  text: "Copyright © 2025 Your Name"
  url: https://yoursite.com   # Optional — wraps the text in a link
```

## Modes

### `mode: docs`

The classic sidebar-driven documentation layout. The sidebar shows the full navigation tree. Suitable for reference documentation, API guides, and wikis.

### `mode: book`

A book-style home page with a cover image (or gradient placeholder), title, tagline, call-to-action buttons, and a numbered table of contents. Individual pages share the same sidebar navigation as `docs` mode.

## Page frontmatter

Each `.md` or `.mdx` file can include a YAML front matter block:

```yaml
---
title: My Page              # Override the auto-detected title
description: Page summary   # For search and Open Graph
order: 3                    # Sort position in the sidebar (ascending)
audience: private           # "private" hides the page from navigation
---
```

Pages without `order` are sorted alphabetically after ordered pages. Directories use their `index.md` frontmatter for title and order.

## Theming

Diffbook uses [Helical UI](https://cloudvoyant.github.io/helical-ui/general/theming) for all theme presets and design tokens. See the [Theming](../api/theming) reference for the full list of built-in themes, reader appearance controls, and how to author custom themes.
