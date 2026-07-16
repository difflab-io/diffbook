import * as React from 'react';
import { Island } from '../lib/island.js';

export interface NumericQuestionProps {
  id: string;
  prompt: string;
  answer: number;
  tolerance?: number;
  unit?: string;
  explanation?: string;
}

/**
 * MDX-map wrapper for a standalone numeric question island.
 * Renders an `<Island>` placeholder at SSR time; the client entry lazy-loads
 * the real implementation and hydrates it.
 */
export function NumericQuestion(props: NumericQuestionProps) {
  return (
    <Island name="NumericQuestion" props={props}>
      <div className="my-4 flex items-center justify-center rounded-lg border border-border bg-muted/40 p-4">
        <span className="text-sm text-muted-foreground">Loading question...</span>
      </div>
    </Island>
  );
}

export default NumericQuestion;
