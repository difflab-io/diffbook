---
title: Theming
order: 13
---

# Theming

## Setting the initial theme

Set `theme` in `diffbook.yaml` to the name of any built-in theme:

```yaml
theme: catppuccin
```

The named theme is applied on first load. If a reader has previously chosen a theme in their browser, their preference takes precedence.

## Reader theme selection

Reader theme selection is always enabled. The appearance control in the navigation bar lets readers pick any built-in theme and switch between light, dark, and system color modes. Preferences are stored in `localStorage` and persist across sessions.

## Built-in themes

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

Themes are CSS files that set design tokens as CSS custom properties. A theme defines two rule sets: one for light mode and one for `.dark`.

```css
.theme-my-brand {
  --background: #ffffff;
  --foreground: #111111;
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
  --primary: #4d9fff;
  --primary-foreground: #000000;
  --muted: #1a1a1a;
  --muted-foreground: #888888;
  --border: oklch(1 0 0 / 10%);
  --sidebar: #111111;
}
```

### Token reference

| Token | Role |
|-------|------|
| `--background` | Page background |
| `--foreground` | Primary text color |
| `--primary` | Brand color — buttons, links, active indicators |
| `--primary-foreground` | Text on primary surfaces |
| `--secondary` | Secondary surfaces |
| `--secondary-foreground` | Text on secondary surfaces |
| `--muted` | Subdued backgrounds (code blocks, notices) |
| `--muted-foreground` | Subdued text (captions, metadata) |
| `--accent` | Hover and selection highlights |
| `--accent-foreground` | Text on accent surfaces |
| `--border` | Borders and dividers |
| `--input` | Input field borders |
| `--ring` | Focus ring color |
| `--sidebar` | Sidebar background |
| `--sidebar-foreground` | Sidebar text |
| `--sidebar-accent` | Sidebar hover/active background |
| `--sidebar-accent-foreground` | Sidebar hover/active text |
| `--radius` | Base border radius |
| `--font-sans` | Sans-serif font stack |
| `--font-serif` | Serif font stack |
| `--font-mono` | Monospace font stack |
| `--font-heading` | Heading font (defaults to `--font-sans`) |
