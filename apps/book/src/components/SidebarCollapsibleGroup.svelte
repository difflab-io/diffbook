<script lang="ts">
  import { SidebarMenuAction, SidebarMenuButton, SidebarMenuItem } from '@cloudvoyant/helical-svelte';
  import { cn } from '@cloudvoyant/helical-ui';
  import { ChevronRight } from 'lucide-svelte';
  import SidebarNavTree from './SidebarNavTree.svelte';
  import type { NavNode } from './sidebar-types';

  interface Props {
    node: NavNode;
    depth: number;
    currentPath: string;
    isActive: (link: string | undefined) => boolean;
    closeDrawer: () => void;
    reloadLinks?: boolean;
  }

  let { node, depth, currentPath, isActive, closeDrawer, reloadLinks = false }: Props = $props();

  const ROW_BASE_CLASS =
    'h-auto min-h-8 w-full items-start rounded-none py-1.5 pr-3 pl-[calc(0.75rem+var(--depth,0)*1rem)] text-[13px] focus-visible:ring-1 focus-visible:ring-inset [&>span:last-child]:line-clamp-2! [&>span:last-child]:whitespace-normal!';

  const storageKey = $derived(`db-sidebar:${node.label}:${node.link ?? ''}`);
  let open = $derived(depth === 0);

  $effect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved !== null) open = saved === 'true';
    } catch {
      /* storage unavailable */
    }
  });

  function toggle() {
    const next = !open;
    open = next;
    try {
      sessionStorage.setItem(storageKey, String(next));
    } catch {
      /* storage unavailable */
    }
  }

  const active = $derived(isActive(node.link));
  const depthStyle = $derived(`--depth: ${depth};`);
</script>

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
    <SidebarMenuAction
      onclick={toggle}
      aria-expanded={open}
      aria-label={`${open ? 'Collapse' : 'Expand'} ${node.label}`}
      class="right-2"
    >
      <ChevronRight
        class={cn('size-3.5 shrink-0 text-muted-foreground transition-transform duration-200', open && 'rotate-90')}
        aria-hidden="true"
      />
    </SidebarMenuAction>
  {:else}
    <SidebarMenuButton
      onclick={toggle}
      aria-expanded={open}
      class={cn(ROW_BASE_CLASS, 'justify-between')}
      style={depthStyle}
    >
      <span class="line-clamp-2 min-w-0 flex-1 leading-snug whitespace-normal break-words">{node.label}</span>
      <ChevronRight
        class={cn('size-3.5 shrink-0 text-muted-foreground transition-transform duration-200', open && 'rotate-90')}
        aria-hidden="true"
      />
    </SidebarMenuButton>
  {/if}
  {#if open && node.items && node.items.length > 0}
    <SidebarNavTree nodes={node.items} depth={depth + 1} {currentPath} {isActive} {closeDrawer} {reloadLinks} />
  {/if}
</SidebarMenuItem>
