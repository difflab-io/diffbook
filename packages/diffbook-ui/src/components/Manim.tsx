import * as React from 'react';
import { Island } from '../lib/island.js';

export interface ManimProps {
  /** Name of the scene script (basename, no extension) from `.diffbook/assets`, `<contentRoot>/.assets`, or (legacy) `<contentRoot>/_animations`. */
  scene: string;
  /** Canvas width in pixels. Default 800. */
  width?: number;
  /** Canvas height in pixels. Default 450. */
  height?: number;
  /** Optional caption rendered below the animation. */
  caption?: string;
}

/**
 * MDX-map wrapper for the Manim island. Renders an `<Island>` placeholder at
 * SSR time with a fixed-size muted skeleton; the client entry lazy-loads the
 * real manim-web implementation and hydrates it.
 *
 * Props are JSON-serializable (scene name + dimensions + caption string).
 */
export function Manim(props: ManimProps) {
  const { width = 800, height = 450, caption } = props;

  return (
    <Island name="Manim" props={props}>
      <figure className="not-prose my-4">
        <div
          className="flex items-center justify-center rounded-lg border border-border bg-muted/40"
          style={{ width, height, maxWidth: '100%' }}
        >
          <span className="text-sm text-muted-foreground">Loading animation...</span>
        </div>
        {caption ? <figcaption className="mt-2 text-center text-sm text-muted-foreground">{caption}</figcaption> : null}
      </figure>
    </Island>
  );
}

export default Manim;
