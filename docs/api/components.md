---
title: Components
description: Reference for every MDX component with props and usage snippets.
order: 2
---

# Components

diffbook provides two categories of components: **layout components** (Sidebar, Navbar, Hero, Card, OnThisPage, CodeBlock, Search) that render the site shell, and **MDX content components** (listed below) that are auto-available in any `.mdx` file with no import needed.

## MDX Content Components

### Notice

Inline callout banner. Built on the shadcn Alert primitive.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"info"` `"success"` `"warning"` `"error"` `"none"` | `"info"` | Visual style and leading icon. |
| `title` | string | -- | Optional heading above the body. |
| `children` | ReactNode | -- | Body content (MDX prose). |

```mdx
<Notice variant="warning" title="Heads up">
  Body content goes here.
</Notice>
```

### QA

Revealable question/answer for self-study. Uses native `<details>`/`<summary>` -- works with zero JavaScript.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `question` | string | -- (required) | The question displayed in the summary. |
| `children` | ReactNode | -- | Answer body (static MDX prose). |

```mdx
<QA question="What does OKLCH stand for?">
  Lightness, Chroma, Hue.
</QA>
```

### Figure

Semantic `<figure>` with `<figcaption>` for captioned images.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | string | -- (required) | Image URL or path. |
| `alt` | string | -- (required) | Alt text. |
| `caption` | string | -- | Caption text below the image. |
| `credit` | string | -- | Attribution or source note. |

```mdx
<Figure src="/images/diagram.svg" alt="System diagram"
  caption="Figure 1. The request lifecycle." credit="Author" />
```

### Chart

Interactive, theme-aware chart powered by Recharts. Lazy-loaded only on pages that use it. Colors default to `var(--chart-1)` through `var(--chart-5)`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `"line"` `"bar"` `"area"` `"pie"` | -- (required) | Chart type. |
| `data` | `Record<string, string \| number>[]` | -- (required) | Data rows. |
| `series` | `{ key, label?, color? }[]` | -- (required) | Which data keys to plot. |
| `xKey` | string | -- | Key for the X axis (line/bar/area). |
| `nameKey` | string | -- | Key for pie slice names. |
| `height` | number | `320` | Chart height in pixels. |
| `showLegend` | boolean | -- | Show the legend. |
| `showGrid` | boolean | -- | Show background grid lines. |
| `showAxis` | boolean | -- | Show X/Y axes. |

```mdx
<Chart
  type="line"
  xKey="year"
  data={[
    { year: "2023", users: 12 },
    { year: "2024", users: 34 },
    { year: "2025", users: 61 },
  ]}
  series={[{ key: "users", label: "Active users" }]}
/>
```

### Quiz

A scored questionnaire with mixed question types, persistent progress, and a result panel. Lazy-loaded.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | string | -- (required) | Unique key for persisted progress. |
| `title` | string | -- | Heading above the quiz. |
| `questions` | `Question[]` | -- (required) | Array of question objects (see below). |

Each question in the array is one of:

**Single-choice:** `{ id, type: "single", prompt, choices: string[], correct: number, explanation? }`
**Multiple-choice:** `{ id, type: "multiple", prompt, choices: string[], correct: number[], explanation? }`
**Numeric:** `{ id, type: "numeric", prompt, answer: number, tolerance?, unit?, explanation? }`

`correct` for single-choice is the zero-based index of the right answer. For multiple-choice it is an array of zero-based indices.

```mdx
<Quiz
  id="ch1-review"
  questions={[
    { id: "q1", type: "single", prompt: "2 + 2 = ?",
      choices: ["3", "4", "5"], correct: 1 },
    { id: "q2", type: "multiple", prompt: "Which are primes?",
      choices: ["2", "3", "4", "9"], correct: [0, 1] },
    { id: "q3", type: "numeric", prompt: "Square root of 144?",
      answer: 12, tolerance: 0 },
  ]}
/>
```

### SingleChoiceQuestion

Standalone single-choice question (radio group). Lazy-loaded.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | string | -- (required) | Unique key. |
| `prompt` | string | -- (required) | The question text. |
| `choices` | string[] | -- (required) | Answer options. |
| `correct` | number | -- (required) | Zero-based index of the correct answer. |
| `explanation` | string | -- | Shown after answering. |

```mdx
<SingleChoiceQuestion id="q-a" prompt="Capital of France?"
  choices={["Berlin", "Paris", "Rome"]} correct={1} />
```

### MultipleChoiceQuestion

Standalone multiple-choice question (checkbox group, set equality grading). Lazy-loaded.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | string | -- (required) | Unique key. |
| `prompt` | string | -- (required) | The question text. |
| `choices` | string[] | -- (required) | Answer options. |
| `correct` | number[] | -- (required) | Zero-based indices of all correct answers. |
| `explanation` | string | -- | Shown after answering. |

```mdx
<MultipleChoiceQuestion id="q-b" prompt="Select the even numbers"
  choices={["1", "2", "3", "4"]} correct={[1, 3]} />
```

### NumericQuestion

Standalone numeric input question. Grades within `tolerance`. Lazy-loaded.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | string | -- (required) | Unique key. |
| `prompt` | string | -- (required) | The question text. |
| `answer` | number | -- (required) | The correct numeric answer. |
| `tolerance` | number | `0` | Acceptable absolute deviation. |
| `unit` | string | -- | Unit label shown next to the input. |
| `explanation` | string | -- | Shown after answering. |

```mdx
<NumericQuestion id="q-c" prompt="Speed of light (x10^8 m/s)?"
  answer={3} tolerance={0.1} unit="x10^8 m/s" />
```

### YouTube

Lazy YouTube facade with clickable chapter timestamps. Lazy-loaded.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | string | -- (required) | YouTube video ID or full URL. |
| `title` | string | -- | Title displayed above the embed. |
| `description` | string | -- | Description text below the embed. |
| `chapters` | `{ t: number, label: string }[]` | -- | Clickable chapter timestamps (seconds). |
| `poster` | string | -- | Custom poster image URL. |

```mdx
<YouTube
  id="dQw4w9WgXcQ"
  title="Intro to diffbook"
  chapters={[
    { t: 0, label: "Overview" },
    { t: 57, label: "Installing" },
  ]}
/>
```

### Bookmark

Build-time Open Graph link card. Metadata is fetched and cached at build time -- no client-side network request.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | string | -- (required) | The URL to fetch OG metadata for. |

```mdx
<Bookmark url="https://astro.build" />
```

### Manim

WebGL animation powered by manim-web. Scene scripts live in one of the asset directories -- `.diffbook/assets/`, `.diffbook/public/`, or `<docsRoot>/.assets/` (`*.{ts,js}`) -- and export a default async function receiving a `Scene`. Lazy-loaded (three.js, katex, and MathJax are code-split).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `scene` | string | -- (required) | Scene script basename (without extension). |
| `width` | number | `800` | Canvas width in pixels. |
| `height` | number | `450` | Canvas height in pixels. |
| `caption` | string | -- | Caption below the animation. |

```mdx
<Manim scene="square-to-circle" caption="Square morphs to a circle" />
```

### Mermaid

Mermaid diagrams are authored as fenced code blocks with the `mermaid` language. A rehype plugin rewrites them into the `Mermaid` component automatically -- you never use the `<Mermaid>` tag directly.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | string | -- (required) | Raw Mermaid diagram source. |

````md
```mermaid
flowchart TD
  A[Start] --> B{Decision}
  B -->|Yes| C[OK]
  B -->|No| D[End]
```
````

## Layout Components

Layout components (`Sidebar`, `Navbar`, `Hero`, `Card`, `OnThisPage`, `CodeBlock`, `Search`) render the site shell. Override any of them by placing a `.diffbook/components/<Name>.tsx` in your project.

An override component must keep its prop contract. Import the `<Name>Props` type from `astro-diffbook` and annotate your component's props with it so `tsc` flags any drift:

```tsx
import type { SidebarProps } from 'astro-diffbook';

export default function Sidebar({ nav, currentPath }: SidebarProps) {
  return null; // your markup
}
```
