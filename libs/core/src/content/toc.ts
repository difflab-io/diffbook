import type { Heading } from '../contracts/index.js';

/**
 * Normalize Astro's `render(entry).headings` (`{ depth, slug, text }[]`) into the
 * diffbook Heading[] contract, optionally filtering by depth range.
 * astro-no-starlight.md §3 (render().headings primitive).
 */
export function headingsToToc(
  headings: readonly { depth: number; slug: string; text: string }[],
  opts: { minDepth?: number; maxDepth?: number } = {},
): Heading[] {
  const min = opts.minDepth ?? 2;
  const max = opts.maxDepth ?? 3;
  return headings
    .filter((h) => h.depth >= min && h.depth <= max)
    .map((h) => ({ depth: h.depth, slug: h.slug, text: h.text }));
}
