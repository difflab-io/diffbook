# diffbook — components

Codified reference for the MDX **content** components — the exact prop API plus one worked
example each, so a page can use any of them without guessing. Use this only after
`create-page.md` tells you the page needs interactivity (i.e. it's `.mdx`).

These are exactly the components exported from
`packages/diffbook-ui/src/mdx-components.ts` — auto-available in any `.mdx` file, **no
import needed**:

`Bookmark`, `Chart`, `CodeBlockCopy`, `Figure`, `LanguageTabsCodeBlock`, `Manim`,
`Mermaid` (fenced block), `MultiFileCodeBlock`, `MultipleChoiceQuestion`, `Notice`,
`NumericQuestion`, `QA`, `Quiz`, `SingleChoiceQuestion`, `YouTube`.

> **Two gotchas:**
>
> - `Card` is a **layout/slot** component, NOT a content component — never use `<Card>` as
>   page content (override it via `customize.md`).
> - **Mermaid is a fenced ` ```mermaid ` block, not the `<Mermaid>` tag.**

## Notice

Inline callout banner.

- `variant?`: `"info"` | `"success"` | `"warning"` | `"error"` | `"none"` (default `"info"`)
- `title?`: string
- children: MDX prose body

```mdx
<Notice variant="warning" title="Heads up">
  Body content goes here.
</Notice>
```

## QA

Revealable question/answer (native `<details>`/`<summary>`, zero JS).

- `question`: string (required)
- children: the answer body

```mdx
<QA question="What does OKLCH stand for?">Lightness, Chroma, Hue.</QA>
```

## Figure

Captioned image with optional credit.

- `src`: string (required)
- `alt`: string (required)
- `caption?`, `credit?`: string

```mdx
<Figure src="diagram.png" alt="System architecture" caption="High-level data flow" credit="Jane Doe" />
```

## Bookmark

Rich link card from the target's Open Graph data (fetched at build time).

- `url`: string (required)

```mdx
<Bookmark url="https://astro.build" />
```

## YouTube

Lazy YouTube facade with optional chapters.

- `id`: string (required) — video ID or full URL
- `title?`, `description?`: string
- `chapters?`: `{ t: number; label: string }[]` — `t` is seconds
- `poster?`: string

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

## Chart

Recharts chart. Props are JSON-serializable.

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

## CodeBlockCopy

> Plain fenced ` ``` ` blocks already render as `CodeBlockCopy` automatically (copy button
> + filename header). Use the explicit tag only for `showLineNumbers`, `highlightLines`, or
> `scrollable`.

- `code`: string (required)
- `language?`: string (default `"tsx"`)
- `filename?`: string
- `showLineNumbers?`: boolean (default false)
- `scrollable?`: boolean (default false)
- `maxHeight?`: number (default 400)
- `highlightLines?`: number[] — 1-based

```mdx
<CodeBlockCopy filename="config.ts" language="typescript" showLineNumbers code={`export const answer = 42;`} />
```

## MultiFileCodeBlock

Tabbed, one tab per file.

- `files`: `{ filename: string; code: string; language? }[]` (required)
- `showLineNumbers?`, `scrollable?`: boolean; `maxHeight?`: number (default 400)

```mdx
<MultiFileCodeBlock
  files={[
    { filename: 'button.tsx', language: 'tsx', code: `export const Button = () => null;` },
    { filename: 'button.css', language: 'css', code: `.btn { padding: 0.5rem; }` },
  ]}
/>
```

## LanguageTabsCodeBlock

Tabbed, one tab per language.

- `tabs`: `{ label: string; filename: string; code: string; language? }[]` (required)
- `showLineNumbers?`, `scrollable?`: boolean; `maxHeight?`: number (default 400)

```mdx
<LanguageTabsCodeBlock
  tabs={[
    { label: 'cURL', filename: 'req.sh', language: 'bash', code: `curl https://api.example.com` },
    { label: 'Python', filename: 'req.py', language: 'python', code: `import requests` },
  ]}
/>
```

## Mermaid (fenced block)

Author diagrams as a fenced block — **not** the `<Mermaid>` tag:

```mermaid
graph TD
  A[Start] --> B{Choice}
  B -->|Yes| C[Do it]
  B -->|No| D[Skip]
```

## SingleChoiceQuestion

- `id`: string (required, unique per page)
- `prompt`: string (required)
- `choices`: string[] (required)
- `correct`: number (required) — index of the correct choice
- `explanation?`: string

```mdx
<SingleChoiceQuestion id="q1" prompt="Which color space?" choices={['RGB', 'HSL', 'OKLCH']} correct={2} />
```

## MultipleChoiceQuestion

- `id`, `prompt`, `choices` as above
- `correct`: number[] (required) — indices of all correct choices
- `explanation?`: string

```mdx
<MultipleChoiceQuestion id="q2" prompt="Real CLI verbs?" choices={['init', 'export', 'dev']} correct={[0, 1, 2]} />
```

## NumericQuestion

- `id`, `prompt` (required)
- `answer`: number (required)
- `tolerance?`, `unit?`, `explanation?`

```mdx
<NumericQuestion id="q3" prompt="How many chart tokens?" answer={5} unit="tokens" />
```

## Quiz

Grouped, progress-tracking quiz. Each question is a discriminated union by `type`.

- `id`: string (required, unique per page)
- `title?`: string
- `questions`: `Question[]` (required), each one of:
  - `{ id, type: 'single', prompt, choices: string[], correct: number, explanation? }`
  - `{ id, type: 'multiple', prompt, choices: string[], correct: number[], explanation? }`
  - `{ id, type: 'numeric', prompt, answer: number, tolerance?, unit?, explanation? }`

```mdx
<Quiz
  id="chapter-1-quiz"
  title="Chapter 1 review"
  questions={[
    { id: 'q1', type: 'single', prompt: 'Default theme?', choices: ['default', 'rose'], correct: 0 },
    { id: 'q2', type: 'multiple', prompt: 'Real verbs?', choices: ['init', 'build'], correct: [0, 1] },
    { id: 'q3', type: 'numeric', prompt: 'Chart tokens?', answer: 5, unit: 'tokens' },
  ]}
/>
```

## Manim

Renders a manim-web animation from a scene script. The tag props are simple:

- `scene`: string (required) — scene script basename (no extension)
- `width?`: number (default 800)
- `height?`: number (default 450)
- `caption?`: string

```mdx
<Manim scene="square-to-circle" caption="A square morphs into a circle" />
```

**Authoring the scene script is a separate, detailed task — read `components/manim.md`
before writing any scene.** Most LLMs do not know the real `manim-web` API and will
hallucinate methods that do not exist. The deep guide enumerates the real exports.

## Verify

- Every tag used is in the map above (Mermaid via fenced block; never `<Card>`).
- Required props are present (e.g. `SingleChoiceQuestion` needs `id`, `prompt`, `choices`,
  `correct`).
- For `<Manim>`, the scene script exists in a discovery dir and follows `components/manim.md`.
