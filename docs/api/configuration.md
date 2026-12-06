---
title: Configuration
order: 10
---

# Configuration

Each book owns a `diffbook.yaml` at its root. Configuration is local to the book; the registry does not replace it.

```yaml
title: My Team Handbook
description: Procedures and product documentation
docs: handbook
mode: docs
theme: default
repo: https://github.com/example/handbook
nav:
  - text: Repository
    link: https://github.com/example/handbook
home:
  tagline: Documentation that stays with the team
```

| Key | Default | Meaning |
| --- | --- | --- |
| `title` | project directory name | Display name for the book. |
| `description` | none | Book summary. |
| `logo` | none | Navbar logo image URL or repo-relative asset path. |
| `favicon` | none | Browser favicon URL or repo-relative asset path. |
| `docs` | `./docs` | Relative content directory; it must remain inside the book root. |
| `mode` | `docs` | Homepage composition: `docs` or `book`. |
| `theme` | `default` | Initial theme. |
| `repo` | none | Repository link shown in the header. |
| `nav` | none | Header links (`{ text, link }`). |
| `home` | none | Book-style hero, notice, cover, and actions. |

`mode: docs` displays the documentation home at `/:bookSlug` in catalog mode and `/` in project or static mode. `mode: book` uses the same route locations but renders the book landing page instead. Both modes use the same document tree.

Use `--base` only with `diffbook export` to select the host path, for example `/team-handbook/`. It does not belong in `diffbook.yaml`.
