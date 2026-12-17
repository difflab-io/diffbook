<script lang="ts">
  import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSub } from '@cloudvoyant/helical-svelte';
  import SidebarCollapsibleGroup from './SidebarCollapsibleGroup.svelte';
  import type { NavNode } from './sidebar-types';

  interface Props {
    nodes: NavNode[];
    depth?: number;
    currentPath: string;
    isActive: (link: string | undefined) => boolean;
    closeDrawer: () => void;
    reloadLinks?: boolean;
  }

  let { nodes, depth = 0, currentPath, isActive, closeDrawer, reloadLinks = false }: Props = $props();

  const ROW_BASE_CLASS =
    'h-auto min-h-8 w-full items-start rounded-none py-1.5 pr-3 pl-[calc(0.75rem+var(--depth,0)*1rem)] text-[13px] focus-visible:ring-1 focus-visible:ring-inset [&>span:last-child]:line-clamp-2! [&>span:last-child]:whitespace-normal!';
  const depthStyle = $derived(`--depth: ${depth};`);
</script>

{#snippet treeItems()}
  {#each nodes as node, index (`${node.label}-${node.link ?? index}`)}
    {#if node.items && node.items.length > 0}
      <SidebarCollapsibleGroup {node} {depth} {currentPath} {isActive} {closeDrawer} {reloadLinks} />
    {:else}
      {@const active = isActive(node.link)}
      <SidebarMenuItem>
        {#if node.link}
          <SidebarMenuButton isActive={active} class={ROW_BASE_CLASS} style={depthStyle}>
            {#snippet asChild(props)}
              <a
                {...props()}
                href={node.link}
                aria-current={active ? 'page' : undefined}
                data-sveltekit-reload={reloadLinks ? '' : undefined}
                data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
                onclick={closeDrawer}
              >
                <span class="line-clamp-2 min-w-0 leading-snug whitespace-normal break-words">{node.label}</span>
              </a>
            {/snippet}
          </SidebarMenuButton>
        {:else}
          <span
            class="flex min-h-8 items-start py-1.5 pr-3 pl-[calc(0.75rem+var(--depth,0)*1rem)] text-[13px] leading-snug text-muted-foreground"
            style={depthStyle}
          >
            <span class="line-clamp-2 min-w-0 whitespace-normal break-words">{node.label}</span>
          </span>
        {/if}
      </SidebarMenuItem>
    {/if}
  {/each}
{/snippet}

{#if depth === 0}
  <SidebarMenu class="gap-0">
    {@render treeItems()}
  </SidebarMenu>
{:else}
  <SidebarMenuSub class="relative mx-0 translate-x-0 gap-0 border-l-0 px-0 py-0" style={depthStyle}>
    <span
      aria-hidden="true"
      class="pointer-events-none absolute inset-y-0 left-[calc(1rem+(var(--depth,1)-1)*1rem)] border-l border-sidebar-border"
    ></span>
    {@render treeItems()}
  </SidebarMenuSub>
{/if}
