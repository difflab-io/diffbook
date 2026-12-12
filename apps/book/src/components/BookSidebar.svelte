<script lang="ts">
  import {
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDismiss,
    DialogTitle,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarHeader,
    SidebarProvider,
  } from '@cloudvoyant/helical-svelte';
  import { DiffbookMark } from '@diffbook/ui';
  import { X } from 'lucide-svelte';
  import SidebarNavTree from './SidebarNavTree.svelte';
  import type { NavNode } from './sidebar-types';

  interface Props {
    nav: NavNode[];
    currentPath: string;
    title?: string;
    homeLink?: string;
    mobile?: boolean;
    mobileOpen?: boolean;
    onMobileOpenChange?: (open: boolean) => void;
    reloadLinks?: boolean;
  }

  let {
    nav,
    currentPath,
    title,
    homeLink = '/',
    mobile = false,
    mobileOpen = false,
    onMobileOpenChange,
    reloadLinks = false,
  }: Props = $props();

  function normalizePath(value: string): string {
    return value.replace(/\/+$/, '') || '/';
  }

  const normalizedCurrent = $derived(normalizePath(currentPath));

  function isActive(link: string | undefined): boolean {
    return Boolean(link && normalizePath(link) === normalizedCurrent);
  }

  function closeDrawer() {
    onMobileOpenChange?.(false);
  }
</script>

{#snippet sidebarBody()}
  <SidebarProvider open class="h-full min-h-0">
    <Sidebar collapsible="none" class="w-full">
      {#if mobile}
        <SidebarHeader class="flex h-14 flex-row items-center justify-between border-b px-4 py-0">
          <a
            href={homeLink}
            data-sveltekit-reload={reloadLinks ? '' : undefined}
            data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
            class="flex min-w-0 items-center gap-2 font-semibold"
            onclick={closeDrawer}
          >
            <DiffbookMark class="h-5 w-5 shrink-0 text-primary" />
            <DialogTitle class="truncate text-sm font-semibold">{title ?? 'Navigation'}</DialogTitle>
          </a>
          <DialogDismiss
            aria-label="Close navigation"
            class="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X class="h-4 w-4" aria-hidden="true" />
          </DialogDismiss>
        </SidebarHeader>
      {/if}
      <SidebarContent>
        <SidebarGroup class="px-0 py-2">
          <nav aria-label="Documentation navigation">
            <SidebarNavTree nodes={nav} {currentPath} {isActive} {closeDrawer} {reloadLinks} />
          </nav>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  </SidebarProvider>
{/snippet}

{#if mobile}
  <Dialog open={mobileOpen} onOpenChange={(details) => onMobileOpenChange?.(details.open)}>
    <DialogBackdrop />
    <DialogContent
      positionerClass="items-stretch justify-start p-0"
      class="h-full max-h-none w-72 max-w-[85vw] rounded-none border-y-0 border-l-0 p-0"
    >
      {@render sidebarBody()}
    </DialogContent>
  </Dialog>
{:else}
  {@render sidebarBody()}
{/if}
