---
title: Changelog
description: Notable changes to diffbook.
order: 5
---

# Changelog

Notable, user-facing changes. For the full commit-level history, see the
[repository CHANGELOG](https://github.com/cloudvoyant/diffbook/blob/main/CHANGELOG.md).

## Unreleased — Smart textbooks

A large content release that turns diffbook into a richer "online textbook."

### Added

- **Rich content components**, auto-available in any `.mdx` file with no import:
  - `Mermaid` — diagrams from fenced ` ```mermaid ` blocks, theme-aware (light/dark and the active palette).
  - `Chart` — line, bar, area, and pie charts (Recharts) coloured from the `--chart-1..5` theme tokens.
  - `Quiz`, plus standalone `SingleChoiceQuestion`, `MultipleChoiceQuestion`, and `NumericQuestion` — scored, keyboard-accessible, with progress persisted across reloads.
  - `YouTube` — a lazy facade embed with a description and clickable timestamp chapters.
  - `Bookmark` — Open Graph link cards, fetched and cached at build time (no client requests).
  - `Manim` — WebGL animations authored as [manim-web](https://github.com/maloyan/manim-web) scene scripts in an asset dir (e.g. `docs/.assets/`).
  - `QA` — a revealable question/answer, and `Figure` — a captioned image.
- **Previous / next** links at the foot of every documentation page.
- **Nested documentation directories** with per-chapter metadata (a directory `index.md`'s frontmatter `label` and `order`).
- A cover image can be supplied via `home.cover` (a URL or an asset filename), with author attribution (`home.author`, defaulting to the configured GitHub owner).
- **`diffbook export`** — copy the shipped `app/` routes, `DocsLayout`, and slot components into `.diffbook/` to override them.
- **Conventional asset directories** — `favicon`, `logo`, `home.cover`, and Manim scene scripts resolve from `.diffbook/assets/`, `.diffbook/public/`, or `<docsRoot>/.assets/` by a bare filename (no `public`/`assets` prefix needed).

### Changed

- Interactive MDX components hydrate as lazy client islands, so heavy libraries (three.js, Recharts, Mermaid) load only on the pages that use them.
- Documentation reorganised into Getting Started → Features → API → FAQ → Changelog.
- The landing heading/tagline now come from the top-level `title`/`tagline` (falling back to `description`); `home.title`/`home.tagline` are gone.

### Removed

- `home.mode` and the book-style landing, `home.toc`, and `home.bookTocDepth` — the hero + cards landing is the single landing. Remove these keys from your config.

## 0.3.0

- `diffbook init` gained `--title`, `--theme`, and `--yes` flags for non-interactive scaffolding.

## 0.2.0

- Migrated the component layer from Svelte to React and introduced the `diffbook-ui` component library.

## 0.1.0

- Initial release: an Astro integration for themable, git-based documentation sites.
