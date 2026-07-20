# diffbook — Manim animations (manim-web)

A deep, verified guide to authoring `<Manim>` scene scripts. diffbook renders animations
with **manim-web** (`manim-web` on npm, v0.3.x) — a browser port of Manim built on three.js.
Most LLMs do NOT know this library's real API and will invent methods. This guide enumerates
the **actual** exports so you never hallucinate.

Every fact here is verified against `node_modules/manim-web/dist/**/*.d.ts` and the shipped
working scenes (`book/.assets/square-to-circle.ts`, `book/features/_animations/legacy-dot.ts`).

## The two-part model

1. **The tag** (in your `.mdx` page): `<Manim scene="my-scene" caption="…" />`. Props:
   `scene` (required, the script basename without extension), `width?` (800), `height?`
   (450), `caption?`.
2. **The scene script** (a `.ts`/`.js` file in a discovery dir): exports a default async
   function that receives a `Scene` and drives it.

diffbook's island (`Manim.impl.tsx`) does the rest: it constructs a manim-web `Player`,
records your scene into a scrubbable timeline (`player.sequence(yourDefault)`), and mounts a
`<canvas>` plus a play/pause/scrub control bar. **You never write `Player` code** — you only
write the scene's default function.

## Scene discovery — where scripts live

The `<Manim scene="foo" />` tag loads `foo.ts` or `foo.js` from the first of these dirs that
contains it (verified in `packages/astro-diffbook/src/vite-plugin.ts`):

1. `.diffbook/assets/` ← **preferred**
2. `.diffbook/public/` (also copied verbatim to the build output; prefer `assets`)
3. `<contentRoot>/.assets/` (e.g. `book/.assets/`)
4. `<contentRoot>/**/_animations/` ← legacy, top-level or per-chapter nested

The scene **name is the file basename without extension**. `book/.assets/square-to-circle.ts`
→ `<Manim scene="square-to-circle" />`.

## The scene contract (COPY THIS SHAPE EXACTLY)

```ts
import { type Scene, Square, Circle, Create, ReplacementTransform } from 'manim-web';

export default async function (scene: Scene): Promise<void> {
  const square = new Square({ sideLength: 2, color: '#58c4dc' });
  await scene.play(new Create(square));

  const circle = new Circle({ radius: 1.2, color: '#f97316' });
  await scene.play(new ReplacementTransform(square, circle));
  // End on a visible mobject so the final frame isn't blank.
}
```

Key rules:

- **Import `type Scene` from `manim-web`.** NEVER declare your own `interface Scene`.
- The default export is an **async** function; `await` every `scene.play(...)` /
  `scene.wait(...)`.
- Create mobjects with `new <Class>(options)`; animate them by passing an **Animation**
  instance to `scene.play(...)`.

## The `Scene` API you may call in a scene script

Only these are needed for authoring (verified in `dist/core/Scene.d.ts`):

- `scene.play(...animations: Animation[]): Promise<void>` — run animations (in parallel if
  you pass several).
- `scene.wait(duration?: number): Promise<void>` — pause (seconds).
- `scene.add(...mobjects): Scene` — add mobjects statically (no animation).
- `scene.remove(...mobjects): Scene` — remove mobjects.
- `scene.clear(): Scene` — remove everything.

There is **NO** `scene.circle()`, `scene.line()`, `scene.text()`, `scene.label()`,
`scene.moveTo()`, or any other shape/factory method on `Scene`. Shapes are classes you
`new`, not scene methods.

## Mobjects (create with `new`) — real constructors and defaults

Import each from `manim-web`. Options objects only; every field optional except `Text.text`.

| Class | Constructor options (defaults) |
| --- | --- |
| `Circle` | `{ radius?=1, color?, fillOpacity?=0, strokeWidth?=4, center? }` |
| `Square` | `{ sideLength?, color?, fillOpacity?, strokeWidth? }` |
| `Rectangle` | `{ width?=2, height?=1, color?, fillOpacity?, strokeWidth? }` |
| `Line` | `{ start?=[0,0,0], end?=[1,0,0], color?, strokeWidth?=4 }` |
| `Dot` | `{ point?=[0,0,0], radius?=0.08, color?, fillOpacity?=1 }` |
| `Arrow` | `{ start?, end?, color?, tipLength?=0.3, tipWidth?=0.1 }` |
| `Text` | `{ text: string (required), fontSize?=48, color?, fontFamily?, fontWeight?, fontStyle? }` |
| `Polygon` | `(...points: Vector3Tuple[])` or options — see below |

Also available (verified exports): `Triangle`, `RegularPolygon`, `Ellipse`, `Annulus`,
`Arc`, `Sector`, `Star`, `RoundedRectangle`, `NumberPlane`, `Axes`, `NumberLine`,
`FunctionGraph`, `ParametricFunction`, `MathTex`, `Tex`, `DecimalNumber`, `Brace`,
`VGroup`, `Group`. Prefer the common ones above unless you have a reason.

Positions are `[x, y, z]` tuples in world units (frame is ~14 wide × 8 tall, centered at
`ORIGIN`).

### Mobject instance methods (chainable, return the mobject)

- `.moveTo(target)` — `target` is a `[x,y,z]` tuple OR another mobject.
- `.shift([dx, dy, dz])`
- `.scale(factor)`
- `.rotate(angleInRadians)`
- `.setColor(css)` / `.setFill(css, opacity?)`
- `.nextTo(target, direction?, buff?)` — place relative to another mobject.
- `.toEdge(direction)` / `.toCorner(direction?)`
- `.copy()` — deep copy (use for a transform's target).

### Direction constants (import from `manim-web`)

`UP, DOWN, LEFT, RIGHT, IN, OUT, ORIGIN, UL, UR, DL, DR`.

### Colors

Any CSS color string works (`'#f97316'`, `'red'`). manim-web also exports named colors:
`WHITE, BLACK, RED, GREEN, BLUE, YELLOW, TEAL, PURPLE, ORANGE, PINK, GOLD, MAROON, GRAY`
(each with `_A`…`_E` shade variants, e.g. `BLUE_E`).

## Animations (create with `new`, pass to `scene.play`)

Verified exports (`dist/animation/**`). Construct with `new`, e.g. `new Create(circle)`:

- **Creation:** `Create`, `Uncreate`, `Write`, `Unwrite`, `DrawBorderThenFill`, `SpiralIn`.
- **Fading:** `FadeIn`, `FadeOut`.
- **Transform:** `Transform`, `ReplacementTransform`, `TransformFromCopy`, `FadeTransform`.
- **Movement/scale:** `Shift`, `MoveAlongPath`, `Rotate`, `Scale`, `GrowFromCenter`,
  `SpinInFromNothing`, `GrowArrow`.
- **Indication:** `Indicate`, `Flash`, `Circumscribe`, `Wiggle`, `FocusOn`, `ShowPassingFlash`.
- **Utility:** `Wait` (or just `await scene.wait(1)`).

Lowercase factory aliases also exist (`create`, `fadeIn`, `replacementTransform`, …) — the
`new`-form is clearest; use whichever, but do not invent names not in this list.

`Transform` vs `ReplacementTransform`: `ReplacementTransform(a, b)` morphs `a` into `b` and
leaves `b` in the scene (use this to swap shapes). `Transform(a, b)` morphs `a` toward `b`'s
shape but keeps `a` as the surviving mobject.

## Three verified worked scenes

### 1. Square → Circle (the canonical morph)

```ts
import { type Scene, Square, Circle, Create, ReplacementTransform } from 'manim-web';

export default async function squareToCircle(scene: Scene): Promise<void> {
  const square = new Square({ sideLength: 2, color: '#58c4dc' });
  await scene.play(new Create(square));

  const circle = new Circle({ radius: 1.2, color: '#f97316' });
  await scene.play(new ReplacementTransform(square, circle));
}
```

### 2. A dot appears (minimal)

```ts
import { type Scene, Circle, Create } from 'manim-web';

export default async function dot(scene: Scene): Promise<void> {
  const d = new Circle({ radius: 0.5, color: '#22c55e' });
  await scene.play(new Create(d));
}
```

### 3. Label a line, then move it (uses Text + methods + directions)

```ts
import { type Scene, Line, Text, Create, Write, Shift, UP } from 'manim-web';

export default async function labeledLine(scene: Scene): Promise<void> {
  const line = new Line({ start: [-2, 0, 0], end: [2, 0, 0], color: '#f97316' });
  await scene.play(new Create(line));

  const label = new Text({ text: 'segment', fontSize: 36, color: '#e5e7eb' });
  label.nextTo(line, UP, 0.3);
  await scene.play(new Write(label));

  await scene.play(new Shift(line, [0, -1, 0]));
  await scene.wait(0.5);
}
```

## Hard rules (do NOT violate — these caused real production bugs)

1. **Never invent `Scene` methods.** No `scene.circle/line/label/text/moveTo`. Only
   `play`, `wait`, `add`, `remove`, `clear`.
2. **Never declare a local `interface Scene`.** Import `type Scene` from `manim-web`.
3. **Only use classes/animations listed above** (or confirmed by reading
   `node_modules/manim-web/dist/index.d.ts`). If unsure a symbol exists, grep the dist
   types before using it — do not guess.
4. **End on a visible mobject** (don't `FadeOut` everything) so the final frame isn't blank;
   the player timeline lets viewers scrub back.
5. **Await every `scene.play` / `scene.wait`.**
6. Put the scene in `.diffbook/assets/` (preferred) or `<contentRoot>/.assets/`, and match
   the `<Manim scene="…" />` name to the file basename.

## Verify

- The scene file's default export is `async function (scene: Scene) { … }` importing
  `type Scene` from `manim-web`.
- Every shape is `new <Class>(options)`; every animation is `new <Animation>(...)` passed to
  `scene.play`.
- The file lives in a discovery dir and its basename matches the tag's `scene` prop.
- No symbol is used that isn't exported by `manim-web` (grep `dist/index.d.ts` if unsure).
