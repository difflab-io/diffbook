---
title: Theming
order: 13
---

# Theming

Diffbook's styling and theme presets are powered by [Helical UI](https://cloudvoyant.github.io/helical-ui/) (`@cloudvoyant/helical-ui`). Every built-in theme is a CSS-variable preset with light and dark modes, and all UI styling flows through Helical UI design tokens. See the [Helical UI Theming guide](https://cloudvoyant.github.io/helical-ui/general/theming) for the full upstream token specification.

## Setting the initial theme

Set `theme` in `diffbook.yaml` to the name of any built-in Helical UI theme:

```yaml
theme: catppuccin
```

The named theme is applied on first load by adding `theme-<name>` to `<html>`. If a reader has previously chosen a theme in their browser, their preference takes precedence.

## Reader theme selection

Reader theme selection is always enabled. The appearance control in the navigation bar lets readers pick any built-in theme and switch between `light`, `dark`, and `system` color modes (which honors `prefers-color-scheme` by default). Preferences are stored in `localStorage` (`diffbook:theme` and `diffbook:color-mode`) and persist across sessions.

## Built-in themes

Diffbook ships all 53 presets from `@cloudvoyant/helical-ui/themes.css`:

| Name | Label |
|------|-------|
| `amber-minimal` | Amber Minimal |
| `amethyst-haze` | Amethyst Haze |
| `anthropic` | Anthropic |
| `anyscale` | Anyscale |
| `bold-tech` | Bold Tech |
| `bubblegum` | Bubblegum |
| `caffeine` | Caffeine |
| `candyland` | Candyland |
| `catppuccin` | Catppuccin |
| `claude` | Claude |
| `claymorphism` | Claymorphism |
| `clean-slate` | Clean Slate |
| `cosmic-night` | Cosmic Night |
| `cyberpunk` | Cyberpunk |
| `darkmatter` | Darkmatter |
| `default` | Default |
| `doom-64` | Doom 64 |
| `elegant-luxury` | Elegant Luxury |
| `graphite` | Graphite |
| `green` | Green |
| `helical-ui` | Helical UI |
| `kodama-grove` | Kodama Grove |
| `lambda` | Lambda |
| `mdbook` | mdBook |
| `midnight-bloom` | Midnight Bloom |
| `mocha-mousse` | Mocha Mousse |
| `modern-minimal` | Modern Minimal |
| `mono` | Mono |
| `nature` | Nature |
| `neo-brutalism` | Neo Brutalism |
| `northern-lights` | Northern Lights |
| `notebook` | Notebook |
| `ocean-breeze` | Ocean Breeze |
| `openai` | OpenAI |
| `pastel-dreams` | Pastel Dreams |
| `perpetuity` | Perpetuity |
| `quantum-rose` | Quantum Rose |
| `retro-arcade` | Retro Arcade |
| `rose` | Rose |
| `sage-garden` | Sage Garden |
| `slate` | Slate |
| `soft-pop` | Soft Pop |
| `solar-dusk` | Solar Dusk |
| `starry-night` | Starry Night |
| `sunset-horizon` | Sunset Horizon |
| `supabase` | Supabase |
| `t3-chat` | T3 Chat |
| `tangerine` | Tangerine |
| `twitter` | Twitter |
| `vercel` | Vercel |
| `vintage-paper` | Vintage Paper |
| `violet-bloom` | Violet Bloom |
| `vitepress` | VitePress |

## Writing a custom theme

Custom themes follow [Helical UI's CSS-variable format](https://cloudvoyant.github.io/helical-ui/general/theming): a `.theme-<name>` block for light mode and a `.theme-<name>.dark` block for dark mode. Any token you omit automatically falls back to Helical UI's base `:root` and `.dark` values from `@cloudvoyant/helical-ui/theme.css`.

```css
.theme-my-brand {
  --background: #ffffff;
  --foreground: #111111;
  --card: #ffffff;
  --card-foreground: #111111;
  --popover: #ffffff;
  --popover-foreground: #111111;
  --primary: #0055cc;
  --primary-foreground: #ffffff;
  --secondary: #f0f4ff;
  --secondary-foreground: #0055cc;
  --muted: #f8f8f8;
  --muted-foreground: #666666;
  --accent: #e8f0ff;
  --accent-foreground: #0044aa;
  --border: #e0e0e0;
  --input: #e0e0e0;
  --ring: #0055cc;
  --sidebar: #f8f8f8;
  --sidebar-foreground: #111111;
  --sidebar-accent: #e8f0ff;
  --sidebar-accent-foreground: #0044aa;
  --radius: 0.5rem;
  --font-sans: 'Inter', ui-sans-serif, system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
}

.theme-my-brand.dark {
  --background: #0d0d0d;
  --foreground: #f0f0f0;
  --card: #141414;
  --card-foreground: #f0f0f0;
  --popover: #141414;
  --popover-foreground: #f0f0f0;
  --primary: #4d9fff;
  --primary-foreground: #000000;
  --muted: #1a1a1a;
  --muted-foreground: #888888;
  --border: oklch(1 0 0 / 10%);
  --sidebar: #111111;
}
```

### Token reference

These are the core [Helical UI theme tokens](https://cloudvoyant.github.io/helical-ui/general/theming) consumed across Diffbook's shell, prose, and MDX components:

| Token | Role |
|-------|------|
| `--background` | Page background |
| `--foreground` | Primary text color |
| `--card`, `--card-foreground` | Card and panel surfaces |
| `--popover`, `--popover-foreground` | Popovers, dialogs, and menus |
| `--primary`, `--primary-foreground` | Brand color — buttons, links, active indicators |
| `--secondary`, `--secondary-foreground` | Secondary surfaces |
| `--muted`, `--muted-foreground` | Subdued backgrounds and secondary text |
| `--accent`, `--accent-foreground` | Hover and selection highlights |
| `--destructive` | Destructive actions |
| `--info`, `--info-foreground` | Helical UI info status (`Notice`, `Badge`, `Button`) |
| `--success`, `--success-foreground` | Helical UI success status |
| `--warn`, `--warn-foreground` | Helical UI warning status |
| `--danger`, `--danger-foreground` | Helical UI error/danger status |
| `--border` | Borders and dividers |
| `--input` | Input field borders |
| `--ring` | Focus ring color |
| `--sidebar`, `--sidebar-foreground` | Sidebar surface and text |
| `--sidebar-accent`, `--sidebar-accent-foreground` | Sidebar hover/active state |
| `--sidebar-border` | Sidebar dividers and nested tree guides |
| `--radius` | Base border radius |
| `--font-sans` | Sans-serif font stack |
| `--font-serif` | Serif font stack |
| `--font-mono` | Monospace font stack |
| `--font-heading` | Heading font (defaults to `--font-sans`) |
