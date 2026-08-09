---
title: Infrastructure
order: 31
audience: private
---

# Infrastructure

GitHub Actions installs the configured mise toolchain, restores the pnpm store, and runs the same `mise run` tasks used locally. CI executes format checking, linting, workspace tests, and `mise run build:pages`.

The Pages workflow triggers for changes to the repository book (`docs/`, `diffbook.yaml`), app, packages, task files, or its workflow. It uploads `dist-site/` with `actions/upload-pages-artifact` and deploys it with `actions/deploy-pages` using `contents: read`, `pages: write`, and `id-token: write`.

The artifact is a project-scoped static export built from the checked-out root. It does not read a runner's `~/.diffbook/registry.json`, cannot show that runner's catalog, and cannot become a mutable multi-user catalog after deployment.
