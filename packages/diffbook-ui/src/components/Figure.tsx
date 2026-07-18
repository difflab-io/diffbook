import * as React from 'react';

export interface FigureProps {
  src: string;
  alt: string;
  caption?: string;
  credit?: string;
}

/**
 * Presentational `<figure>` + `<figcaption>` component. Takes a resolved `src`
 * string (Astro image optimization is out of scope for the pure-React lib).
 * Renders centered with subtle chrome matching the reui style.
 */
function Figure({ src, alt, caption, credit }: FigureProps) {
  return (
    <figure className="not-prose my-4 flex flex-col items-center">
      <img src={src} alt={alt} loading="lazy" className="rounded-lg border border-border" />
      {(caption || credit) && (
        <figcaption className="mt-2 text-center text-sm text-muted-foreground">
          {caption}
          {caption && credit && ' '}
          {credit && <span className="text-xs text-muted-foreground/70">{credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}

export { Figure };
export default Figure;
