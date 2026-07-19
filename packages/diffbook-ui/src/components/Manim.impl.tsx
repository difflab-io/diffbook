/**
 * Client-side manim-web island implementation.
 *
 * Reads the scene registry from `window.__DIFFBOOK_MANIM_SCENES__` (populated by
 * the injected bridge in astro-diffbook), lazily loads the named scene module,
 * and drives it through manim-web's `Player`. The `Player` records the scene into
 * a scrubable timeline and mounts its own control bar (play/pause, prev/next
 * segment, a progress scrubber, speed, fullscreen) into the container — so the
 * animation has a real timeline instead of playing once and stopping.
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
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    let disposed = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let player: any = null;

    function fail(msg: string): void {
      if (!disposed) {
        setErrorMsg(msg);
        setState('error');
      }
    }

    async function run(): Promise<void> {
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
        if (disposed || !containerRef.current) return;

        // Transparent canvas (backgroundOpacity: 0) so the animation inherits the
        // page/theme background instead of manim's default dark navy.
        player = new manim.Player(containerRef.current, {
          width,
          height,
          backgroundOpacity: 0,
          autoPlay: true,
          loop: false,
        });
        setState('ready');
        // sequence() records the builder into the scrubable timeline and plays it.
        await player.sequence(sceneMod.default);
      } catch (err) {
        fail(`Failed to load animation "${scene}": ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    void run();
    return () => {
      disposed = true;
      try {
        player?.dispose?.();
      } catch {
        // ignore disposal errors
      }
    };
  }, [scene, width, height]);

  return (
    <figure className="not-prose my-4">
      <div className="relative overflow-hidden rounded-lg border border-border [&_canvas]:!h-auto [&_canvas]:!max-w-full">
        {/* Player mounts its canvas + control bar into this element. */}
        <div ref={containerRef} className="mx-auto" style={{ maxWidth: width }} />

        {state === 'loading' && (
          <div
            className="absolute inset-0 flex items-center justify-center bg-muted/40"
            style={{ minHeight: Math.min(height, 240) }}
          >
            <span className="text-sm text-muted-foreground">Loading animation…</span>
          </div>
        )}
        {state === 'error' && (
          <div
            className="flex items-center justify-center border border-destructive/50 bg-destructive/5 p-6 text-sm text-destructive"
            style={{ minHeight: 120 }}
          >
            {errorMsg}
          </div>
        )}
      </div>
      {caption ? <figcaption className="mt-2 text-center text-sm text-muted-foreground">{caption}</figcaption> : null}
    </figure>
  );
}
