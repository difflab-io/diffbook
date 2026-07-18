---
title: Getting Started
description: Scaffold, preview, and build your first diffbook site.
order: 1
---

# Getting Started

## Scaffold a project

```bash
npx diffbook init
```

`init` scaffolds a pre-wired Astro project: an `astro.config.mjs` with `diffbook({...})`, a `package.json`, a sample `book/` tree, the brand favicon under `.diffbook/assets/`, and `.gitignore` entries. To customize a component or theme, drop a `.diffbook/components/<Name>.tsx` or `.diffbook/themes/<name>.css` override, or run `diffbook export` to copy the shipped routes/layout and slot components into `.diffbook/` (see [Components](/api/components) and [Theming](/api/theming)).

Pass flags to skip the prompts (useful in scripts / CI, where there's no TTY):

| Flag             | Description                                                                          |
| ---------------- | ------------------------------------------------------------------------------------ |
| `--title <name>` | Site title (skips the title prompt).                                                 |
| `--theme <name>` | Theme name (skips the theme prompt); must be a bundled theme.                        |
| `--yes`, `-y`    | Non-interactive: accept the defaults (`My Docs`, `default`) for anything not passed. |

```bash
npx diffbook init --title "My Docs" --theme anthropic --yes
```

Already have an Astro project? Add the integration instead:

```bash
npm install astro-diffbook astro
```

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import diffbook from 'astro-diffbook';

export default defineConfig({
  integrations: [diffbook({ title: 'My Docs', contentPath: './book', theme: 'anthropic' })],
});
```

`astro-diffbook` bundles `@astrojs/mdx` and `@astrojs/react`, so those don't need separate installs.

## Preview

```bash
npx diffbook dev      # live-reload preview at http://localhost:4321
```

Runs `astro dev` against your `book/` with live reload.

## Build

```bash
npx diffbook build    # static site to dist/ (+ Pagefind search index)
```

Renders a static site to `dist/` and runs Pagefind over the output to produce the search index. Deploy `dist/` to any static host.

## Deploy under a sub-path

For GitHub Project Pages (served at `https://<user>.github.io/<repo>/`), set `site` + `base` in `astro.config.mjs`:

```js
export default defineConfig({
  site: 'https://<user>.github.io',
  base: '/<repo>',
  integrations: [diffbook({/* ... */})],
});
```

diffbook threads Astro's resolved base path through every emitted URL and asset link.

## Author content

Write Markdown or MDX in your content directory (default `book/`, configurable via the `contentPath` option). Per-page frontmatter controls the sidebar and metadata:

```markdown
---
title: Configuration
order: 1
author: Jane Doe
---

# Configuration

Your content...
```

Nested directories become sidebar chapters automatically. See [Configuration](/api/configuration) for all options.

## Agent skill

The repo ships a Claude Code skill at [`skills/diffbook/`](../skills/diffbook/SKILL.md) that teaches a coding agent to drive diffbook end-to-end. It follows the standard dispatcher convention — a `SKILL.md` that routes to `references/workflows/{init,customize,author,help}.md` — so an agent can scaffold a site, tune config and themes, and author pages with the right MDX components without guessing at the API. Point your agent at `skills/diffbook/SKILL.md` (verbs: `init`, `customize`, `author`, `help`).

## Next steps

- [Features](/features) -- see every component in action
- [Configuration](/api/configuration) -- all integration options
- [Theming](/api/theming) -- themes and design tokens
- [FAQ](/faq) -- common questions answered
