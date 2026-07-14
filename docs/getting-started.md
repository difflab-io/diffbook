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

`init` scaffolds a pre-wired Astro project: an `astro.config.mjs` with
`diffbook({...})`, a `package.json`, a sample `docs/` tree, the brand favicon
under `.diffbook/public/`, and `.gitignore` entries. To customize a component or
theme, drop a `.diffbook/components/<Name>.svelte` or `.diffbook/themes/<name>.css`
override (see [components](/components) and [theming](/theming)).

Already have an Astro project? Add the integration instead:

```bash
npm install astro-diffbook astro
```

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import diffbook from 'astro-diffbook';

export default defineConfig({
  integrations: [diffbook({ title: 'My Docs', docs: 'docs', theme: 'anthropic' })],
});
```

`astro-diffbook` bundles `@astrojs/mdx` and `@astrojs/svelte`, so those don't need
separate installs.

## Preview

```bash
npm run dev   # astro dev (or: npx diffbook dev)
```

Runs `astro dev` against your `docs/` with live reload.

## Build

```bash
npm run build   # astro build + pagefind (or: npx diffbook build)
```

Renders a static site to `dist/` and runs Pagefind over the output to
produce the search index. Deploy `dist/` to any static host.

## Deploy under a sub-path

For GitHub Project Pages (served at `https://<user>.github.io/<repo>/`),
set `site` + `base` in `astro.config.mjs`:

```js
export default defineConfig({
  site: 'https://<user>.github.io',
  base: '/<repo>',
  integrations: [diffbook({/* ... */})],
});
```

diffbook threads Astro's resolved base path through every emitted URL and asset link.
