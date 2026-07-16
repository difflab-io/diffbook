import * as React from 'react';
import { ChevronRight } from 'lucide-react';

export interface QAProps {
  question: string;
  children?: React.ReactNode;
}

/**
 * Revealable question/answer component for self-study. Uses the native
 * `<details>`/`<summary>` element for zero-JS reveal behaviour that works
 * SSR-only, is keyboard-accessible, and prints correctly.
 *
 * `children` is the answer body — static MDX prose rendered inside a `prose`
 * wrapper so Tailwind Typography styles apply to the revealed content.
 */
function QA({ question, children }: QAProps) {
  return (
    <details className="not-prose group my-4 rounded-lg border border-border bg-muted/40">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-90"
        />
        <span>{question}</span>
      </summary>
      <div className="prose dark:prose-invert border-t border-border px-3 py-2.5 text-sm">{children}</div>
    </details>
  );
}

export { QA };
export default QA;
