---
name: diffbook
description: "Scaffold, customize, and author diffbook documentation sites (the astro-diffbook integration + diffbook CLI + diffbook-ui MDX components). Triggers on: 'diffbook init', 'diffbook customize', 'diffbook author', 'diffbook help', 'scaffold a diffbook site', 'add a diffbook page', 'change diffbook theme', 'override a diffbook component', 'add an MDX component to docs'."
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
  "write")      VERB="author" ;;     # /diffbook write → author
  "page")       VERB="author" ;;     # /diffbook page → author
  "content")    VERB="author" ;;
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
| author    | `references/workflows/author.md`    | Write pages and chapters: frontmatter, navigation order, and every MDX content component with real examples. |
| help      | `references/workflows/help.md`      | Print the verb reference.                                                                                    |
