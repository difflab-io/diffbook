/**
 * Ambient type declarations for `lite-youtube-embed`.
 *
 * The package ships no TypeScript types. This file declares the module (so
 * `import 'lite-youtube-embed'` compiles) and the `<lite-youtube>` custom
 * element's `getYTPlayer()` method (the JS API used for chapter seeking).
 */

declare module 'lite-youtube-embed' {
  // Side-effect import — registers the <lite-youtube> custom element.
  const _: void;
  export default _;
}

declare module 'lite-youtube-embed/src/lite-yt-embed.css' {
  const _: string;
  export default _;
}

/**
 * The `<lite-youtube>` custom element exposed by `lite-youtube-embed`.
 * We only type the subset we use (the `js-api` seek flow).
 */
interface LiteYouTubeElement extends HTMLElement {
  /**
   * Returns a promise resolving to the underlying `YT.Player` instance.
   * Only available when the element has the `js-api` attribute.
   */
  getYTPlayer(): Promise<YTPlayer>;
}

/**
 * Minimal subset of the YouTube IFrame Player API (`YT.Player`).
 */
interface YTPlayer {
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
}

// Augment React 19's JSX IntrinsicElements so <lite-youtube> is valid in TSX.
declare namespace React {
  namespace JSX {
    interface IntrinsicElements {
      'lite-youtube': React.DetailedHTMLProps<
        React.HTMLAttributes<LiteYouTubeElement> & {
          videoid?: string;
          playlabel?: string;
          params?: string;
          /** Enable the JS API (getYTPlayer). Presence attribute. */
          'js-api'?: boolean | '';
        },
        LiteYouTubeElement
      >;
    }
  }
}
