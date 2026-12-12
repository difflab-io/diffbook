<script lang="ts">
  import type { BookTreeNode } from 'diffbook-core';
  import type { ClientBookLinks } from '../lib/book-links';
  import BookContents from './BookContents.svelte';

  interface Props {
    nodes: BookTreeNode[];
    links: ClientBookLinks;
    depth?: number;
    parentNum?: string;
    reloadLinks?: boolean;
  }

  let { nodes, links, depth = 0, parentNum = '', reloadLinks = false }: Props = $props();
</script>

<ol class={depth === 0 ? 'space-y-2' : 'ml-9 mt-1.5 space-y-1.5'}>
  {#each nodes as node, index (`${node.title}-${node.slug ?? index}`)}
    {@const num = depth === 0 ? String(index + 1) : `${parentNum}.${index + 1}`}
    <li>
      {#if node.slug}
        <a
          href={links.document(node.slug)}
          data-sveltekit-reload={reloadLinks ? '' : undefined}
          data-sveltekit-preload-data={reloadLinks ? 'off' : undefined}
          class={depth === 0
            ? 'flex items-baseline gap-3 font-medium transition-colors hover:text-primary'
            : 'flex items-baseline gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground'}
        >
          <span
            aria-hidden="true"
            class={`shrink-0 font-mono text-sm text-muted-foreground${depth === 0 ? ' w-6 text-right' : ''}`}
          >
            {num}
          </span>
          {node.title}
        </a>
      {:else}
        <span class={depth === 0 ? 'font-medium' : 'text-sm text-muted-foreground'}>{node.title}</span>
      {/if}
      {#if node.children && node.children.length > 0}
        <BookContents nodes={node.children} {links} depth={depth + 1} parentNum={num} {reloadLinks} />
      {/if}
    </li>
  {/each}
</ol>
