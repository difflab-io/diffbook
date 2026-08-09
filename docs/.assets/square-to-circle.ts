import { Circle, Create, ReplacementTransform, Square, type Scene } from 'manim-web';

export default async function squareToCircle(scene: Scene): Promise<void> {
  const square = new Square({ sideLength: 2, color: '#58c4dc' });
  await scene.play(new Create(square));

  const circle = new Circle({ radius: 1.2, color: '#f97316' });
  await scene.play(new ReplacementTransform(square, circle));
}
