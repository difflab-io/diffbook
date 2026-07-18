import * as React from 'react';
import { Island } from '../lib/island.js';
import { CodeBlockSkeleton } from './CodeBlockSkeleton.js';

/* ------------------------------------------------------------------ */
/*  Types (JSON-serializable — mirror the vendored CodeBlock props)    */
/* ------------------------------------------------------------------ */

export interface CodeBlockCopyProps {
  /** The source code to render. */
  code: string;
  /** Shiki language id (default `tsx`). */
  language?: string;
  /** Optional filename shown in the header (falls back to the language). */
  filename?: string;
  /** Show a gutter of line numbers. */
  showLineNumbers?: boolean;
  /** Constrain height and scroll vertically. */
  scrollable?: boolean;
  /** Max height in px when `scrollable` (default 400). */
  maxHeight?: number;
  /** 1-based line numbers to highlight. */
  highlightLines?: number[];
}

/* ------------------------------------------------------------------ */
/*  MDX-map wrapper                                                    */
/* ------------------------------------------------------------------ */

/**
 * MDX component: a single code block with a filename header and copy button
 * (shadcn `code-block-02`). Renders an `<Island>` placeholder at SSR time; the
 * client entry lazy-loads the real Shiki-backed implementation and hydrates it.
 */
export function CodeBlockCopy(props: CodeBlockCopyProps) {
  return (
    <Island name="CodeBlockCopy" props={props}>
      <CodeBlockSkeleton
        header={
          <div className="flex h-10 items-center gap-2 border-b border-border bg-muted/50 px-4 text-xs text-muted-foreground">
            {props.filename ?? props.language ?? 'code'}
          </div>
        }
      />
    </Island>
  );
}

export default CodeBlockCopy;
