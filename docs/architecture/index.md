---
title: Architecture
order: 20
audience: private
---

# Architecture

Diffbook has four active workspaces: the `libs/diffbook-core` filesystem and descriptor contracts, the `apps/diffbook` CLI runtime, the private `libs/ui` Helical-style components, and the `apps/book` application (with browser BDD tests under `e2e/book`).

The app has three source modes. Registry mode drives `diffbook up`: the root route is a descriptor catalog and a selected book is routed below `/:bookSlug`. Project mode drives `diffbook dev`: it reads `process.cwd()` directly and keeps all book routes rooted at `/`. Static mode drives `preview` and `export`: it renders one named project and has no registry or watcher dependency.

Read [Registry](/architecture/registry) and [Sources](/architecture/sources) for the storage and resolution boundaries.
