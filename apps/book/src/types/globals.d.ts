/**
 * Ambient global augmentations for the book app. Centralised here (beside the
 * other ambient declarations in `src/types/`) rather than scattered inline in
 * the components that happen to touch them.
 */

/** A lazy Manim scene loader, keyed by scene name (see `virtual:diffbook/manim-scenes`). */
type DiffbookManimScenes = Record<string, () => Promise<unknown>>;

interface Window {
  /** Manim scenes for the current page, published by `MdxIslands` before island
   *  hydration so the `Manim` island can resolve its `scene` prop at runtime. */
  __DIFFBOOK_MANIM_SCENES__?: DiffbookManimScenes;
}
