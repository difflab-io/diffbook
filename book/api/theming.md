---
title: Theming
description: Themes, design tokens, chart colors, and per-token style overrides.
order: 3
---

# Theming

Theme selection is the primary customization. Set `theme` in your `diffbook({...})` options to any of the built-in theme names:

```js
diffbook({ theme: 'anthropic' });
```

Built-in themes are organized in three groups: the shadcn base palettes (`default`, `slate`, `rose`, `green`), the full tweakcn preset library (38 presets, alphabetical -- e.g. `amethyst-haze`, `catppuccin`, `tangerine`, `bold-tech`, `cosmic-night`, `nature`, `doom-64`), and the brand/tool themes (`anthropic`, `openai`, `claude`, `anyscale`, `supabase`, `vercel`, `lambda`, `anycloud`, `graphite`, `vitepress`). Every theme is shown in the swatch gallery below. Each is a single CSS file of tokens with light and dark variants, and sets its own `--font-sans` / `--font-serif` / `--font-mono` (and `--font-heading` for serif-headed themes like `anthropic`).

When `themePicker: true` is set, a palette button appears in the navbar for switching themes live (persisted across reloads).

## Available Themes

Each card previews that theme's palette -- background, primary, secondary, accent, muted, and border tokens:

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
  <div class="db-theme-card theme-amber-minimal">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">amber-minimal</div>
  </div>
  <div class="db-theme-card theme-amethyst-haze">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">amethyst-haze</div>
  </div>
  <div class="db-theme-card theme-bold-tech">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">bold-tech</div>
  </div>
  <div class="db-theme-card theme-bubblegum">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">bubblegum</div>
  </div>
  <div class="db-theme-card theme-caffeine">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">caffeine</div>
  </div>
  <div class="db-theme-card theme-candyland">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">candyland</div>
  </div>
  <div class="db-theme-card theme-catppuccin">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">catppuccin</div>
  </div>
  <div class="db-theme-card theme-claymorphism">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">claymorphism</div>
  </div>
  <div class="db-theme-card theme-clean-slate">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">clean-slate</div>
  </div>
  <div class="db-theme-card theme-cosmic-night">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">cosmic-night</div>
  </div>
  <div class="db-theme-card theme-cyberpunk">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">cyberpunk</div>
  </div>
  <div class="db-theme-card theme-darkmatter">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">darkmatter</div>
  </div>
  <div class="db-theme-card theme-doom-64">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">doom-64</div>
  </div>
  <div class="db-theme-card theme-elegant-luxury">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">elegant-luxury</div>
  </div>
  <div class="db-theme-card theme-kodama-grove">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">kodama-grove</div>
  </div>
  <div class="db-theme-card theme-midnight-bloom">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">midnight-bloom</div>
  </div>
  <div class="db-theme-card theme-mocha-mousse">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">mocha-mousse</div>
  </div>
  <div class="db-theme-card theme-modern-minimal">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">modern-minimal</div>
  </div>
  <div class="db-theme-card theme-mono">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">mono</div>
  </div>
  <div class="db-theme-card theme-nature">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">nature</div>
  </div>
  <div class="db-theme-card theme-neo-brutalism">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">neo-brutalism</div>
  </div>
  <div class="db-theme-card theme-northern-lights">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">northern-lights</div>
  </div>
  <div class="db-theme-card theme-notebook">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">notebook</div>
  </div>
  <div class="db-theme-card theme-ocean-breeze">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">ocean-breeze</div>
  </div>
  <div class="db-theme-card theme-pastel-dreams">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">pastel-dreams</div>
  </div>
  <div class="db-theme-card theme-perpetuity">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">perpetuity</div>
  </div>
  <div class="db-theme-card theme-quantum-rose">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">quantum-rose</div>
  </div>
  <div class="db-theme-card theme-retro-arcade">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">retro-arcade</div>
  </div>
  <div class="db-theme-card theme-sage-garden">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">sage-garden</div>
  </div>
  <div class="db-theme-card theme-soft-pop">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">soft-pop</div>
  </div>
  <div class="db-theme-card theme-solar-dusk">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">solar-dusk</div>
  </div>
  <div class="db-theme-card theme-starry-night">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">starry-night</div>
  </div>
  <div class="db-theme-card theme-sunset-horizon">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">sunset-horizon</div>
  </div>
  <div class="db-theme-card theme-t3-chat">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">t3-chat</div>
  </div>
  <div class="db-theme-card theme-tangerine">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">tangerine</div>
  </div>
  <div class="db-theme-card theme-twitter">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">twitter</div>
  </div>
  <div class="db-theme-card theme-vintage-paper">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">vintage-paper</div>
  </div>
  <div class="db-theme-card theme-violet-bloom">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">violet-bloom</div>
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
  <div class="db-theme-card theme-anyscale">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">anyscale</div>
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
  <div class="db-theme-card theme-vercel">
    <div class="db-theme-preview">
      <span class="db-sw" style="background: var(--background)"></span>
      <span class="db-sw" style="background: var(--primary)"></span>
      <span class="db-sw" style="background: var(--secondary)"></span>
      <span class="db-sw" style="background: var(--accent)"></span>
      <span class="db-sw" style="background: var(--muted)"></span>
      <span class="db-sw" style="background: var(--border)"></span>
    </div>
    <div class="db-theme-name">vercel</div>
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
</div>

## Chart Color Tokens

Charts use five dedicated color tokens (`--chart-1` through `--chart-5`) that follow the active theme. These are OKLCH values set in `:root` and `.dark`:

| Token | Light | Dark | Color |
| --- | --- | --- | --- |
| `--chart-1` | `oklch(0.62 0.19 260)` | `oklch(0.68 0.19 260)` | Blue |
| `--chart-2` | `oklch(0.70 0.15 165)` | `oklch(0.76 0.15 165)` | Teal |
| `--chart-3` | `oklch(0.72 0.15 75)` | `oklch(0.78 0.15 75)` | Amber |
| `--chart-4` | `oklch(0.64 0.22 25)` | `oklch(0.70 0.22 25)` | Red/Orange |
| `--chart-5` | `oklch(0.62 0.18 305)` | `oklch(0.68 0.18 305)` | Violet |

Override per series with the `color` prop on a chart series, or override globally via `styles` in your config.

## Token Overrides

Layer token overrides over the selected theme with `styles` (CSS var name to value; the leading `--` is optional):

```js
diffbook({
  theme: 'default',
  styles: {
    primary: 'oklch(0.6 0.2 250)',
    radius: '0.5rem',
  },
});
```

## Custom Themes

diffbook themes use the canonical shadcn OKLCH token names (`--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--sidebar-*`, and `--radius`). A theme copied from a shadcn theme generator drops in as-is.

Add a `.diffbook/themes/<name>.css` file in your project -- the build resolves it before the packaged theme of the same name, so you can either replace a built-in or add a brand-new one:

```
.diffbook/themes/anthropic.css   # overrides the built-in anthropic
.diffbook/themes/acme.css        # a brand-new theme; select with theme: "acme"
```

Wrap your tokens in `.theme-<name>` and `.theme-<name>.dark`:

```css
.theme-acme {
  --background: oklch(1 0 0);
  --primary: oklch(0.6 0.2 250);
  /* the rest of the shadcn tokens */
  --radius: 0.5rem;
}
.theme-acme.dark {
  --background: oklch(0.145 0 0);
  /* ... */
}
```

Commit `.diffbook/themes/**`; the build cache (`.diffbook/.cache/`) and `dist/` are ignored.

### Override Precedence

From lowest to highest (later wins):

1. Packaged theme CSS selected via `theme`.
2. A same-named `.diffbook/themes/<name>.css` (resolved before the packaged file).
3. The `styles` map in `astro.config.mjs` -- emitted last as a `:root { ... }` block, so individual token overrides beat the theme by cascade.
