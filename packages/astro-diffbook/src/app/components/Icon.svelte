<script lang="ts">
  import type { Component } from 'svelte';
  import Book from '@lucide/svelte/icons/book';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import FileText from '@lucide/svelte/icons/file-text';
  import Settings from '@lucide/svelte/icons/settings';
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
  import Rocket from '@lucide/svelte/icons/rocket';
  import Code from '@lucide/svelte/icons/code';
  import Terminal from '@lucide/svelte/icons/terminal';
  import Puzzle from '@lucide/svelte/icons/puzzle';
  import Layers from '@lucide/svelte/icons/layers';
  import Palette from '@lucide/svelte/icons/palette';
  import Zap from '@lucide/svelte/icons/zap';
  import Wrench from '@lucide/svelte/icons/wrench';
  import Package from '@lucide/svelte/icons/package';
  import History from '@lucide/svelte/icons/history';

  type Props = {
    /** A curated lucide name (e.g. "book"), raw `<svg…>` markup, or a CSS class (e.g. "i-carbon-book"). */
    name?: string;
    class?: string;
  };

  let { name, class: className = 'h-5 w-5' }: Props = $props();

  // Curated map of common lucide icons keyed by short name.
  const icons: Record<string, Component> = {
    book: Book,
    'book-open': BookOpen,
    'file-text': FileText,
    settings: Settings,
    config: SlidersHorizontal,
    sliders: SlidersHorizontal,
    rocket: Rocket,
    code: Code,
    terminal: Terminal,
    cli: Terminal,
    puzzle: Puzzle,
    components: Puzzle,
    layers: Layers,
    palette: Palette,
    theming: Palette,
    zap: Zap,
    wrench: Wrench,
    package: Package,
    history: History,
    changelog: History,
  };

  const isRawSvg = $derived(!!name && name.trim().startsWith('<svg'));
  const isCssClass = $derived(!!name && !isRawSvg && (name.includes(' ') || name.includes('-')) && !icons[name]);
  const LucideIcon = $derived((name && icons[name]) || FileText);
</script>

{#if isRawSvg}
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  <span class={className} aria-hidden="true">{@html name}</span>
{:else if isCssClass}
  <i class={`${name} ${className}`} aria-hidden="true"></i>
{:else}
  <LucideIcon class={className} aria-hidden="true" />
{/if}
