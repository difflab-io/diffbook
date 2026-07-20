---
title: Authoring
description: Create pages, use MDX components, and write Manim animations correctly.
order: 3
---

# Authoring

diffbook pages are Markdown. Reach for interactive components only when a page needs them.

## Choose `.md` or `.mdx`

- **`.md`** — prose, headings, lists, tables, blockquotes, task lists, fenced code, math,
  and ` ```mermaid ` diagrams. This is the default; plain fenced code already gets a copy
  button and mermaid fences already render as diagrams — no component tags required.
- **`.mdx`** — everything `.md` can do, plus component tags (`<Chart>`, `<Quiz>`, `<Manim>`,
  `<YouTube>`, `<Notice>`, …). Use it only when the page needs a component.

Rule of thumb: if you would not write a component tag, keep the page `.md`.

## Frontmatter, ordering, and the sidebar

Per-page frontmatter (all optional): `title`, `date`, `author`, `order`, `description`,
`label`, `hidden`, `draft`, `cover`, `slug`.

```markdown
---
title: My Page
description: A brief summary.
order: 3
---
```

Sidebar order comes from each page's `order` under the default `sidebar: "auto"`. Nested
folders become chapters (each needs an `index.md`; set the chapter `label`/`order` there).
For an explicit tree, add a `book/SUMMARY.md` or set `sidebar` in `astro.config.mjs`. The
on-this-page TOC follows the page's headings.

## Standard Markdown and math

All standard Markdown works in both `.md` and `.mdx`. Math is KaTeX with backslash
delimiters — inline `\( … \)`, display `\[ … \]` (do not use `$…$`):

```markdown
Inline \( \sqrt{x^2 + y^2} \) and display \[ \sum_{i=1}^{n} i = \frac{n(n+1)}{2} \].
```

## Using components

The MDX content components (auto-available, no import) and their full prop APIs are in the
[Components reference](/api/components). Do not use `<Card>` as page content — it is a
layout/slot component.

## Manim animations

`<Manim scene="my-scene" />` renders a manim-web animation. The tag is simple, but the
**scene script** has a precise contract — and manim-web's API is easy to get wrong.

Put scene scripts in `.diffbook/assets/` (preferred) or `<contentPath>/.assets/`. The
`scene` prop is the file basename without extension.

A scene exports a default `async` function that receives a `Scene` and drives it with real
`manim-web` classes and animations:

```ts
import { type Scene, Square, Circle, Create, ReplacementTransform } from 'manim-web';

export default async function squareToCircle(scene: Scene): Promise<void> {
  const square = new Square({ sideLength: 2, color: '#58c4dc' });
  await scene.play(new Create(square));

  const circle = new Circle({ radius: 1.2, color: '#f97316' });
  await scene.play(new ReplacementTransform(square, circle));
}
```

Then reference it:

```mdx
<Manim scene="square-to-circle" caption="A square morphs into a circle" />
```

### Manim rules that prevent broken animations

- Import `type Scene` from `manim-web`; **never** declare your own `interface Scene`.
- The `Scene` methods you call are exactly `play`, `wait`, `add`, `remove`, `clear`. There
  is **no** `scene.circle()`, `scene.line()`, `scene.text()`, or `scene.moveTo()` — shapes
  are classes you `new` (e.g. `new Circle(...)`, `new Text({ text: '…' })`).
- Create shapes with `new <Class>(options)` and animate them by passing an animation
  instance to `scene.play(...)` (e.g. `new Create(...)`, `new ReplacementTransform(a, b)`,
  `new FadeIn(...)`, `new Write(...)`).
- End on a visible mobject so the final frame isn't blank; `await` every `scene.play` /
  `scene.wait`.
- If you're unsure a symbol exists, it's in `manim-web`'s type declarations — use only
  documented exports rather than guessing.

## Preview

```bash
npx diffbook dev
```
