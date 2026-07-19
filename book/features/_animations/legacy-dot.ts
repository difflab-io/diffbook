/**
 * Legacy-location manim-web scene fixture: a dot appears.
 *
 * This lives in a `_animations/` dir to exercise the backward-compat scene
 * discovery glob (`<contentRoot>/_animations/*.{ts,js}` and its nested
 * per-module variant) in `virtual:diffbook/animations`. Scene scripts export a
 * default async function that receives a `Scene`.
 */
import { type Scene, Circle, Create } from 'manim-web';

export default async function legacyDot(scene: Scene): Promise<void> {
  const dot = new Circle({ radius: 0.5, color: '#22c55e' });
  await scene.play(new Create(dot));
  // End on the dot so the final frame isn't blank.
}
