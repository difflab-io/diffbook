/**
 * Example manim-web scene: a square morphs into a circle.
 *
 * Scene scripts export a default async function that receives a `Scene`.
 * They live in an asset dir (`.diffbook/assets`, `.diffbook/public`, or
 * `<docsRoot>/.assets`) and are discovered by the `virtual:diffbook/animations`
 * glob at build time.
 */
import { type Scene, Square, Circle, Create, ReplacementTransform } from 'manim-web';

export default async function squareToCircle(scene: Scene): Promise<void> {
  const square = new Square({ sideLength: 2, color: '#58c4dc' });
  await scene.play(new Create(square));

  const circle = new Circle({ radius: 1.2, color: '#f97316' });
  await scene.play(new ReplacementTransform(square, circle));
  // End on the circle (no FadeOut) so the final frame isn't blank; the player
  // timeline lets viewers scrub back through the transform.
}
