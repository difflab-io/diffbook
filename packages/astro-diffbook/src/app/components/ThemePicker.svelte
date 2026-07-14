<script lang="ts">
  import themesData from 'virtual:diffbook/themes';
  import { applyThemeClass } from './lib/theme-manager.js';
  import Palette from '@lucide/svelte/icons/palette';
  import Check from '@lucide/svelte/icons/check';

  const THEME_KEY = 'diffbook:theme';

  // Available theme names (`default` first) come from the virtual module.
  const names = themesData.names ?? [];

  // Current selection: persisted pick (if any) wins over the config-set active theme.
  let active = $state(readInitial());
  let open = $state(false);

  function readInitial(): string {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem(THEME_KEY);
        if (saved) return saved;
      } catch {
        /* storage unavailable */
      }
    }
    return themesData.active ?? 'default';
  }

  function capitalize(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  function selectTheme(name: string): void {
    applyThemeClass(name);
    try {
      window.localStorage.setItem(THEME_KEY, name);
    } catch {
      /* storage unavailable — non-fatal */
    }
    active = name;
    open = false;
  }

  // Close the menu on an outside click or Escape while it is open.
  function onWindowClick(event: MouseEvent): void {
    if (!menuRoot) return;
    if (event.target instanceof Node && !menuRoot.contains(event.target)) open = false;
  }
  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') open = false;
  }

  let menuRoot = $state<HTMLDivElement>();
</script>

<svelte:window onclick={onWindowClick} onkeydown={onKeydown} />

<div class="relative" bind:this={menuRoot}>
  <button
    type="button"
    class="flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-accent"
    aria-label="Pick theme"
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={() => (open = !open)}
  >
    <Palette class="h-[18px] w-[18px]" />
  </button>

  {#if open}
    <div
      class="absolute right-0 z-50 mt-2 min-w-40 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
      role="menu"
    >
      {#each names as name (name)}
        <button
          type="button"
          role="menuitemradio"
          aria-checked={name === active}
          class="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground"
          onclick={() => selectTheme(name)}
        >
          <span>{capitalize(name)}</span>
          {#if name === active}
            <Check class="h-4 w-4" />
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>
