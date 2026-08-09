# Diffbook Help

Diffbook has one per-book `diffbook.yaml`, a descriptor-only global registry, and three serving contexts.

| Command | What it does | Routes |
| --- | --- | --- |
| `diffbook init` | Creates a local config and `docs/index.md`. | No server. |
| `diffbook dev` | Serves the current project with scoped HMR. | Home `/`; documents `/$`. |
| `diffbook up` | Starts the managed descriptor catalog. | Catalog `/`; book `/:bookSlug`; documents `/:bookSlug/$`. |
| `diffbook down`, `status`, `open` | Manage or open the catalog server. | Catalog server only. |
| `diffbook preview` | Exports the current project to a disposable directory and serves it in the foreground. | Home `/`; documents `/$`. |
| `diffbook export --project [dir] --out <dir> --base <path>` | Writes reproducible static output for one explicit project. | Root project routes below `--base`. |
| `diffbook books` | Lists registered descriptors. | No server. |
| `diffbook add <path>` | Registers a local book descriptor. | Appears in `up` catalog. |
| `diffbook add <url> --git [--ref <ref>] [--subdirectory <path>]` | Stores Git metadata. | Unavailable until an importer exists. |

`mode: docs` and `mode: book` are per-book homepage choices. They affect the active home composition, not the route shape: catalog homes stay at `/:bookSlug`; project, preview, and static homes stay at `/` under the selected base.

The registry at `${DIFFBOOK_HOME:-~/.diffbook}/registry.json` stores only descriptors. Static output never reads a deployer's or visitor's registry, so `export` cannot publish a mutable catalog. Git descriptors are deliberately not cloned or checked out; use a local checkout with `diffbook add <path>` to serve a Git-backed book today.
