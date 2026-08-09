/**
 * Client-side manim-web island implementation.
 *
 * Reads the scene registry from `window.__DIFFBOOK_MANIM_SCENES__` (populated by
 * the host application bridge), lazily loads the named scene module,
 * and drives it through manim-web's `Player`. The `Player` records the scene into
 * a scrubable timeline and mounts its own control bar (play/pause, prev/next
 * segment, a progress scrubber, speed, fullscreen) into the container — so the
 * animation has a real timeline instead of playing once and stopping.
 *
 * The player fills the available content width: `width`/`height` props set the
 * aspect ratio (default 800:450, i.e. 16:9), and the canvas is rendered at the
 * container's measured pixel width (re-rendered on settled resizes).
 *
 * ## Scene authoring
 *
 * Scene scripts are discovered from `.diffbook/assets`, `<contentRoot>/.assets`,
 * or (legacy) `<contentRoot>/_animations` (`*.{ts,js}`) and export a default
 * async function that receives a `Scene`:
 *
 * ```ts
 * import { Scene, Circle, Create, ReplacementTransform } from 'manim-web';
 * export default async function (scene: Scene) {
 *   const c = new Circle({ radius: 1.5, color: '#f97316' });
 *   await scene.play(new Create(c));
 * }
 * ```
 */

import * as React from 'react';

declare global {
  interface Window {
    __DIFFBOOK_MANIM_SCENES__?: Record<string, () => Promise<{ default: SceneBuilder }>>;
  }
}

export interface ManimProps {
  scene: string;
  width?: number;
  height?: number;
  caption?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SceneBuilder = (scene: any) => Promise<void> | void;
type SceneLoader = () => Promise<{ default: SceneBuilder }>;

export default function ManimImpl({ scene, width = 800, height = 450, caption }: ManimProps) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    let disposed = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let player: any = null;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let mountedWidth = 0;
    let generation = 0;

    function fail(msg: string): void {
      if (!disposed) {
        setErrorMsg(msg);
        setState('error');
      }
    }

    async function mount(pixelWidth: number): Promise<void> {
      const gen = ++generation;
      const registry = window.__DIFFBOOK_MANIM_SCENES__;
      if (!registry) return fail(`Animation "${scene}" not available — scene registry missing.`);

      const loader = registry[scene] as SceneLoader | undefined;
      if (!loader) {
        const available = Object.keys(registry).join(', ') || '(none)';
        return fail(
          `Animation "${scene}" not found in the scene directories (.diffbook/assets, <contentRoot>/.assets, or legacy <contentRoot>/_animations). Available: ${available}`,
        );
      }

      try {
        const [sceneMod, manim] = await Promise.all([loader(), import('manim-web')]);
        if (disposed || gen !== generation || !containerRef.current) return;

        try {
          player?.dispose?.();
        } catch {
          // ignore disposal errors
        }
        containerRef.current.replaceChildren();
        mountedWidth = pixelWidth;

        // Transparent canvas (backgroundOpacity: 0) so the animation inherits the
        // page/theme background instead of manim's default dark navy. The canvas is
        // rendered at the container's measured width, preserving the declared aspect.
        player = new manim.Player(containerRef.current, {
          width: pixelWidth,
          height: Math.round((pixelWidth * height) / width),
          backgroundOpacity: 0,
          autoPlay: true,
          loop: false,
        });
        setState('ready');
        // sequence() records the builder into the scrubable timeline and plays it.
        await player.sequence(sceneMod.default);
      } catch (err) {
        // A newer mount (resize) supersedes this one — don't report its disposal.
        if (gen === generation) {
          fail(`Failed to load animation "${scene}": ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }

    // Mount immediately at the wrapper's current width. On a full page load the
    // ResizeObserver below fires an initial callback that would do this, but on a
    // client-side navigation the element is already laid out and painted before
    // `createRoot` runs, and that initial observer callback is not reliably
    // delivered — leaving the island stuck on "Loading animation…" forever. An
    // explicit first mount makes hydration independent of the observer.
    const initialWidth = Math.floor(wrapper.getBoundingClientRect().width);
    if (initialWidth > 0) void mount(initialWidth);

    // Re-render only once a resize settles (200ms quiet) and the width actually
    // changed — re-recording the scene per drag pixel would be wasteful.
    const observer = new ResizeObserver((entries) => {
      const measured = Math.floor(entries[0]?.contentRect.width ?? 0);
      if (measured <= 0 || measured === mountedWidth) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!disposed) void mount(measured);
      }, 200);
    });
    observer.observe(wrapper);

    return () => {
      disposed = true;
      clearTimeout(resizeTimer);
      observer.disconnect();
      try {
        player?.dispose?.();
      } catch {
        // ignore disposal errors
      }
    };
  }, [scene, width, height]);

  return (
    <figure className="not-prose my-4">
      <div
        ref={wrapperRef}
        className="relative w-full overflow-hidden rounded-lg border border-border [&_canvas]:!h-auto [&_canvas]:!max-w-full"
      >
        {/* Player mounts its canvas + control bar into this element. */}
        <div ref={containerRef} className="w-full" />

        {state === 'loading' && (
          <div
            className="flex w-full items-center justify-center bg-muted/40"
            style={{ aspectRatio: `${width} / ${height}` }}
          >
            <span className="text-sm text-muted-foreground">Loading animation…</span>
          </div>
        )}
        {state === 'error' && (
          <div className="flex items-center justify-center border-destructive/50 bg-destructive/5 p-6 text-sm text-destructive">
            {errorMsg}
          </div>
        )}
      </div>
      {caption ? <figcaption className="mt-2 text-center text-sm text-muted-foreground">{caption}</figcaption> : null}
    </figure>
  );
}
