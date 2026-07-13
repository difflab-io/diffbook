# diffbook overrides -- `.diffbook/`

`diffbook export` copies packaged sources into `.diffbook/` so you can edit them.
The build resolves your `.diffbook/` files **before** the packaged defaults.

## Directory structure

```
.diffbook/
|-- components/          # exported Svelte components (committed, user-editable)
|   +-- <Name>.svelte    #   e.g. Sidebar.svelte, Navbar.svelte
|-- themes/              # exported theme CSS (committed, user-editable)
|   +-- <theme>.css      #   e.g. anthropic.css
+-- .cache/              # Astro/Vite build cache (IGNORED -- do not commit)
```

## Resolution precedence

- `virtual:diffbook/components/<Name>` checks `.diffbook/components/<Name>.svelte` first;
  if present, re-exports the user override. Otherwise, re-exports the provider default
  (e.g. `diffbook-svelte`'s `<Name>.svelte`).
- `virtual:diffbook/theme` checks `.diffbook/themes/<theme>.css` first;
  if present, inlines the user CSS. Otherwise, uses `@import` from `diffbook-themes`.
  In both cases, `config.styles` token overrides are appended as a `:root{}` block.

Commands:

- `diffbook export component Sidebar` writes `.diffbook/components/Sidebar.svelte`.
- `diffbook export theme anthropic` writes `.diffbook/themes/anthropic.css`.

## `.gitignore` policy

**Commit** your overrides (they are your source of truth). **Ignore** the build cache:

```gitignore
# diffbook build cache and output -- do NOT commit
.diffbook/.cache/
dist/

# DO commit: .diffbook/components/**, .diffbook/themes/**
```

`diffbook init` appends these ignore rules for you.

## Contract preservation -- typed re-export pattern

An exported component MUST keep its prop/event contract. Import the `<Name>Props`
type from `diffbook-core/contracts` and type `$props()` with it so `svelte-check`
(run by `mise run lint`) flags any drift:

```svelte
<script lang="ts">
  import type { SidebarProps } from 'diffbook-core/contracts';
  let { nav, currentPath }: SidebarProps = $props();
</script>

<!-- your markup -- same inputs/outputs as the default Sidebar -->
```

The build also runs a best-effort structural check (`verifyOverrides`) and a
dev-only runtime prop-shape assertion (`assertProps`); the typed re-export above
is what makes the static type check authoritative.
