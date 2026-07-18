import * as React from 'react';

/* ------------------------------------------------------------------ */
/*  Shared SSR placeholder for the code-block island wrappers          */
/* ------------------------------------------------------------------ */

/**
 * SSR placeholder shared by the three code-block MDX wrappers
 * (`CodeBlockCopy`, `MultiFileCodeBlock`, `LanguageTabsCodeBlock`). Renders the
 * common bordered card + "Loading code..." body; each wrapper passes its own
 * header content (filename, tabs, labels) via `header`.
 */
export function CodeBlockSkeleton({ header }: { header: React.ReactNode }) {
  return (
    <div className="my-4 overflow-hidden rounded-lg border border-border">
      {header}
      <div className="flex h-16 items-center justify-center bg-background text-sm text-muted-foreground">
        Loading code...
      </div>
    </div>
  );
}

export default CodeBlockSkeleton;
