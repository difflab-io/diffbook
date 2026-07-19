# diffbook — author

Write pages and chapters, and use every MDX content component. Facts below are from `packages/diffbook-ui/src/mdx-components.ts`, the component sources under `packages/diffbook-ui/src/components/`, and `book/api/{configuration,components}.md`.

## Pages and chapters

Content lives under the content root (default `book/`, set by the `contentPath` option). diffbook mirrors the folder structure into routes:

- `book/index.md` → the landing page (`/`).
- `book/getting-started.md` → `/getting-started`.
- A nested folder becomes a **chapter** in the sidebar; its `index.md` is the chapter landing page. Set the chapter's `label` and `order` in that `index.md`'s frontmatter.

Both `.md` and `.mdx` are supported. Use `.mdx` when a page uses any component tag below.

## Page frontmatter

Per-page frontmatter overrides computed defaults. All keys are optional:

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

## Navigation order

Sidebar order comes from each page's `order` frontmatter under the default `sidebar: "auto"`. For an explicit order, add a `book/SUMMARY.md` (mdBook/GitBook syntax) or set an explicit `sidebar` tree in `astro.config.mjs` — see `customize.md`. There is no TOC-depth option; the on-this-page TOC follows the page's headings.

## MDX content components

These fifteen components are auto-available in any `.mdx` file — **no import needed**. They are exactly the components exported from `packages/diffbook-ui/src/mdx-components.ts`: `Bookmark`, `Chart`, `CodeBlockCopy`, `Figure`, `LanguageTabsCodeBlock`, `Manim`, `Mermaid`, `MultiFileCodeBlock`, `MultipleChoiceQuestion`, `Notice`, `NumericQuestion`, `QA`, `Quiz`, `SingleChoiceQuestion`, `YouTube`.

> **Two gotchas:**
>
> - `Card` is a **layout/slot** component, not an MDX content component — do not use `<Card>` as page content (override it via `customize.md`).
> - **Mermaid diagrams are written as a fenced ` ```mermaid ` code block, not the `<Mermaid>` tag.** The `Mermaid` component exists in the map but authors use the fenced block.

### Notice

Inline callout banner.

- `variant?`: `"info"` | `"success"` | `"warning"` | `"error"` | `"none"` (default `"info"`)
- `title?`: string
- children: MDX prose body

```mdx
<Notice variant="warning" title="Heads up">
  Body content goes here.
</Notice>
```

### QA

Revealable question/answer for self-study (native `<details>`/`<summary>` — works with zero JS).

- `question`: string (required)
- children: the answer body (static MDX prose)

```mdx
<QA question="What does OKLCH stand for?">Lightness, Chroma, Hue.</QA>
```

### Figure

Captioned image with optional credit.

- `src`: string (required) — image URL or asset filename
- `alt`: string (required)
- `caption?`: string
- `credit?`: string

```mdx
<Figure src="diagram.png" alt="System architecture" caption="High-level data flow" credit="Jane Doe" />
```

### Bookmark

Rich link card built from the target's Open Graph data (fetched at build time).

- `url`: string (required)

```mdx
<Bookmark url="https://astro.build" />
```

### YouTube

Embedded YouTube player with optional chapters.

- `id`: string (required) — video ID or full URL
- `title?`: string
- `description?`: string
- `chapters?`: `{ t: number; label: string }[]` — `t` is a timestamp in seconds
- `poster?`: string — custom poster URL or a quality shorthand

```mdx
<YouTube
  id="dQw4w9WgXcQ"
  title="Intro"
  chapters={[
    { t: 0, label: 'Overview' },
    { t: 90, label: 'Details' },
  ]}
/>
```

### Chart

Data chart (Recharts). Props must be JSON-serializable.

- `type`: `"line"` | `"bar"` | `"area"` | `"pie"` (required)
- `data`: `Record<string, string | number>[]` (required)
- `series`: `{ key: string; label?: string; color?: string }[]` (required)
- `xKey?`, `nameKey?`: string
- `height?`: number (default 320)
- `showLegend?`, `showGrid?`, `showAxis?`: boolean

```mdx
<Chart
  type="bar"
  xKey="month"
  data={[
    { month: 'Jan', users: 120 },
    { month: 'Feb', users: 210 },
  ]}
  series={[{ key: 'users', label: 'Active users' }]}
/>
```

### CodeBlockCopy

> **Plain fenced ` ``` ` blocks already render as `CodeBlockCopy` automatically** (copy button + filename header, theme-aware) in both `.md` and `.mdx`. A fence's `title=`/`filename=` meta becomes the header, e.g. ` ```ts title="config.ts" `. Use the explicit `<CodeBlockCopy />` tag only when you need `showLineNumbers`, `highlightLines`, or `scrollable`, which fence syntax can't express. (` ```mermaid ` fences are the exception — they still render as diagrams.)

Single code block with a filename header and a copy button (Shiki-highlighted, theme-aware). Props are JSON-serializable.

- `code`: string (required) — the source to render
- `language?`: string (default `"tsx"`) — Shiki language id
- `filename?`: string — shown in the header (falls back to `language`)
- `showLineNumbers?`: boolean (default false)
- `scrollable?`: boolean (default false) — constrain height and scroll
- `maxHeight?`: number (default 400) — px cap when `scrollable`
- `highlightLines?`: number[] — 1-based lines to highlight

```mdx
<CodeBlockCopy
  filename="config.ts"
  language="typescript"
  showLineNumbers
  code={`export const answer = 42;`}
/>
```

### MultiFileCodeBlock

Tabbed code block with one tab per file (each tab has its own copy button). Props are JSON-serializable.

- `files`: `FileEntry[]` (required), where `FileEntry` is `{ filename: string; code: string; language?: string }`
- `showLineNumbers?`, `scrollable?`: boolean (default false)
- `maxHeight?`: number (default 400)

```mdx
<MultiFileCodeBlock
  files={[
    { filename: 'button.tsx', language: 'tsx', code: `export const Button = () => null;` },
    { filename: 'button.css', language: 'css', code: `.btn { padding: 0.5rem; }` },
  ]}
/>
```

### LanguageTabsCodeBlock

Tabbed code block with one tab per language — the same snippet across `curl`, JavaScript, Python, etc. Each tab shows a filename header and copy button. Props are JSON-serializable.

- `tabs`: `LanguageTab[]` (required), where `LanguageTab` is `{ label: string; filename: string; code: string; language?: string }`
- `showLineNumbers?`, `scrollable?`: boolean (default false)
- `maxHeight?`: number (default 400)

```mdx
<LanguageTabsCodeBlock
  scrollable
  maxHeight={280}
  tabs={[
    { label: 'cURL', filename: 'req.sh', language: 'bash', code: `curl https://api.example.com` },
    { label: 'Python', filename: 'req.py', language: 'python', code: `import requests` },
  ]}
/>
```

### Mermaid (fenced block)

Author Mermaid diagrams with a fenced ` ```mermaid ` code block — **not** the `<Mermaid>` tag:

````markdown
```mermaid
graph TD
  A[Start] --> B{Choice}
  B -->|Yes| C[Do it]
  B -->|No| D[Skip]
```
````

### Manim

Renders a Manim animation from a scene script. Scenes are discovered from `.diffbook/assets/`, `<contentRoot>/.assets/`, or (legacy-supported) `<contentRoot>/_animations/` — top-level or per-module (e.g. `<contentRoot>/03-vectors/_animations/scene.ts`).

- `scene`: string (required) — scene script basename (no extension)
- `width?`: number (default 800)
- `height?`: number (default 450)
- `caption?`: string

```mdx
<Manim scene="sine_wave" caption="A sine wave being drawn" />
```

### SingleChoiceQuestion

Standalone single-answer question.

- `id`: string (required) — unique per page (persists the answer)
- `prompt`: string (required)
- `choices`: string[] (required)
- `correct`: number (required) — index of the correct choice
- `explanation?`: string

```mdx
<SingleChoiceQuestion
  id="q-color-space"
  prompt="Which color space does diffbook use for theme tokens?"
  choices={['RGB', 'HSL', 'OKLCH']}
  correct={2}
  explanation="Themes are authored in OKLCH."
/>
```

### MultipleChoiceQuestion

Standalone multi-answer question.

- `id`: string (required)
- `prompt`: string (required)
- `choices`: string[] (required)
- `correct`: number[] (required) — indices of all correct choices
- `explanation?`: string

```mdx
<MultipleChoiceQuestion
  id="q-cli-verbs"
  prompt="Which are real diffbook CLI verbs?"
  choices={['init', 'export', 'publish', 'dev']}
  correct={[0, 1, 3]}
  explanation="publish is not a diffbook CLI verb."
/>
```

### NumericQuestion

Standalone numeric-answer question.

- `id`: string (required)
- `prompt`: string (required)
- `answer`: number (required)
- `tolerance?`: number
- `unit?`: string
- `explanation?`: string

```mdx
<NumericQuestion
  id="q-chart-tokens"
  prompt="How many chart color tokens does diffbook define?"
  answer={5}
  unit="tokens"
/>
```

### Quiz

A grouped, progress-tracking quiz. Each question is a discriminated union by `type`. Props are JSON-serializable.

- `id`: string (required) — unique per page
- `title?`: string
- `questions`: `Question[]` (required), where each `Question` is one of:
  - `{ id, type: 'single', prompt, choices: string[], correct: number, explanation? }`
  - `{ id, type: 'multiple', prompt, choices: string[], correct: number[], explanation? }`
  - `{ id, type: 'numeric', prompt, answer: number, tolerance?, unit?, explanation? }`

```mdx
<Quiz
  id="chapter-1-quiz"
  title="Chapter 1 review"
  questions={[
    {
      id: 'q1',
      type: 'single',
      prompt: 'Default theme name?',
      choices: ['default', 'slate', 'rose'],
      correct: 0,
    },
    {
      id: 'q2',
      type: 'multiple',
      prompt: 'Which are real CLI verbs?',
      choices: ['init', 'publish', 'build'],
      correct: [0, 2],
    },
    { id: 'q3', type: 'numeric', prompt: 'How many chart tokens?', answer: 5, unit: 'tokens' },
  ]}
/>
```

## Math (LaTeX/KaTeX)

diffbook renders LaTeX math with KaTeX. Use the backslash delimiters — **inline** `\( … \)` and **display** `\[ … \]`. **Do not use `$…$`** (the diffbook/`ed` convention forbids it). Braces inside math (`\sqrt{…}`, `\frac{a}{b}`, `\sum_{i=1}^{n}`) work: the source is preprocessed before MDX parses it, so the braces never reach the JSX/acorn parser. Delimiters inside fenced code blocks and inline code spans are left literal.

```mdx
Inline: the norm is \( \sqrt{x^2 + y^2} \).

Display:

\[ \sum_{i=1}^{n} i = \frac{n(n+1)}{2} \]
```

No import or config is needed — math works in any `.md`/`.mdx` page and the KaTeX stylesheet ships with the theme.

## Multi-page authoring

1. Create one file per page under the content root; use folders for chapters (each folder needs an `index.md`).
2. Set `order` in frontmatter (or a `book/SUMMARY.md`) to control sidebar order.
3. Use `.mdx` for any page with component tags; keep plain `.md` for prose-only pages.
4. Reference images/assets by bare filename after dropping them in `.diffbook/assets/`, `.diffbook/public/`, or `<contentRoot>/.assets/` (see `customize.md`). Manim scene scripts additionally support a legacy `<contentRoot>/_animations/` dir (top-level or per-module).
5. Preview with `npx diffbook dev`.

## Verify

- Every component tag used is one of the fifteen above (Mermaid via fenced block, never `<Card>` as content).
- Required props are present (e.g. `SingleChoiceQuestion` needs `id`, `prompt`, `choices`, `correct`).
- Component-heavy pages use the `.mdx` extension.
