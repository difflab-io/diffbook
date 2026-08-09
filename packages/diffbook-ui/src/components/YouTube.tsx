import * as React from 'react';
import { Island } from '../lib/island.js';

/* ------------------------------------------------------------------ */
/*  Types (must mirror YouTube.impl.tsx — JSON-serializable)           */
/* ------------------------------------------------------------------ */

export interface Chapter {
  /** Timestamp in seconds. */
  t: number;
  label: string;
}

export interface YouTubeProps {
  /** YouTube video ID or full URL. */
  id: string;
  title?: string;
  description?: string;
  chapters?: Chapter[];
  /** Custom poster URL or quality shorthand. */
  poster?: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function extractId(raw: string): string {
  try {
    const url = new URL(raw);
    const v = url.searchParams.get('v');
    if (v) return v;
    if (url.hostname === 'youtu.be') return url.pathname.slice(1);
  } catch {
    // bare ID
  }
  return raw;
}

/* ------------------------------------------------------------------ */
/*  MDX-map wrapper                                                    */
/* ------------------------------------------------------------------ */

/**
 * MDX-map wrapper for the YouTube island. Renders an `<Island>` placeholder at
 * SSR time with a poster-thumbnail skeleton (no-JS fallback); the client entry
 * lazy-loads the real lite-youtube implementation and hydrates it.
 */
export function YoutubeVideo(props: YouTubeProps) {
  const videoId = extractId(props.id);
  const posterUrl = props.poster ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <Island name="YoutubeVideo" props={props}>
      {/* SSR skeleton — shows poster + title so there is no-JS content */}
      <div className="not-prose my-4">
        {props.title && <h3 className="mb-2 text-lg font-semibold text-foreground">{props.title}</h3>}
        <div className="relative aspect-video w-full overflow-hidden rounded-md border border-border bg-muted/40">
          <img
            src={posterUrl}
            alt={props.title ?? `YouTube video ${videoId}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
          {/* Play button overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="rounded-xl bg-red-600 px-4 py-2 text-white shadow-lg">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-8 w-8"
                aria-hidden="true"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        </div>
        {props.description && <p className="mt-2 text-sm text-muted-foreground">{props.description}</p>}
      </div>
    </Island>
  );
}

/** @deprecated Use `YoutubeVideo`. Kept as an alias so existing MDX keeps working. */
export const YouTube = YoutubeVideo;

export default YoutubeVideo;
