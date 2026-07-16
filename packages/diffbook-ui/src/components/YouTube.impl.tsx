import * as React from 'react';

// Side-effect: registers the <lite-youtube> custom element + its CSS.
import 'lite-youtube-embed';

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

export default function YouTubeImpl({
  id,
  title,
  description,
  chapters,
  poster,
}: YouTubeImplProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);

  /** Seek the player to `t` seconds. */
  const seekTo = React.useCallback(async (t: number) => {
    const el = containerRef.current?.querySelector('lite-youtube') as
      | LiteYouTubeElement
      | null;
    if (!el) return;
    const player = await el.getYTPlayer();
    player.seekTo(t, true);
    player.playVideo();
  }, []);

  const videoId = extractId(id);

  return (
    <div ref={containerRef} className="not-prose my-4">
      {/* Title */}
      {title && (
        <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>
      )}

      {/* lite-youtube facade */}
      <lite-youtube
        videoid={videoId}
        js-api=""
        playlabel={title ?? 'Play'}
        params="enablejsapi=1"
        style={
          poster
            ? ({ backgroundImage: `url(${poster})` } as React.CSSProperties)
            : undefined
        }
      />

      {/* Description */}
      {description && (
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      )}

      {/* Chapters */}
      {chapters && chapters.length > 0 && (
        <nav aria-label="Video chapters" className="mt-3">
          <h4 className="mb-1.5 text-sm font-medium text-foreground">
            Chapters
          </h4>
          <ul className="space-y-1">
            {chapters.map((ch) => (
              <li key={ch.t}>
                <button
                  type="button"
                  onClick={() => void seekTo(ch.t)}
                  className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-mono text-xs text-primary">
                    {fmtTime(ch.t)}
                  </span>
                  <span className="text-foreground">{ch.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
