# diffbook — create-page

Create a single documentation page — plain **Markdown** for prose, or **MDX** when the page
needs an interactive component. This workflow does **not** push you toward components: most
pages are prose. Reach for `.mdx` (and `components.md`) only when a page genuinely needs a
chart, quiz, animation, or embed.

Facts below are from `packages/astro-diffbook/src/options.ts`, `book/api/configuration.md`,
and the component map in `packages/diffbook-ui/src/mdx-components.ts`.

## Step 1: Choose `.md` or `.mdx`

- **`.md`** — prose, headings, lists, tables, blockquotes, task lists, fenced code, math,
  and ` ```mermaid ` diagrams. Choose this by default. Plain fenced code blocks already get
  the copy-button chrome automatically; mermaid fences already render as diagrams. **No
  component tag is required for any of this.**
- **`.mdx`** — everything `.md` can do, PLUS the JSX component tags (`<Chart>`, `<Quiz>`,
  `<Manim>`, `<YouTube>`, `<Notice>`, …). Choose this only when the page uses at least one
  component tag. See `components.md` for each component's API.

Rule of thumb: **if you would not write a component tag, keep the page `.md`.**

## Step 2: Place the file under the content root

Content lives under the content root (default `book/`, set by the `contentPath` option).
diffbook mirrors the folder tree into routes:

- `book/index.md` → `/`
- `book/getting-started.md` → `/getting-started`
- A nested folder becomes a **chapter**; its `index.md` is the chapter landing page.

## Step 3: Add frontmatter

Per-page frontmatter overrides computed defaults. All keys are optional:

```markdown
---
title: My Page
description: A brief summary.
order: 3
label: Custom Sidebar Label
draft: false
---
```

| Key           | Type    | Description                                                     |
| ------------- | ------- | --------------------------------------------------------------- |
| `title`       | string  | Page title (falls back to the first `# heading`).               |
| `date`        | string  | Publication date.                                               |
| `author`      | string  | Author name.                                                    |
| `order`       | number  | Sort position in the sidebar/nav (not the on-this-page TOC).    |
| `description` | string  | `<meta name="description">` for the page.                       |
| `label`       | string  | Override the chapter group label (on a directory's `index.md`). |
| `hidden`      | boolean | Hide the page from the sidebar.                                 |
| `draft`       | boolean | Exclude the page from the build entirely.                       |
| `cover`       | string  | Page-specific cover image.                                      |
| `slug`        | string  | Override the auto-derived URL slug.                             |

## Step 4: Write standard Markdown

All of the following work in **both** `.md` and `.mdx`, no imports or component tags:

- Headings (`#`…`######`) — the on-this-page TOC follows these.
- **Bold**, _italic_, `inline code`, links, images.
- Ordered/unordered lists, task lists (`- [x]`), tables, blockquotes.
- Fenced code blocks — highlighted by Shiki and given a copy button automatically. A
  fence's `title=`/`filename=` meta becomes the header, e.g. ` ```ts title="config.ts" `.
- Mermaid diagrams — a fenced ` ```mermaid ` block (NOT the `<Mermaid>` tag).
- Math (KaTeX): inline `\( … \)` and display `\[ … \]`. **Do not use `$…$`.** Braces
  inside math (`\sqrt{…}`, `\frac{a}{b}`) are supported. No import or config needed.

Example math:

```markdown
Inline: the norm is \( \sqrt{x^2 + y^2} \).

Display:

\[ \sum_{i=1}^{n} i = \frac{n(n+1)}{2} \]
```

## Step 5 (optional): Add a component

Only if the page needs interactivity, rename it to `.mdx` and add a component tag — then
follow `components.md` for the exact prop API. The auto-available components need **no
import**. Do NOT use `<Card>` as page content (it is a layout/slot component).

## Navigation order

Sidebar order comes from each page's `order` frontmatter under the default `sidebar:
"auto"`. For an explicit order, add a `book/SUMMARY.md` (mdBook/GitBook syntax) or set an
explicit `sidebar` tree in `astro.config.mjs` — see `customize.md`. The on-this-page TOC
always follows the page's headings; there is no TOC-depth option.

## Verify

- Prose-only pages are `.md`; component-using pages are `.mdx`.
- Frontmatter keys are from the table above (no invented keys).
- Any component tag used is in the map documented by `components.md` (Mermaid via fenced
  block; never `<Card>` as content).
- Preview with `npx diffbook dev`.

## Next

- Use an interactive component → `components.md`.
- Author a Manim animation → `components/manim.md`.
- Change theme / config / component overrides → `customize.md`.
