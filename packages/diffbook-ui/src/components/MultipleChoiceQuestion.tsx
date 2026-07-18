import * as React from 'react';
import { Island } from '../lib/island.js';

export interface MultipleChoiceQuestionProps {
  id: string;
  prompt: string;
  choices: string[];
  correct: number[];
  explanation?: string;
}

/**
 * MDX-map wrapper for a standalone multiple-choice question island.
 * Renders an `<Island>` placeholder at SSR time; the client entry lazy-loads
 * the real implementation and hydrates it.
 */
export function MultipleChoiceQuestion(props: MultipleChoiceQuestionProps) {
  return (
    <Island name="MultipleChoiceQuestion" props={props}>
      <div className="my-4 flex items-center justify-center rounded-lg border border-border bg-muted/40 p-4">
        <span className="text-sm text-muted-foreground">Loading question...</span>
      </div>
    </Island>
  );
}

export default MultipleChoiceQuestion;
