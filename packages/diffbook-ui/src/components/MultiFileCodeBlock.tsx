import * as React from 'react';
import { Island } from '../lib/island.js';
import { CodeBlockSkeleton } from './CodeBlockSkeleton.js';
import type { FileEntry } from './ui/code-block.js';

export type { FileEntry };

/* ------------------------------------------------------------------ */
/*  Types (JSON-serializable — mirror the vendored props)             */
/* ------------------------------------------------------------------ */

export interface MultiFileCodeBlockProps {
  /** One tab per file. */
  files: FileEntry[];
  /** Show a gutter of line numbers. */
  showLineNumbers?: boolean;
  /** Constrain height and scroll vertically. */
  scrollable?: boolean;
  /** Max height in px when `scrollable` (default 400). */
  maxHeight?: number;
}

/* ------------------------------------------------------------------ */
/*  MDX-map wrapper                                                    */
/* ------------------------------------------------------------------ */

/**
 * MDX component: a tabbed code block with one tab per file (shadcn
 * `code-block-05`). Renders an `<Island>` placeholder at SSR time; the client
 * entry lazy-loads the real Shiki-backed implementation and hydrates it.
 */
export function MultiFileCodeBlock(props: MultiFileCodeBlockProps) {
  return (
    <Island name="MultiFileCodeBlock" props={props}>
      <CodeBlockSkeleton
        header={
          <div className="flex h-10 items-center gap-1 border-b border-border bg-muted/50 px-3 text-xs text-muted-foreground">
            {props.files.map((f) => (
              <span key={f.filename} className="font-mono">
                {f.filename}
              </span>
            ))}
          </div>
        }
      />
    </Island>
  );
}

export default MultiFileCodeBlock;
