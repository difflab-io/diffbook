---
title: Sources
order: 22
audience: private
---

# Sources

`LocalBookSource` resolves a book root, reads its `diffbook.yaml`, and serves its configured `docs` directory. The configured directory must stay within the book root. Markdown and MDX files form the document tree; directory `index` or `README` files resolve to their directory route.

`diffbook add <path>` registers this local descriptor. `diffbook add <git-url> --git [--ref <ref>] [--subdirectory <path>]` stores a Git descriptor only. Git sources intentionally raise `GitBookUnavailableError` until a future importer is designed; no clone or checkout occurs today.

The source boundary keeps catalog discovery separate from content ownership. A static export reads the explicit `--project` source only, never another registered book or a user's global registry.
