/**
 * Client-side manim-web island implementation.
 *
 * Reads the scene registry from `window.__DIFFBOOK_MANIM_SCENES__` (populated by
 * the injected bridge in astro-diffbook), lazily loads the named scene module,
 * and renders `<ManimScene>` from `manim-web/react`.
 *
 * ## Scene authoring
 *
 * Scene scripts live in `<docsDir>/_animations/*.{ts,js}` and export a default
 * async function that receives a `Scene`:
 *
 * ```ts
 * import { Scene, Circle, Create, FadeOut } from 'manim-web';
 * export default async function (scene: Scene) {
 *   const c = new Circle({ radius: 1.5 });
 *   await scene.play(new Create(c));
 *   await scene.play(new FadeOut(c));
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

type SceneLoader = () => Promise<{ default: (...args: unknown[]) => unknown }>;

export default function ManimImpl({ scene, width = 800, height = 450, caption }: ManimProps) {
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = React.useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const constructRef = React.useRef<((scene: any) => void) | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ManimSceneRef = React.useRef<React.ComponentType<any> | null>(null);
  const [, forceRender] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;

    async function load() {
      // Look up the scene loader from the window registry.
      const registry = window.__DIFFBOOK_MANIM_SCENES__;
      if (!registry) {
        if (!cancelled) {
          setErrorMsg(`Animation "${scene}" not found — scene registry not available.`);
          setState('error');
        }
        return;
      }

      const loader = registry[scene] as SceneLoader | undefined;
      if (!loader) {
        const available = Object.keys(registry).join(', ') || '(none)';
        if (!cancelled) {
          setErrorMsg(`Animation "${scene}" not found in _animations directory. Available scenes: ${available}`);
          setState('error');
        }
        return;
      }

      try {
        // Load the scene module and the ManimScene React component in parallel.
        const [sceneMod, reactMod] = await Promise.all([loader(), import('manim-web/react')]);

        if (cancelled) return;

        constructRef.current = sceneMod.default as (s: unknown) => void;
        ManimSceneRef.current = reactMod.ManimScene;
        setState('ready');
        forceRender((n) => n + 1);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(`Failed to load animation "${scene}": ${err instanceof Error ? err.message : String(err)}`);
          setState('error');
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [scene]);

  if (state === 'error') {
    return (
      <figure className="not-prose my-4">
        <div
          className="flex items-center justify-center rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-sm text-destructive"
          style={{ minHeight: 120 }}
        >
          {errorMsg}
        </div>
        {caption ? <figcaption className="mt-2 text-center text-sm text-muted-foreground">{caption}</figcaption> : null}
      </figure>
    );
  }

  if (state === 'loading' || !ManimSceneRef.current || !constructRef.current) {
    return (
      <figure className="not-prose my-4">
        <div
          className="flex items-center justify-center rounded-lg border border-border bg-muted/40"
          style={{ width, height }}
        >
          <span className="text-sm text-muted-foreground">Loading animation...</span>
        </div>
        {caption ? <figcaption className="mt-2 text-center text-sm text-muted-foreground">{caption}</figcaption> : null}
      </figure>
    );
  }

  const SceneComponent = ManimSceneRef.current;
  const construct = constructRef.current;

  return (
    <figure className="not-prose my-4">
      <div className="overflow-hidden rounded-lg border border-border">
        <SceneComponent width={width} height={height} onSceneReady={construct} />
      </div>
      {caption ? <figcaption className="mt-2 text-center text-sm text-muted-foreground">{caption}</figcaption> : null}
    </figure>
  );
}
