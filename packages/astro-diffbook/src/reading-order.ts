// Builds the flat prev/next reading order over the route list. Used by
// [...slug].astro to derive previous/next navigation links.

import type { Route } from './types/index.js';

/** Prepend `base` to an internal link (external URLs left as-is). */
function withBase(link: string, base: string): string {
  if (!link || link.startsWith('http') || link.startsWith('//')) return link;
  return base + link;
}

export interface ReadingOrderEntry {
  title: string;
  href: string;
}

/**
 * Build a deterministic flat reading order from the route list.
 *
 * Pure function: takes routes + base path, no module globals. Ordering matches the
 * sidebar/nav — chapter index pages lead their group, then nested pages by
 * frontmatter order then title. This is the sequence prev/next steps through.
 */
export function buildReadingOrder(routes: Route[], base: string): ReadingOrderEntry[] {
  const normalizedBase = base.replace(/\/$/, '');

  // Pre-scan: find directory index pages and extract chapter metadata (label/order).
  const chapterMeta = new Map<string, { order?: number }>();
  for (const route of routes) {
    const segments = route.slug.split('/').filter(Boolean);
    if (segments.length === 1) {
      const dirName = segments[0]!;
      const hasChildren = routes.some((r) => {
        const s = r.slug.split('/').filter(Boolean);
        return s.length > 1 && s[0] === dirName;
      });
      if (hasChildren) {
        chapterMeta.set(dirName, { order: route.frontmatter.order });
      }
    }
  }

  const sorted = routes
    .filter((r) => r.slug !== '')
    .sort((a, b) => {
      const ao = a.frontmatter.order ?? Infinity;
      const bo = b.frontmatter.order ?? Infinity;
      if (ao !== bo) return ao - bo;
      return (a.frontmatter.title ?? a.slug).localeCompare(b.frontmatter.title ?? b.slug);
    });

  // Group entries under their first segment so a chapter's pages stay contiguous,
  // preserving the same top-level ordering the sidebar uses.
  const groups: { key: string; order?: number; entries: ReadingOrderEntry[] }[] = [];
  const byKey = new Map<string, { key: string; order?: number; entries: ReadingOrderEntry[] }>();

  const groupFor = (key: string, order?: number) => {
    let group = byKey.get(key);
    if (!group) {
      group = { key, order, entries: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    return group;
  };

  for (const route of sorted) {
    const segments = route.slug.split('/').filter(Boolean);
    const entry: ReadingOrderEntry = {
      title: route.frontmatter.title ?? route.slug,
      href: withBase(route.url, normalizedBase),
    };
    if (segments.length <= 1) {
      const dirName = segments[0]!;
      if (chapterMeta.has(dirName)) {
        // Chapter index — leads its group.
        groupFor(dirName, chapterMeta.get(dirName)!.order).entries.unshift(entry);
      } else {
        // Standalone top-level page: its own single-entry group.
        groupFor(route.slug, route.frontmatter.order).entries.push(entry);
      }
    } else {
      groupFor(segments[0]!, chapterMeta.get(segments[0]!)?.order).entries.push(entry);
    }
  }

  groups.sort((a, b) => {
    const ao = a.order ?? Infinity;
    const bo = b.order ?? Infinity;
    if (ao !== bo) return ao - bo;
    return a.key.localeCompare(b.key);
  });

  return groups.flatMap((g) => g.entries);
}
