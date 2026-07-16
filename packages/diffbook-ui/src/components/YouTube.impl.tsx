import * as React from 'react';
import { ChevronRight } from 'lucide-react';

// Side-effect: registers the <lite-youtube> custom element.
import 'lite-youtube-embed';
// The custom element ships as JS only — its stylesheet (aspect-ratio, play
// button, poster layout) must be imported separately or the facade renders
// as an unstyled zero-height element.
import 'lite-youtube-embed/src/lite-yt-embed.css';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface Chapter {
  t: number;
  label: string;
}

export interface YouTubeImplProps {
  id: string;
  title?: string;
  description?: string;
  chapters?: Chapter[];
  poster?: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Extract a bare video ID from either a full YouTube URL or a plain ID. */
function extractId(raw: string): string {
  try {
    const url = new URL(raw);
    // youtube.com/watch?v=ID
    const v = url.searchParams.get('v');
    if (v) return v;
    // youtu.be/ID
    if (url.hostname === 'youtu.be') return url.pathname.slice(1);
  } catch {
    // Not a URL — treat as a bare video ID.
  }
  return raw;
}

/** Format seconds to `mm:ss`. */
function fmtTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function YouTubeImpl({ id, title, description, chapters, poster }: YouTubeImplProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);

  /** Seek the player to `t` seconds. */
  const seekTo = React.useCallback(async (t: number) => {
    const el = containerRef.current?.querySelector('lite-youtube') as LiteYouTubeElement | null;
    if (!el) return;
    try {
      const player = await el.getYTPlayer();
      if (!player) return;
      player.seekTo(t, true);
      player.playVideo();
    } catch {
      // Player JS API not ready yet — silently ignore.
    }
  }, []);

  const videoId = extractId(id);
  // lite-youtube renders the poster via a CSS background-image on the element;
  // it does NOT derive it automatically, so always set it (falling back to
  // YouTube's own hqdefault thumbnail) or the facade shows a blank box.
  const posterUrl = poster ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <div ref={containerRef} className="not-prose my-4">
      {/* Title */}
      {title && <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>}

      {/* lite-youtube facade */}
      <lite-youtube
        videoid={videoId}
        js-api=""
        playlabel={title ?? 'Play'}
        params="enablejsapi=1"
        style={{ backgroundImage: `url(${posterUrl})` } as React.CSSProperties}
      />

      {/* Description */}
      {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}

      {/* Timestamps — collapsible box (same reveal pattern as the Q&A component) */}
      {chapters && chapters.length > 0 && (
        <details className="group mt-3 rounded-lg border border-border bg-muted/40" open>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <ChevronRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-90"
            />
            <span>Timestamps</span>
          </summary>
          <nav aria-label="Video timestamps" className="border-t border-border px-2 py-2">
            <ul className="space-y-1">
              {chapters.map((ch) => (
                <li key={ch.t}>
                  <button
                    type="button"
                    onClick={() => void seekTo(ch.t)}
                    className="inline-flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="font-mono text-xs text-primary">{fmtTime(ch.t)}</span>
                    <span className="text-foreground">{ch.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </details>
      )}
    </div>
  );
}
