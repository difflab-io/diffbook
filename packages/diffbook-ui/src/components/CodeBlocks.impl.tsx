/**
 * Client-side island implementations for the three MDX code-block components.
 *
 * These re-export the vendored shadcn `code-block` library components under the
 * names the `ISLAND_LOADERS` map (client/islands.ts) expects. The vendored
 * `CodeBlock` (copy button + filename) is re-exported as `CodeBlockCopy` to
 * avoid colliding with diffbook-ui's existing `CodeBlock` layout override slot.
 *
 * Each is a stateful client component (useState/useEffect + async Shiki render),
 * so it only loads on pages that actually use it — the client entry lazy-imports
 * this module only when a matching island marker is present in the DOM.
 */

export { CodeBlock as CodeBlockCopy, MultiFileCodeBlock, LanguageTabsCodeBlock } from './ui/code-block.js';
