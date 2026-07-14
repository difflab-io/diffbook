# Contributing

## Getting Started

Fork and clone the repository:

```bash
git clone https://github.com/your-username/lib.git
cd lib
just setup --dev        # Installs Claude CLI and Claudevoyant plugin
```

### Claudevoyant Plugin

This template uses the **Claudevoyant plugin** for slash commands like `/plan`, `/commit`, `/upgrade`, etc. The plugin is automatically installed when you run `just setup --dev`.

If you need to reinstall the plugin manually, first add the marketplace:

```bash
claude plugin marketplace add cloudvoyant/claudevoyant
```

Then install the plugin:

```bash
claude plugin install claudevoyant
```

For local plugin development:

```bash
claude plugin marketplace add ../claudevoyant
claude plugin install claudevoyant
```

## Development Workflow

Make your changes:

```bash
git checkout -b feature/my-feature
# Make changes
just build
just test
```

Commit using conventional commit format:

```bash
git commit -m "feat: add new feature"
git commit -m "fix: resolve bug"
git commit -m "docs: update readme"
```

Push and create a pull request:

```bash
git push origin feature/my-feature
```

## Commit Message Format

Use conventional commits for automatic versioning:

- `feat:` - New feature (minor version bump)
- `fix:` - Bug fix (patch version bump)
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

Breaking changes:

```bash
git commit -m "feat!: breaking change description"
```

or:

```bash
git commit -m "feat: description

BREAKING CHANGE: explanation of breaking change"
```

## Code Style

- Follow `.editorconfig` settings
- LF line endings
- Insert final newline
- Trim trailing whitespace

## Testing

Run tests before submitting:

```bash
just test
```

Ensure CI passes on your pull request.

## Documentation

Update documentation when:

- Adding new features
- Changing behavior
- Adding new commands

Documentation files:

- `README.md` - Quick start and overview
- `docs/architecture.md` - Design, architecture, and implementation

Follow the documentation style guide:

- Be concise and scannable
- Use backticks for files, commands, and code
- Avoid excessive bold formatting

## Pull Request Process

1. Create a feature branch
2. Make your changes
3. Run `just build && just test`
4. Commit with conventional commit messages
5. Push and create PR
6. Wait for CI to pass
7. Address review feedback
8. Maintainer merges when approved

## Release Process

Releases are automated:

1. PR merged to main
2. `release.yml` workflow runs semantic-release
3. Version tag created based on commits
4. `publish.yml` workflow publishes package
5. GitHub release created with notes

Manual releases are not necessary.

## Versioning & Releases

diffbook publishes two npm packages — `astro-diffbook` and `diffbook` — that always
share ONE version (lockstep). `version.txt` is the single source of truth;
`mise-tasks/set-version` fans it into both `packages/*/package.json`.

On push to `main`, `mise run upversion` (semantic-release) computes the next version
from Conventional Commits, writes it into `version.txt` + both packages via the
`@semantic-release/exec` `prepareCmd`, commits, tags, and then `mise run publish`
publishes both packages to npm at that version. Prereleases publish via
`mise run publish-rc` as `<version>-rc.<sha>` on the npm `next` tag.

### Stay at 0.x forever (0ver)

`.releaserc.json` `releaseRules` map BOTH `feat:` and breaking changes to a **minor**
bump, so the version never leaves `0.x`:

- `fix:` / `perf:` → `0.0.x`
- `feat:` → `0.x.0`
- `feat!:` / `BREAKING CHANGE:` → `0.x.0` (NOT 1.0.0)

`mise-tasks/upversion` also seeds a `v0.0.0` baseline tag so the first release computes
from 0.x. To ever release 1.0, intentionally remove the `{ "breaking": true, "release":
"minor" }` rule from `.releaserc.json`.
