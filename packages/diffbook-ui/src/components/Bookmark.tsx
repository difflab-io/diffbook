import * as React from 'react';
import { ExternalLink, Globe } from 'lucide-react';

export interface OgCardData {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
}

export interface BookmarkProps {
  url: string;
}

/**
 * Read the prefetched OG cards map. At SSR time in the Astro build, the route
 * sets `globalThis.__DIFFBOOK_OG__` to the `ogCards` map from `SiteData` before
 * rendering `<Content>`. This is the most robust way to pass build-time data
 * into MDX-mapped components without relying on React context crossing the
 * Astro/MDX boundary.
 */
function getOgCard(url: string): OgCardData | undefined {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const map = (globalThis as any).__DIFFBOOK_OG__ as Record<string, OgCardData> | undefined;
  return map?.[url];
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/**
 * Build-time OG bookmark card. Renders a rich link card with title, description,
 * image, and site info fetched at build time via open-graph-scraper. Falls back
 * to a styled plain link when no OG data is available.
 *
 * This component is SSR-only (not an island) — the card data is baked into the
 * static HTML at build time. No client-side fetch occurs.
 */
export function Bookmark({ url }: BookmarkProps) {
  const card = getOgCard(url);
  const domain = getDomain(url);

  // Fallback: plain styled link when no OG data
  if (!card?.title) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="not-prose my-4 flex items-center gap-2 rounded-lg border border-border bg-card p-4 text-card-foreground no-underline transition-colors hover:bg-muted/50"
      >
        <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="truncate text-sm font-medium">{domain}</span>
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="not-prose my-4 flex overflow-hidden rounded-lg border border-border bg-card text-card-foreground no-underline transition-colors hover:bg-muted/50"
    >
      {/* Text content */}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-4">
        <span className="line-clamp-1 text-sm font-semibold leading-snug">{card.title}</span>
        {card.description ? (
          <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{card.description}</span>
        ) : null}
        <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          {card.favicon ? (
            <img src={card.favicon} alt="" className="h-3.5 w-3.5 rounded-sm" loading="lazy" />
          ) : (
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{card.siteName ?? domain}</span>
        </span>
      </div>
      {/* OG image thumbnail */}
      {card.image ? (
        <div className="hidden w-[200px] shrink-0 sm:block">
          <img
            src={card.image}
            alt={card.title ?? ''}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      ) : null}
    </a>
  );
}

export default Bookmark;
