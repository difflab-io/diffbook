import * as React from 'react';
import { Island } from '../lib/island.js';

/* ------------------------------------------------------------------ */
/*  Re-export types for the public API                                  */
/* ------------------------------------------------------------------ */

export type { Question, QuizProps } from './Quiz.impl.js';

export interface QuizIslandProps {
  id: string;
  title?: string;
  questions: import('./Quiz.impl.js').Question[];
}

/**
 * MDX-map wrapper for the Quiz island. Renders an `<Island>` placeholder at
 * SSR time; the client entry lazy-loads the real Quiz implementation and
 * hydrates it. Props must be JSON-serializable (they are -- pure data).
 */
export function Quiz(props: QuizIslandProps) {
  return (
    <Island name="Quiz" props={props}>
      <div className="my-6 flex items-center justify-center rounded-lg border border-border bg-muted/40 p-6">
        <span className="text-sm text-muted-foreground">Loading quiz...</span>
      </div>
    </Island>
  );
}

export default Quiz;
