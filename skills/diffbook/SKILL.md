---
name: diffbook
description: "Scaffold, customize, and author diffbook documentation sites (the astro-diffbook integration + diffbook CLI + diffbook-ui MDX components). Triggers on: 'diffbook init', 'diffbook customize', 'diffbook create-page', 'diffbook components', 'diffbook help', 'scaffold a diffbook site', 'add a diffbook page', 'author a diffbook page', 'write a manim animation', 'change diffbook theme', 'override a diffbook component', 'add an MDX component to docs'."
license: MIT
compatibility: Works on Claude Code. Content-only skill (markdown workflow files).
---

# diffbook

diffbook dispatcher. Parse the verb from the user's command and route to the matching workflow file. This file **only** parses args and dispatches — never execute workflow logic here.

## Critical Rules

- **Never execute workflow logic here** — this file only parses args and dispatches.
- **Unknown verb → run `help.md`** — never error silently.
- **Pass all remaining args through** — the workflow receives `$REMAINING_ARGS` unchanged.
- **Workflow files are authoritative** — do not duplicate their content here.
- **Match the current source** — every diffbook fact lives in the workflow files and reflects the current release. Do not invent config keys, CLI verbs, or components.

## Step 0: Parse Arguments

```bash
VERB="[first non-flag argument, or empty]"
REMAINING_ARGS="[everything after VERB, preserving order and flags]"

# Normalise aliases
case "$VERB" in
  "")           VERB="help" ;;
  "scaffold")   VERB="init" ;;       # /diffbook scaffold → init
  "new")        VERB="init" ;;       # /diffbook new → init
  "create")     VERB="init" ;;       # /diffbook create → init
  "config")     VERB="customize" ;;  # /diffbook config → customize
  "configure")  VERB="customize" ;;
  "theme")      VERB="customize" ;;  # /diffbook theme → customize
  "export")     VERB="customize" ;;  # /diffbook export → customize
  "override")   VERB="customize" ;;
  "write")      VERB="create-page" ;;   # /diffbook write → create-page
  "page")       VERB="create-page" ;;   # /diffbook page → create-page
  "content")    VERB="create-page" ;;
  "author")     VERB="create-page" ;;   # back-compat: old verb → create-page
  "component")  VERB="components" ;;     # /diffbook component → components
  "components") VERB="components" ;;
esac
```

## Step 1: Dispatch to Workflow

Read and execute `references/workflows/{VERB}.md`, passing `$REMAINING_ARGS` as the argument string.

If `references/workflows/{VERB}.md` does not exist, fall back to `references/workflows/help.md` and note the unknown verb.

## Workflow Index

| Verb      | File                                | Purpose                                                                                                      |
| --------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| init      | `references/workflows/init.md`      | Scaffold a new diffbook site (or add the integration to an existing Astro project) and run it.               |
| customize | `references/workflows/customize.md` | Tune the config surface, switch/override themes, override slot components, and export routes/layout.          |
| create-page | `references/workflows/create-page.md` | Create one page: choose `.md` (prose) or `.mdx` (interactive), frontmatter, ordering, sidebar, standard markdown, math. |
| components  | `references/workflows/components.md`   | Codified API + one worked example for each MDX content component; delegates Manim scene authoring to `references/components/manim.md`. |
| help        | `references/workflows/help.md`        | Print the verb reference.                                                                                    |
