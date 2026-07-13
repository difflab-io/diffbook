<script lang="ts">
  import type { SidebarProps } from 'diffbook-core/contracts';
  import { mobileMenuOpen } from './stores.js';
  import { Sheet } from './ui/sheet/index.js';
  import SidebarTree from './Sidebar.svelte';

  // `nested` is an internal recursion flag (not part of SidebarProps): the root
  // render wraps the tree in a responsive persistent panel + mobile Sheet; nested
  // levels render the bare list so the drawer/panel wrappers appear only once.
  let { nav, currentPath, nested = false }: SidebarProps & { nested?: boolean } = $props();

  const open = $derived($mobileMenuOpen);

  function isActive(link: string | undefined): boolean {
    if (!link) return false;
    return link.replace(/\/$/, '') === currentPath.replace(/\/$/, '');
  }

  function closeDrawer() {
    mobileMenuOpen.set(false);
  }
</script>

{#snippet tree(nodes: SidebarProps['nav'])}
  <nav class="text-sm">
    <ul class="space-y-1">
      {#each nodes as node (node.label + (node.link ?? ''))}
        <li>
          {#if node.link}
            <a
              href={node.link}
              class="block rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground"
              class:font-medium={isActive(node.link)}
              style:color={isActive(node.link) ? 'var(--primary)' : undefined}
              aria-current={isActive(node.link) ? 'page' : undefined}
              onclick={closeDrawer}
            >
              {node.label}
            </a>
          {:else}
            <span class="block px-3 py-2 font-semibold text-muted-foreground">
              {node.label}
            </span>
          {/if}
          {#if node.items && node.items.length > 0}
            <div class="ml-3 border-l pl-2">
              <SidebarTree nav={node.items} {currentPath} nested={true} />
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  </nav>
{/snippet}

{#if nested}
  {@render tree(nav)}
{:else}
  <!-- Persistent sidebar (lg+): the DocsLayout <aside> wraps this. -->
  <div class="hidden lg:block">
    {@render tree(nav)}
  </div>
  <!-- Mobile drawer (< lg): toggled by Navbar's hamburger via mobileMenuOpen. -->
  <div class="lg:hidden">
    <Sheet {open} side="left" onclose={closeDrawer}>
      {@render tree(nav)}
    </Sheet>
  </div>
{/if}
