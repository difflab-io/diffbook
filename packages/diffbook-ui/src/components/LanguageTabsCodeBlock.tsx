import * as React from 'react';
import { Island } from '../lib/island.js';
import { CodeBlockSkeleton } from './CodeBlockSkeleton.js';
import type { LanguageTab } from './ui/code-block.js';

export type { LanguageTab };

/* ------------------------------------------------------------------ */
/*  Types (JSON-serializable — mirror the vendored props)             */
/* ------------------------------------------------------------------ */

export interface LanguageTabsCodeBlockProps {
  /** One tab per language. */
  tabs: LanguageTab[];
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
 * MDX component: a tabbed code block with one tab per language (shadcn
 * `code-block-06`). Renders an `<Island>` placeholder at SSR time; the client
 * entry lazy-loads the real Shiki-backed implementation and hydrates it.
 */
export function LanguageTabsCodeBlock(props: LanguageTabsCodeBlockProps) {
  return (
    <Island name="LanguageTabsCodeBlock" props={props}>
      <CodeBlockSkeleton
        header={
          <div className="flex h-10 items-center gap-2 border-b border-border bg-muted/50 px-3 text-sm text-muted-foreground">
            {props.tabs.map((t) => (
              <span key={t.label} className="font-medium">
                {t.label}
              </span>
            ))}
          </div>
        }
      />
    </Island>
  );
}

export default LanguageTabsCodeBlock;
