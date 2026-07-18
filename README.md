# diffbook

> **⚠️ Experimental — work in progress.** diffbook is pre-1.0 and under active development. The API, themes, and package layout may change without notice, and it isn't recommended for production yet.

Themable documentation sites for Astro. diffbook ships as two npm packages:

- **`astro-diffbook`** — an Astro integration you add to `astro.config`. It injects the routes, the React-island theme (navbar, sidebar, search, TOC), single-file OKLCH themes, and the markdown/Shiki pipeline. `astro` is a peer dependency.
- **`diffbook`** — a small CLI that scaffolds a pre-wired Astro project and proxies `astro dev` / `astro build`.

Your repository stays content-only: write markdown in `docs/`, pick a theme, ship.

## Quick start

Scaffold a ready-to-run Astro project:

```bash
npx diffbook init     # astro.config.mjs + docs/ + .diffbook/public/ + .gitignore
npx diffbook dev      # astro dev (live preview)
npx diffbook build    # astro build -> dist/ (+ Pagefind search index)
```

Already have an Astro project? Add the integration directly:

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

`astro-diffbook` bundles `@astrojs/mdx` and `@astrojs/react`, so you don't install those separately.

## CLI

| Command                 | Description                                                                                         |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| `diffbook init`         | Scaffold a pre-wired Astro project: `astro.config.mjs`, `docs/`, `.diffbook/public/`, `.gitignore`. |
| `diffbook dev [args]`   | Proxy to the project's local `astro dev` (live-reload preview).                                     |
| `diffbook build [args]` | Proxy to the project's local `astro build` + Pagefind indexing.                                     |

## Configuration

Typed options passed to `diffbook({...})` in `astro.config.mjs` are canonical (fully typed and IDE-completed):

```js
diffbook({
  title: 'My Docs',
  docs: 'docs', // content root
  theme: 'anthropic', // see Theming
  themePicker: true, // navbar theme switcher (off by default — opt in here)
  github: 'https://github.com/me/my-docs',
  nav: [{ text: 'Guide', link: '/getting-started' }],
  home: { title: 'My Docs', tagline: 'Docs that ship', actions: [/* ... */] },
});
```

A `diffbook.yaml` at the project root is read only as a **fallback** when `diffbook()` is called with no inline options. See `docs/examples/diffbook.yaml`.

### Branding (favicon & logo)

Set `favicon` / `logo` in the options (or `diffbook.yaml`). Each value is a URL (used verbatim) or a path resolved against `.diffbook/public/` and copied into the output. With no `logo`, the navbar shows the built-in diffbook mark. `.diffbook/public/` holds committed assets.

## Theming

Pick a theme by name — the primary customization:

```js
diffbook({ theme: 'anthropic' });
// default | slate | rose | green | graphite | vitepress
// anthropic | openai | lambda | anycloud | supabase
```

Themes use the canonical shadcn OKLCH token set, so they're easy to override. Override individual tokens with `styles`:

```js
diffbook({ theme: 'default', styles: { primary: 'oklch(0.6 0.2 250)', radius: '0.5rem' } });
```

To replace a theme's full CSS, drop a file at `.diffbook/themes/<name>.css` — the build resolves your copy first (no export step needed).

## Overriding components

Drop a `.diffbook/components/<Name>.tsx` file; the build prefers your copy over the packaged one. Keep the contract by typing the component's props with its exported interface:

```tsx
import type { SidebarProps } from 'astro-diffbook';

export default function Sidebar({ nav, currentPath }: SidebarProps) {
  // your markup — same inputs/outputs as the default Sidebar
}
```

## Repository layout (monorepo)

```
packages/astro-diffbook  # "astro-diffbook" -- the Astro integration (routes, React
                         #   components, single-file OKLCH themes, vite plugin)
packages/diffbook        # "diffbook" -- the CLI (scaffold + astro dev/build proxy)
docs/                    # this repo's own docs (built by `mise run build-docs`)
docs/examples/           # example configs (e.g. the diffbook.yaml fallback surface)
skills/diffbook/         # Claude Code agent skill for driving diffbook (SKILL.md + workflows)
```

An in-repo [Claude Code skill](skills/diffbook/SKILL.md) teaches a coding agent to scaffold, customize, and author a diffbook site against the current API. Point your agent at `skills/diffbook/SKILL.md` (verbs: `init`, `customize`, `author`, `help`).

## Development

This repo uses **mise** for all tasks:

```bash
mise run build         # pnpm -r build (all packages)
mise run test          # pnpm -r test
mise run lint
mise run format-check
mise run build-docs    # build THIS repo's docs site -> dist/ (Pages-ready)
```

The repo dogfoods itself: `mise run build-docs` builds this repo's docs through the `astro-diffbook` integration using the inline typed options in `astro.config.mjs`, producing a GitHub-Pages-ready `dist/`. The Pages deploy runs in CI (`.github/workflows/deploy-pages.yml`).

## Publishing

Both packages are versioned in lockstep (`version.txt` is the single source of truth, fanned into each `package.json` by `mise-tasks/set-version`). Stable releases publish on `main` via semantic-release; RC builds publish to the `next` dist-tag. diffbook stays on major version 0.

## License

MIT
