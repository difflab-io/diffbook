---
title: FAQ
description: Frequently asked questions about diffbook.
order: 4
---

# FAQ

Common questions about using diffbook, answered.

## How do I change the theme?

Set the `theme` key in your `diffbook({...})` options to any built-in theme name (`default`, `slate`, `rose`, `green`, `graphite`, `vitepress`, `supabase`, `anthropic`, `openai`, `lambda`, `anycloud`). Enable the live theme picker by adding `themePicker: true`:

```js
diffbook({
  theme: 'anthropic',
  themePicker: true,
});
```

See [Theming](/api/theming) for the full token model and custom themes.

## Which directory do I put my Markdown in?

By default, diffbook reads from a `book/` directory in your project root. Change this with the `contentPath` option:

```js
diffbook({
  title: 'My Docs',
  contentPath: 'content',    // reads from content/ instead of book/
});
```

Set `contentPath: "."` to use the project root itself.

## How do nested directories and chapters work?

Create subdirectories inside your content folder. Each subdirectory becomes a chapter in the sidebar and book TOC:

```
book/
  getting-started.md
  api/
    index.md          # chapter landing page
    configuration.md
    theming.md
```

The directory's `index.md` serves as the chapter landing page. Give the chapter a custom label and sort order by adding `label` and `order` to the `index.md` frontmatter:

```markdown
---
title: API Overview
label: API
order: 3
---
```

## How do I add a manim animation scene?

Animations use [manim-web](https://github.com/maloyan/manim-web), which is an optional dependency — install it in your project first (`npm install manim-web`) so the import resolves and you get types.

Create a `.ts` or `.js` file in one of the asset directories — `.diffbook/assets/` or `<contentRoot>/.assets/` (e.g. `book/.assets/my-scene.ts`). The file must export a default async function that receives a manim-web `Scene`:

> Prefer `.diffbook/assets/` (or `<docsRoot>/.assets/`) for scenes. `.diffbook/public/` is also scanned, but it doubles as Astro's `publicDir` — files there are copied verbatim into the build, so a scene placed there also ships as a raw `.ts`/`.js` file in `dist/`.

```typescript
import { type Scene, Square, Create, FadeOut } from 'manim-web';

export default async function myScene(scene: Scene): Promise<void> {
  const sq = new Square({ sideLength: 2, color: '#58c4dc' });
  await scene.play(new Create(sq));
  await scene.play(new FadeOut(sq));
}
```

Then reference it in your `.mdx` file:

```mdx
<Manim scene="my-scene" caption="A custom animation" />
```

The scene name is the file basename without the extension. A plain top-level `import` is fine — scene files are only loaded when a page actually renders a `<Manim>`, so three.js and manim-web are lazy-loaded regardless (never bundled into pages that don't use an animation).

## How do I customize the landing page?

The landing page is a hero (heading + tagline + optional cover and CTA buttons) followed by cards for your top-level pages. The heading and tagline come from the top-level `title` and `tagline`; add a cover, actions, or a notice banner via the `home` block:

```js
diffbook({
  title: 'My Textbook',
  tagline: 'A comprehensive guide.',
  home: {
    cover: 'cover.png',
    actions: [{ text: 'Start Reading', link: '/getting-started' }],
  },
});
```

To change the layout itself, run `diffbook export app` and edit the copied route/layout under `.diffbook/app/`.

## Can I use `.md` files or do I need `.mdx`?

Both work. Use `.md` for pages with only standard Markdown. Use `.mdx` when you need interactive components (charts, quizzes, YouTube embeds, etc.) since those require JSX syntax.

## How does search work?

`diffbook build` indexes your site with Pagefind and the navbar search box (triggered by the magnifying glass icon or the keyboard shortcut) queries the index. Search results appear after a build; in `dev` mode it shows a hint that the index is built on `diffbook build`.
