# diffbook — customize

Tune the config surface, switch or override themes, override slot components, and export the shipped routes/layout. Facts below are from `packages/astro-diffbook/src/options.ts`, `packages/astro-diffbook/src/themes/`, and `packages/diffbook/src/commands/export.ts`.

## Config surface (astro.config.mjs)

Configuration is the typed options object passed to `diffbook({...})` in `astro.config.mjs` — this is the canonical surface, validated by diffbook's schema. **Unknown keys are rejected with a typed `ConfigError`.** The same keys may also be supplied via a `diffbook.yaml` at the project root, read only as a fallback when no inline options are passed.

These are **all** the top-level options. Do not invent others.

| Key           | Type                    | Default     | Description                                                       |
| ------------- | ----------------------- | ----------- | ----------------------------------------------------------------- |
| `title`       | string                  | required    | Site title (navbar, `<title>`, landing heading).                  |
| `tagline`     | string                  | —           | Subtitle under the landing heading (falls back to `description`). |
| `description` | string                  | —           | `<meta name="description">`.                                      |
| `favicon`     | string                  | —           | URL, or a bare filename in an asset dir.                          |
| `logo`        | string                  | —           | URL, or a `.diffbook/`-relative path (navbar).                    |
| `contentPath` | string                  | `"./book"`  | Content root, relative to cwd (`"."` = repo root).                |
| `base`        | string                  | —           | Deploy sub-path, e.g. `"/my-project/"`.                           |
| `srcExclude`  | string[]                | —           | Glob patterns to exclude from the content tree.                   |
| `home`        | object                  | `{}`        | Landing page settings (see below).                                |
| `theme`       | string                  | `"default"` | Theme registry name.                                              |
| `themePicker` | boolean                 | `false`     | Show the theme-picker palette button in the navbar.               |
| `styles`      | Record<string,string>   | —           | Token overrides (CSS var name → value).                           |
| `github`      | string                  | —           | GitHub repository URL (shows a navbar link).                      |
| `badge`       | string                  | —           | Optional badge string.                                            |
| `nav`         | array                   | —           | Top navigation links: `{ text, link }[]`.                         |
| `sidebar`     | `"auto"` \| `NavNode[]` | `"auto"`    | Auto-derived tree, or an explicit node tree (see Navigation).     |

`home` sub-keys: `home.cover` (string — cover image beside the hero), `home.actions` (`{ text, link }[]` — CTA buttons), `home.notice` (`{ variant, title, body }` — a banner above the hero), `home.author` (string — falls back to the GitHub owner).

> **Deprecated alias — `docs` → `contentPath`.** The published `0.7.0` named the content-root option `docs`; it was renamed to `contentPath`. `docs` still works as a deprecated alias: if a config sets `docs` and not `contentPath`, diffbook uses it and logs a one-time deprecation warning. Prefer `contentPath` in new configs; when both are present, `contentPath` wins.

> **Important — there is no TOC/heading-depth option.** diffbook does **not** expose `mode`, `toc`, `bookTocDepth`, or `tocMaxIncludedHeadingLevel`. Those keys do not exist in the schema; adding one triggers a `ConfigError`. Navigation is controlled only by the `sidebar` option and per-page `order` frontmatter (see below).

## Navigation

The sidebar is the single navigation control. Two modes:

1. **`sidebar: "auto"` (default)** — the sidebar is auto-derived from the `book/` tree and each page's `order` frontmatter. A nested folder becomes a chapter; its `index.md` is the chapter landing page and can set `label`/`order`. You can also add a `book/SUMMARY.md` (mdBook/GitBook syntax) to define an explicit order:

   ```markdown
   # Summary

   - [Home](/)
   - [Getting Started](/getting-started)
   - [Configuration](/configuration)
   ```

2. **Explicit `NavNode[]`** — pass an array of nodes. Each node is `{ label, link?, order?, items? }` where `items` is a nested `NavNode[]`:

   ```js
   diffbook({
     title: 'My Docs',
     sidebar: [
       { label: 'Home', link: '/' },
       {
         label: 'Guides',
         order: 1,
         items: [
           { label: 'Getting Started', link: '/getting-started' },
           { label: 'Configuration', link: '/configuration' },
         ],
       },
     ],
   });
   ```

To control ordering without hand-writing a full tree, keep `sidebar: "auto"` and set `order` in each page's frontmatter (see `author.md`).

## Branding assets

`favicon`, `logo`, and `home.cover` accept either a URL (`https://…`, `//…`, or `/abs`) used verbatim, or a **bare filename** resolved from the conventional asset directories:

- `.diffbook/assets/`
- `.diffbook/public/`
- `<contentRoot>/.assets/`

You never put `public`, `assets`, or `.assets` in the value — drop the file in any of those dirs and reference it by name:

```yaml
logo: logo.svg
favicon: favicon.svg
home:
  cover: cover.png
```

## Themes

Setting `theme` is the primary customization. Pick any bundled theme:

```js
diffbook({ theme: 'anthropic' });
```

Bundled themes: `default`, `slate`, `rose`, `green`, `graphite`, `vitepress`, `anthropic`, `openai`, `lambda`, `anycloud`, `supabase`. Each is a single CSS file of OKLCH tokens with light and dark variants. Set `themePicker: true` to add a navbar palette button that switches themes live (persisted across reloads).

### Custom theme

Drop a CSS file at `.diffbook/themes/<name>.css` and reference it by `theme: '<name>'`. For one-off token tweaks without a whole theme file, use the `styles` record (CSS var name → value), e.g. `styles: { '--primary': 'oklch(0.6 0.2 260)' }`.

## Override a slot (layout) component

The **layout / slot components** are distinct from MDX content components. The override slots are: `Sidebar`, `Navbar`, `Hero`, `Card`, `OnThisPage`, `CodeBlock`, `Search`. To override one, drop a `.diffbook/components/<Name>.tsx` file — for example `.diffbook/components/Navbar.tsx`. diffbook resolves your version instead of the shipped one.

## Export shipped routes / layout / components

Use `diffbook export` to copy the shipped source into `.diffbook/` for deeper edits. There are exactly **two export targets**:

- `app` — the routes + `DocsLayout`, copied into `.diffbook/app/`.
- `components` — the override-slot React components (the seven slots above), copied into `.diffbook/components/`.

```bash
npx diffbook export                 # exports both targets
npx diffbook export components      # only the slot components
npx diffbook export app --force     # overwrite existing exported files
```

`export` skips files that already exist unless you pass `--force` / `-f`. Edit the copies under `.diffbook/` to override the shipped defaults. Only export what you intend to modify — un-exported pieces keep tracking the installed package version.

## Verify

- Run `npx diffbook dev` after any config change; a `ConfigError` means an unknown or misspelled option key.
- Confirm only real keys from the table above are present (no `mode` / `toc` / `bookTocDepth` / `tocMaxIncludedHeadingLevel`).
