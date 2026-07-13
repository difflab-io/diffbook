---
title: Components
description: The built-in component set and how to override them.
order: 4
---

# Components

diffbook renders your docs with a set of Svelte components that implement
core-defined prop/event contracts: `Sidebar`, `Navbar`, `Hero`, `Card`,
`TableOfContent`, `CodeBlock`, and a functional `Search`. All are
mobile-first and fully responsive — the sidebar collapses to a drawer, the
on-page TOC hides below `xl`, and grids reflow.

## Overriding a component

Export a component's source into `.diffbook/components/` and edit it; the
build resolves your copy before the packaged default:

```bash
diffbook export component Sidebar
# writes .diffbook/components/Sidebar.svelte (committed, user-editable)
```

## Preserving the contract

An exported component **must** keep its prop/event contract. Import the
`<Name>Props` type from `diffbook-core` and type `$props()` with it so
`svelte-check` flags any drift:

```svelte
<script lang="ts">
  import type { SidebarProps } from "diffbook-core";
  let { nav, currentPath }: SidebarProps = $props();
</script>

<!-- your markup — same inputs/outputs as the default Sidebar -->
```

The build also runs a best-effort structural check and a dev-only runtime
prop-shape assertion; the typed import above is what makes the static check
authoritative.
