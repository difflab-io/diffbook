---
title: Components
description: The built-in component set and how to override them.
order: 4
---

# Components

diffbook renders your docs with a set of React components that implement
core-defined prop contracts: `Sidebar`, `Navbar`, `Hero`, `Card`,
`TableOfContent`, `CodeBlock`, and a functional `Search`. All are
mobile-first and fully responsive — the sidebar collapses to a drawer, the
on-page TOC hides below `xl`, and grids reflow.

## Overriding a component

Create a `.diffbook/components/<Name>.tsx` file in your project; the build
resolves your copy before the packaged default:

```
.diffbook/components/Sidebar.tsx   # committed, user-editable
```

## Preserving the contract

An override component **must** keep its prop contract. Import the
`<Name>Props` type from `astro-diffbook` and annotate your component's props
with it so `tsc` flags any drift:

```tsx
import type { SidebarProps } from 'astro-diffbook';

export default function Sidebar({ nav, currentPath }: SidebarProps) {
  // your markup — same inputs/outputs as the default Sidebar
  return null;
}
```

The build also runs a best-effort structural check and a dev-only runtime
prop-shape assertion; the typed import above is what makes the static check
authoritative.
