<script lang="ts">
  import type { NavbarProps } from 'diffbook-core/contracts';
  import { mobileMenuOpen } from './stores.js';
  import Search from './Search.svelte';
  import ThemePicker from './ThemePicker.svelte';
  import { Button } from './ui/button/index.js';
  import Menu from '@lucide/svelte/icons/menu';
  import DiffbookMark from './DiffbookMark.svelte';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';

  let {
    title,
    logo,
    nav,
    showSearch,
    homeLink = '/',
    github,
    showMenu = true,
    showThemePicker = false,
  }: NavbarProps = $props();

  // Sidebar trigger. On desktop (lg+) the sidebar is a persistent column, so toggle
  // collapses/expands it (a class on <html>, applied pre-paint by DocsLayout's inline
  // script + persisted). On mobile it opens/closes the drawer.
  function toggleSidebar() {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(min-width: 1024px)').matches) {
      const collapsed = document.documentElement.classList.toggle('db-sidebar-collapsed');
      try {
        localStorage.setItem('diffbook:sidebar-collapsed', collapsed ? '1' : '0');
      } catch {
        /* storage unavailable */
      }
    } else {
      mobileMenuOpen.set(!mobileMenuOpen.get());
    }
  }

  // Toggle `.dark` directly on <html> and persist. (An inline script in DocsLayout applies
  // the saved mode before first paint. Not routed through mode-watcher — that needs a
  // <ModeWatcher> mounted to apply the class, which we don't render.)
  const COLOR_MODE_KEY = 'diffbook:color-mode';
  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem(COLOR_MODE_KEY, isDark ? 'dark' : 'light');
    } catch {
      /* storage unavailable — non-fatal */
    }
  }
</script>

<div class="flex h-14 items-center gap-3 px-4 sm:px-6">
  {#if showMenu}
    <button
      type="button"
      class="flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent"
      aria-label="Toggle sidebar"
      aria-expanded={$mobileMenuOpen}
      onclick={toggleSidebar}
    >
      <Menu class="h-5 w-5" />
    </button>
  {/if}

  <a href={homeLink} class="flex min-w-0 items-center gap-2 font-semibold">
    {#if logo}
      <img src={logo} alt={title} class="h-7 w-auto shrink-0" />
    {:else}
      <!-- Default brand mark (diffbook book + git-branch) when no `logo` is configured.
           Monotone via currentColor. Distinct from the ☰ sidebar trigger. Users
           override via `logo:` in diffbook.yaml. -->
      <DiffbookMark class="h-7 w-7 shrink-0 text-primary" />
    {/if}
    <span class="truncate">{title}</span>
  </a>

  {#if showSearch}
    <div class="ml-2 hidden w-56 sm:block lg:w-64">
      <Search />
    </div>
  {/if}

  <nav class="ml-auto hidden items-center gap-5 text-sm font-medium md:flex">
    {#each nav as item (item.link)}
      <a href={item.link} class="text-muted-foreground transition-colors hover:text-foreground">
        {item.text}
      </a>
    {/each}
  </nav>

  <!-- `ml-auto` right-aligns this group on mobile (where the nav above is hidden and
       can't do it); at md+ the nav's own `ml-auto` takes over, so drop to a small gap. -->
  <div class="ml-auto flex items-center gap-1 md:ml-2">
    {#if showThemePicker}
      <ThemePicker />
    {/if}

    <Button variant="ghost" size="icon" class="h-9 w-9" aria-label="Toggle theme" onclick={toggleTheme}>
      <Sun class="hidden h-[18px] w-[18px] dark:block" />
      <Moon class="block h-[18px] w-[18px] dark:hidden" />
    </Button>

    {#if github}
      <a
        href={github}
        target="_blank"
        rel="noreferrer noopener"
        class="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        aria-label="GitHub"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path
            d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3"
          />
        </svg>
      </a>
    {/if}
  </div>
</div>
