---
title: Development Guide
order: 30
audience: private
---

# Development Guide

Install the toolchain with `mise install` and dependencies with `mise run install`. Use the task runner for local checks:

```bash
mise run format
mise run build
mise run lint
mise run test
mise run build:pages
```

`mise run dev` starts the root-routed project server. `mise run build:pages` builds `dist-site/` through `diffbook export --project . --out dist-site --base /diffbook/`, matching the Pages artifact model.

Do not add retired-framework source, dependency, task, or test paths to the active workspace. The historical implementation is available only in the legacy archive.
