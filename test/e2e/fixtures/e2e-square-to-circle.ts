/**
 * E2E manim-web scene fixture: a square morphs into a circle.
 *
 * Uses ONLY real manim-web exports (verified against node_modules/manim-web/dist).
 * Scene scripts export a default async function receiving a `Scene` and drive it with
 * `scene.play(<Animation>)`. The Player records this into a scrubbable timeline.
 */
import { type Scene, Square, Circle, Create, ReplacementTransform } from 'manim-web';

export default async function e2eSquareToCircle(scene: Scene): Promise<void> {
  const square = new Square({ sideLength: 2, color: '#58c4dc' });
  await scene.play(new Create(square));

  const circle = new Circle({ radius: 1.2, color: '#f97316' });
  await scene.play(new ReplacementTransform(square, circle));
  // End on the circle so the final frame isn't blank.
}
