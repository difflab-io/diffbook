---
name: diffbook
description: Create, configure, author, register, preview, and export Diffbook documentation books. Triggers on "diffbook init", "diffbook create-page", "diffbook components", "diffbook help", "scaffold a diffbook book", "add a Diffbook page", "register a documentation book", "publish a Diffbook book", or "change Diffbook mode".
license: MIT
compatibility: Works with skills-compatible coding agents. Content-only workflow guidance.
---

# diffbook

Diffbook dispatcher. Parse the requested verb and read the matching workflow. This file only dispatches; the workflow files contain the operating details.

## Rules

- Do not duplicate workflow instructions here.
- Pass all remaining arguments to the selected workflow unchanged.
- Unknown verbs use `references/workflows/help.md`.
- Use the active `diffbook` CLI and `diffbook.yaml` contract only. Do not introduce integration, override-slot, clone, checkout, or registry-content behavior.

## Dispatch

Normalize the first non-flag argument:

| Input | Workflow |
| --- | --- |
| `init`, `scaffold`, `new`, `create` | `init.md` |
| `page`, `write`, `author`, `content`, `create-page` | `create-page.md` |
| `component`, `components` | `components.md` |
| `config`, `configure`, `mode`, `theme`, `catalog`, `preview`, `export`, `help`, or empty | `help.md` |

Read `references/workflows/<workflow>` and follow it. If the requested workflow is absent, read `references/workflows/help.md` and state that the verb is unsupported.

## Workflow Index

| Workflow | Purpose |
| --- | --- |
| `init.md` | Initialize a local book, configure its home mode, and choose `dev` or catalog use. |
| `create-page.md` | Author a Markdown or MDX document in the configured docs directory. |
| `components.md` | Use the retained MDX components without inventing integration behavior. |
| `help.md` | Explain lifecycle commands, route topology, source limits, and publishing. |
