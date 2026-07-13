# diffbook

A documentation static-site generator delivered as a **pnpm workspace**: a
publishable CLI (`diffbook`) driving an opaque **Astro engine**
(`diffbook-core`), rendered with **Svelte 5 components** (`diffbook-svelte`)
that honor core-defined contracts, and styled by **single-file themes**
(`diffbook-themes`). Your repository stays content-only.

## Quick start

```bash
npx diffbook init     # scaffold diffbook.yaml + docs/ + .diffbook/public/
npx diffbook dev      # live preview
npx diffbook build    # static output -> dist/ (+ Pagefind search index)
```

Or pin diffbook per project:

```bash
npm install -D diffbook
```

## CLI

| Command | Description |
| --- | --- |
| `diffbook init` | Scaffold `diffbook.yaml`, sample `docs/`, `.diffbook/public/`; append `.gitignore`. Does **not** create `.diffbook/components/` or `.diffbook/themes/`. |
| `diffbook dev [--port]` | Live-reload preview (programmatic Astro dev server). |
| `diffbook build` | Render static site to `dist/` and index it with Pagefind. |
| `diffbook export component <Name>` | Copy a component source into `.diffbook/components/` for editing. |
| `diffbook export theme <name>` | Copy a theme CSS into `.diffbook/themes/` for editing. |

## Branding (favicon & logo)

Set branding in `diffbook.yaml`. Each value is a URL (used verbatim) or a
path resolved against `.diffbook/` and copied into the output:

```yaml
title: My Project
logo: public/logo.svg        # -> .diffbook/public/logo.svg
favicon: public/favicon.svg  # -> .diffbook/public/favicon.svg
home:
  cover: public/cover.png
```

`.diffbook/public/` holds **assets** (committed). Component/theme **exports**
(`.diffbook/components/`, `.diffbook/themes/`) are created only by
`diffbook export`.

## Theming

Pick a theme by name (primary customization):

```yaml
theme: anthropic   # default | slate | rose | green | anthropic | openai | lambda | anycloud
```

Override individual tokens with `styles`:

```yaml
theme: default
styles:
  primary: oklch(0.6 0.2 250)
  radius: 0.5rem
```

To edit a theme's full CSS, export it -- the build resolves your copy first:

```bash
diffbook export theme anthropic   # -> .diffbook/themes/anthropic.css
```

## Overriding components

Export a component and edit it; the build prefers your `.diffbook/` copy.
Keep the contract by typing `$props()` with the core interface:

```bash
diffbook export component Sidebar   # -> .diffbook/components/Sidebar.svelte
```

```svelte
<script lang="ts">
  import type { SidebarProps } from "diffbook-core";
  let { nav, currentPath }: SidebarProps = $props();
</script>
```

## Repository layout (monorepo)

```
apps/diffbook      # the published CLI ("diffbook")
libs/core          # "diffbook-core" -- Astro engine, contracts, config, layout
libs/svelte        # "diffbook-svelte" -- components honoring core contracts
libs/themes        # "diffbook-themes" -- single-file CSS themes
docs/              # this repo's own docs (built by `mise run build-docs`)
examples/basic/    # minimal example consumer (smoke target)
```

## Development

This repo uses **mise** for all tasks:

```bash
mise run build         # pnpm -r build (all packages)
mise run test          # pnpm -r test
mise run lint
mise run format-check
mise run build-docs     # build THIS repo's docs site -> dist/ (Pages-ready)
```

The repo dogfoods itself: `mise run build-docs` runs the built CLI against
the root `diffbook.yaml` (`base: /diffbook/`) to produce a GitHub-Pages-ready
`dist/`. (The Pages CI workflow is deferred; deploy `dist/` manually for now.)

## License

MIT
