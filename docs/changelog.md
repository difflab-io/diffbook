---
title: Changelog
order: 51
---

# Changelog

## Unreleased — Standalone Reader

The standalone reader replaces the previous Astro-based integration. It ships as a self-contained app with no framework dependency for the book author.

**New**

- `diffbook dev` now serves the current project directly at `http://localhost:3000/` with live reloading scoped to the project's docs directory.
- `diffbook up` starts a catalog server that hosts all registered books under their slug paths.
- `diffbook preview` and `diffbook export` produce static sites with no server-side runtime.
- `mode: book` — a cover-page layout with a numbered table of contents and hero section.
- `mode: docs` — the classic sidebar-driven documentation layout (unchanged from the Astro version).
- Over 60 built-in themes with reader-controlled appearance panel (theme + light/dark/system mode).
- `audience: private` frontmatter hides a page from navigation while keeping it accessible by URL.

**Preserved from previous versions**

- Markdown and MDX content with full GFM support (tables, task lists, strikethrough).
- KaTeX math rendering with `\( inline \)` and `\[ display \]` delimiters.
- Shiki syntax highlighting for 200+ languages.
- Mermaid diagram rendering in both fenced blocks and `<Mermaid>` component.
- All interactive MDX components: `Notice`, `QA`, `Figure`, `Bookmark`, `YoutubeVideo`, `Manim`, `Chart`, `Quiz`, question types, and code block variants.

---

## 0.9.5

- Soft-wrap all Markdown prose in the source repository for cleaner diffs.

## 0.9.4

- Fixed a cold-start issue that caused React to be bundled twice in `diffbook dev`, preventing islands from hydrating.

## 0.9.3

- Pre-bundled consumer CJS dependencies to fix module resolution in some environments.
- Expanded Shiki language support to cover additional languages.
- Added Open Graph image generation for documentation pages.

## 0.9.2

- Pre-bundled CJS dependencies to fix React islands hydration in `diffbook dev`.

## 0.9.1

- Fixed KaTeX math rendering for block and inline expressions.
- Added backward-compatibility support for `docs/_animations` directories (used by the `ed` skill).

## 0.9.0

- `diffbook dev` now runs the project-local app instead of a globally resolved one, ensuring version consistency.

## 0.8.0

- Added `CodeBlockCopy`, `MultiFileCodeBlock`, and `LanguageTabsCodeBlock` components for richer code display.

For full commit history, see the [repository changelog](https://github.com/cloudvoyant/diffbook/blob/main/CHANGELOG.md).
