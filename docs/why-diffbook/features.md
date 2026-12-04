---
title: Features
order: 3
---

# Features

## Just write Markdown and MDX

Diffbook reads standard `.md` and `.mdx` files from your `docs/` directory (or whichever path you set in `diffbook.yaml`). No special syntax required.

Both formats support:

- Headings, paragraphs, lists, tables, blockquotes, and task lists
- Fenced code blocks with [Shiki](https://shiki.style) syntax highlighting — 200+ languages
- Mermaid diagrams: write a fenced ` ```mermaid ` block and it renders client-side

  ```mermaid
  flowchart LR
    Write --> Preview --> Publish
  ```

- KaTeX math with `\( inline \)` and `\[ display \]` delimiters
- Internal and external links, images

Use `.md` for prose-only pages. Use `.mdx` when you want [interactive components](components).

## Rich interactive components

MDX pages unlock a library of purpose-built components — all available without imports:

| Component | Category | Description |
|-----------|----------|-------------|
| `Notice` | Content | Info, warning, success, error, and neutral callouts |
| `QA` | Content | Expandable question-and-answer blocks |
| `Figure` | Content | Images with captions and attribution |
| `Bookmark` | Content | Rich link-preview cards |
| `Mermaid` | Diagrams | Diagram component (alternative to fenced block) |
| `YoutubeVideo` | Media | Lazy-loaded embeds with chapter markers |
| `Manim` | Media | Interactive mathematical animations |
| `Chart` | Data | Line, area, bar, and pie visualizations |
| `Quiz` | Assessment | Multi-question self-graded quiz |
| `SingleChoiceQuestion` | Assessment | Single-select question |
| `MultipleChoiceQuestion` | Assessment | Multi-select question |
| `NumericQuestion` | Assessment | Numeric answer with tolerance |
| `CodeBlockCopy` | Code | Single code block with copy button |
| `MultiFileCodeBlock` | Code | Tabbed multi-file display |
| `LanguageTabsCodeBlock` | Code | Side-by-side language comparison |

→ See [Rich Interactive Components](components) for full API docs and live examples.

## Customization

Set your book's title, description, navigation links, and initial theme in `diffbook.yaml`. Readers can independently change the theme and color mode in their browser — no server changes required.

Diffbook ships with over 50 built-in [Helical UI](https://cloudvoyant.github.io/helical-ui/general/theming) themes ranging from minimal neutrals to branded palettes. Custom themes are CSS files that override Helical UI design tokens.

→ See [Customization](customization) for the full configuration reference and theme authoring guide.

## Static export

`diffbook export` produces a fully self-contained static site: no server, no API calls, no runtime dependencies. Every page, asset, and search index is written to the output directory.

```bash
diffbook export --project . --out dist --base /my-book/
```

→ See [Static Export](static-export) for deployment examples and hosting guides.
