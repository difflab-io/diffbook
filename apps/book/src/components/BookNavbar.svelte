<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Menu, Search } from 'lucide-svelte';
  import {
    Badge,
    Button,
    Navbar,
    NavbarActions,
    NavbarBrand,
    NavbarMenu,
    NavbarMenuItem,
    NavbarMenuLink,
    NavbarMenuList,
    NavbarProvider,
  } from '@cloudvoyant/helical-svelte';
  import { buttonVariants, cn } from '@cloudvoyant/helical-ui';
  import { DiffbookMark } from '@diffbook/ui';

  interface Props {
    title: string;
    logo?: string;
    nav: { text: string; link: string }[];
    homeLink?: string;
    github?: string;
    searchLink?: string;
    showMenu?: boolean;
    sidebarCollapsed?: boolean;
    mobileMenuOpen?: boolean;
    onToggleMobileMenu?: () => void;
    appearanceControl?: Snippet;
    breadcrumbs?: Snippet;
    badge?: string;
    class?: string;
    reloadLinks?: boolean;
  }

  let {
    title,
    logo,
    nav,
    homeLink = '/',
    github,
    searchLink,
    showMenu = true,
    sidebarCollapsed = false,
    mobileMenuOpen = false,
    onToggleMobileMenu,
    appearanceControl,
    breadcrumbs,
    badge,
    class: className,
    reloadLinks = false,
  }: Props = $props();

  let isDesktop = $state(false);

  $effect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      isDesktop = media.matches;
    };
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  });

  function toggleSidebar() {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(min-width: 1024px)').matches) {
      const collapsed = document.documentElement.classList.toggle('db-sidebar-collapsed');
      try {
        localStorage.setItem('diffbook:sidebar-collapsed', collapsed ? '1' : '0');
      } catch {
        /* storage unavailable */
      }
      document.dispatchEvent(new CustomEvent<boolean>('diffbook:sidebar-change', { detail: collapsed }));
    } else {
      onToggleMobileMenu?.();
    }
  }
</script>

<NavbarProvider>
  <Navbar
    variant="sticky"
    class={cn(
      'db-topnav z-40 h-14 justify-start gap-3 border-transparent bg-background px-4 sm:px-6 data-[scrolled=true]:border-border data-[scrolled=true]:bg-background data-[scrolled=true]:shadow-none',
      className,
    )}
  >
    <NavbarBrand class="gap-3">
      {#if showMenu}
        <Button
          variant="text"
          color="secondary"
          size="icon"
          class="h-9 w-9"
          aria-label="Toggle sidebar"
          aria-expanded={isDesktop ? !sidebarCollapsed : mobileMenuOpen}
          onclick={toggleSidebar}
        >
          <Menu class="h-5 w-5" aria-hidden="true" />
        </Button>
      {/if}

      <a
        href={homeLink}
        data-sveltekit-reload={reloadLinks ? '' : undefined}
        data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
        class="flex min-w-0 items-center gap-2 font-semibold"
      >
        {#if logo}
          <img src={logo} alt={title} class="h-5 w-auto shrink-0" />
        {:else}
          <DiffbookMark class="h-5 w-5 shrink-0 text-primary" />
        {/if}
        <span class="truncate">{title}</span>
        {#if badge}
          <Badge variant="subtle" color="primary" size="sm" class="shrink-0 uppercase">
            {badge}
          </Badge>
        {/if}
      </a>
    </NavbarBrand>

    {#if breadcrumbs}
      <div class="hidden min-w-0 flex-1 md:block">{@render breadcrumbs()}</div>
    {/if}

    {#if nav.length > 0}
      <NavbarMenu placement="right" class="ml-auto">
        <NavbarMenuList>
          {#each nav as item (item.link)}
            <NavbarMenuItem value={item.link}>
              <NavbarMenuLink
                href={item.link}
                data-sveltekit-reload={reloadLinks ? '' : undefined}
                data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
              >
                {item.text}
              </NavbarMenuLink>
            </NavbarMenuItem>
          {/each}
        </NavbarMenuList>
      </NavbarMenu>
    {/if}

    <NavbarActions class={cn('flex gap-1', nav.length > 0 ? 'ml-auto md:ml-2' : 'ml-auto')}>
      {#if searchLink}
        <a
          href={searchLink}
          data-sveltekit-reload={reloadLinks ? '' : undefined}
          data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
          aria-label="Search"
          title="Search (⌘K)"
          class={cn(buttonVariants({ variant: 'text', color: 'secondary', size: 'icon' }), 'h-9 w-9')}
        >
          <Search class="h-[18px] w-[18px]" aria-hidden="true" />
        </a>
      {/if}
      {#if appearanceControl}
        {@render appearanceControl()}
      {/if}
      {#if github}
        <a
          href={github}
          target="_blank"
          rel="noreferrer noopener"
          aria-label="GitHub"
          class={cn(buttonVariants({ variant: 'text', color: 'secondary', size: 'icon' }), 'h-9 w-9')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path
              d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3"
            />
          </svg>
        </a>
      {/if}
    </NavbarActions>
  </Navbar>
</NavbarProvider>
