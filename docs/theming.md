---
title: Theming
description: Themes, design tokens, and per-token style overrides.
order: 3
---

# Theming

Theme selection is the primary customization. Set `theme` in your
`diffbook({...})` options to any of the 12 built-in theme names:

```js
diffbook({ theme: 'anthropic' });
```

Built-in themes: `default`, `slate`, `rose`, `green`, `graphite`, `vitepress`,
`supabase` (off-the-shelf presets) plus the brand themes `anthropic`,
`openai`, `lambda`, `anycloud`. Each is a single CSS file of tokens with light and
dark variants, and sets its own `--font-sans` / `--font-serif` / `--font-mono`
(and `--font-heading` for serif-headed themes like `anthropic`).

When `themePicker: true` is set in `diffbook.yaml`, a palette button appears in
the navbar for switching themes live (persisted across reloads).

## Available themes

Each card previews that theme's palette — background, primary, secondary,
accent, muted, and border tokens — regardless of the active site theme.

<div class="db-theme-grid not-prose">
  <div class="db-theme-card theme-default">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">default</div>
  </div>
  <div class="db-theme-card theme-slate">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">slate</div>
  </div>
  <div class="db-theme-card theme-rose">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">rose</div>
  </div>
  <div class="db-theme-card theme-green">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">green</div>
  </div>
  <div class="db-theme-card theme-graphite">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">graphite</div>
  </div>
  <div class="db-theme-card theme-vitepress">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">vitepress</div>
  </div>
  <div class="db-theme-card theme-anthropic">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">anthropic</div>
  </div>
  <div class="db-theme-card theme-openai">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">openai</div>
  </div>
  <div class="db-theme-card theme-lambda">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">lambda</div>
  </div>
  <div class="db-theme-card theme-anycloud">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">anycloud</div>
  </div>
  <div class="db-theme-card theme-supabase">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">supabase</div>
  </div>
</div>

## Token overrides

Layer token overrides over the selected theme with `styles` (css var name ->
value; the leading `--` is optional):

```yaml
theme: default
styles:
  primary: oklch(0.6 0.2 250)
  radius: 0.5rem
```

## Custom themes (shadcn-friendly)

diffbook themes use the **canonical shadcn OKLCH token names** (`--background`,
`--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`,
`--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--sidebar*`, and
`--radius`). A theme copied from a shadcn theme generator drops in as-is — any extra
tokens it carries (`--chart-*`, `--sidebar-primary*`, `--sidebar-border`,
`--sidebar-ring`) are simply unused and harmless.

Add a `.diffbook/themes/<name>.css` file in your project — the build resolves it
**before** the packaged theme of the same name, so you can either replace a built-in or
add a brand-new one:

```
.diffbook/themes/anthropic.css   # overrides the built-in `anthropic`
.diffbook/themes/acme.css        # a brand-new theme; select with theme: acme
```

Wrap your tokens in `.theme-<name>` and `.theme-<name>.dark`:

```css
.theme-acme {
  --background: oklch(1 0 0);
  --primary: oklch(0.6 0.2 250);
  /* …the rest of the shadcn tokens… */
  --radius: 0.5rem;
}
.theme-acme.dark {
  --background: oklch(0.145 0 0);
  /* … */
}
```

Commit `.diffbook/themes/**`; the build cache (`.diffbook/.cache/`) and `dist/` are
ignored.

### Override precedence

From lowest to highest, later wins:

1. Packaged theme CSS selected via `theme`.
2. A same-named `.diffbook/themes/<name>.css` (resolved before the packaged file).
3. The `styles` map in `astro.config.mjs` — emitted last as a `:root { … }` block, so
   individual token overrides beat the theme by cascade.
