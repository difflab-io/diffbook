---
title: Theming
description: Themes, design tokens, and per-token style overrides.
order: 3
---

# Theming

Theme selection is the primary customization. Set `theme` in
`diffbook.yaml` to any name in the `diffbook-themes` registry:

```yaml
theme: anthropic
```

Built-in themes: `default`, `slate`, `rose`, `green`, `graphite`, `vitepress`,
`claude`, `supabase` (off-the-shelf presets) plus the brand themes `anthropic`,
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
  <div class="db-theme-card theme-claude">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">claude</div>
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

## Exporting a theme to edit it

To fully customize a theme, export its source into `.diffbook/themes/` and
edit it — the build resolves your copy before the packaged default:

```bash
diffbook export theme anthropic
# writes .diffbook/themes/anthropic.css (committed, user-editable)
```

Commit `.diffbook/themes/**`; the build cache (`.diffbook/.cache/`) and
`dist/` are ignored.
