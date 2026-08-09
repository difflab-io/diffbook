# Initialize A Diffbook

Run `diffbook init` from the book root:

```bash
diffbook init --title "My Team Handbook"
```

It creates `diffbook.yaml` and `docs/index.md`. Configure the book locally:

```yaml
title: My Team Handbook
description: Procedures and product documentation
docs: docs
mode: docs
theme: default
```

`mode: docs` selects the documentation home. `mode: book` selects the book-style landing page. The selected home is at `/` in project and static contexts and at `/:bookSlug` in the registry catalog.

## Develop Or Register

```bash
# Current project only, HMR enabled: home /, documents /$
diffbook dev

# Add a local descriptor, then browse the persistent catalog
diffbook add .
diffbook up
```

`up` serves the catalog at `/`, the registered home at `/:bookSlug`, and documents at `/:bookSlug/$`. `dev` does not need a readable registry and watches only this project's configured docs directory.

Do not edit `~/.diffbook/registry.json` directly. It stores descriptors and timestamps, not book contents.
