import * as React from 'react';
import { CheckCircle2, CircleX, RotateCcw } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from './ui/radio-group.js';
import { Checkbox } from './ui/checkbox.js';
import {
  getQuizProgress,
  setQuestionAnswer,
  clearQuizProgress,
  type QuestionAnswer,
} from '../lib/quiz-store.js';
import { cn } from '../lib/utils.js';

/* ------------------------------------------------------------------ */
/*  Data model (discriminated union)                                    */
/* ------------------------------------------------------------------ */

export interface SingleQuestion {
  id: string;
  type: 'single';
  prompt: string;
  choices: string[];
  correct: number;
  explanation?: string;
}

export interface MultipleQuestion {
  id: string;
  type: 'multiple';
  prompt: string;
  choices: string[];
  correct: number[];
  explanation?: string;
}

export interface NumericQuestion {
  id: string;
  type: 'numeric';
  prompt: string;
  answer: number;
  tolerance?: number;
  unit?: string;
  explanation?: string;
}

export type Question = SingleQuestion | MultipleQuestion | NumericQuestion;

/* ------------------------------------------------------------------ */
/*  Shared feedback region                                              */
/* ------------------------------------------------------------------ */

interface FeedbackProps {
  correct: boolean | null;
  explanation?: string;
}

function Feedback({ correct, explanation }: FeedbackProps) {
  if (correct === null) return null;
  return (
    <div aria-live="polite" role="status" className="mt-3">
      <div
        className={cn(
          'flex items-center gap-2 text-sm font-medium',
          correct ? 'text-success' : 'text-destructive',
        )}
      >
        {correct ? (
          <>
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>Correct</span>
          </>
        ) : (
          <>
            <CircleX className="size-4 shrink-0" aria-hidden="true" />
            <span>Incorrect</span>
          </>
        )}
      </div>
      {explanation && (
        <p className="mt-1.5 text-sm text-muted-foreground">{explanation}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  SingleChoiceQuestion renderer                                       */
/* ------------------------------------------------------------------ */

export interface SingleChoiceQuestionProps {
  id: string;
  prompt: string;
  choices: string[];
  correct: number;
  explanation?: string;
  /** Called by Quiz when grading. */
  onGraded?: (correct: boolean) => void;
  /** Pre-loaded persisted answer. */
  persisted?: QuestionAnswer | undefined;
  /** Quiz id for persistence (standalone = own id). */
  quizId?: string;
}

function SingleChoiceQuestionRenderer({
  id,
  prompt,
  choices,
  correct,
  explanation,
  onGraded,
  persisted,
  quizId,
}: SingleChoiceQuestionProps) {
  const promptId = `q-${id}-prompt`;
  const [selected, setSelected] = React.useState<number | null>(
    persisted?.value != null ? (persisted.value as number) : null,
  );
  const [result, setResult] = React.useState<boolean | null>(
    persisted?.correct != null ? (persisted.correct as boolean) : null,
  );

  const handleCheck = () => {
    if (selected === null) return;
    const isCorrect = selected === correct;
    setResult(isCorrect);
    onGraded?.(isCorrect);
    const storeId = quizId ?? id;
    setQuestionAnswer(storeId, id, { value: selected, correct: isCorrect });
  };

  return (
    <div className="not-prose my-4 rounded-lg border border-border bg-card p-4">
      <p id={promptId} className="mb-3 text-sm font-medium text-foreground">
        {prompt}
      </p>
      <RadioGroup
        aria-labelledby={promptId}
        value={selected !== null ? String(selected) : undefined}
        onValueChange={(val: unknown) => {
          if (result !== null) return; // locked after grading
          setSelected(Number(val));
        }}
        disabled={result !== null}
      >
        {choices.map((choice, i) => {
          const itemId = `q-${id}-opt-${String(i)}`;
          return (
            <label
              key={itemId}
              htmlFor={itemId}
              className={cn(
                'flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm',
                'hover:bg-muted/60 transition-colors',
                result !== null && i === correct && 'bg-success/10',
                result !== null && i === selected && i !== correct && 'bg-destructive/10',
              )}
            >
              <RadioGroupItem value={String(i)} id={itemId} />
              <span>{choice}</span>
            </label>
          );
        })}
      </RadioGroup>
      {result === null && (
        <button
          type="button"
          onClick={handleCheck}
          disabled={selected === null}
          className="mt-3 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Check
        </button>
      )}
      <Feedback correct={result} explanation={explanation} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  MultipleChoiceQuestion renderer                                     */
/* ------------------------------------------------------------------ */

export interface MultipleChoiceQuestionProps {
  id: string;
  prompt: string;
  choices: string[];
  correct: number[];
  explanation?: string;
  onGraded?: (correct: boolean) => void;
  persisted?: QuestionAnswer | undefined;
  quizId?: string;
}

function MultipleChoiceQuestionRenderer({
  id,
  prompt,
  choices,
  correct,
  explanation,
  onGraded,
  persisted,
  quizId,
}: MultipleChoiceQuestionProps) {
  const promptId = `q-${id}-prompt`;
  const [selected, setSelected] = React.useState<Set<number>>(
    persisted?.value != null
      ? new Set(persisted.value as number[])
      : new Set(),
  );
  const [result, setResult] = React.useState<boolean | null>(
    persisted?.correct != null ? (persisted.correct as boolean) : null,
  );

  const toggleOption = (index: number) => {
    if (result !== null) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleCheck = () => {
    if (selected.size === 0) return;
    // Set equality: same size and every correct index selected
    const correctSet = new Set(correct);
    const isCorrect =
      selected.size === correctSet.size &&
      [...selected].every((v) => correctSet.has(v));
    setResult(isCorrect);
    onGraded?.(isCorrect);
    const storeId = quizId ?? id;
    setQuestionAnswer(storeId, id, { value: [...selected], correct: isCorrect });
  };

  return (
    <div className="not-prose my-4 rounded-lg border border-border bg-card p-4">
      <p id={promptId} className="mb-3 text-sm font-medium text-foreground">
        {prompt}
      </p>
      <div role="group" aria-labelledby={promptId} className="grid gap-2">
        {choices.map((choice, i) => {
          const itemId = `q-${id}-chk-${String(i)}`;
          const isCorrectOption = correct.includes(i);
          return (
            <label
              key={itemId}
              htmlFor={itemId}
              className={cn(
                'flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm',
                'hover:bg-muted/60 transition-colors',
                result !== null && isCorrectOption && 'bg-success/10',
                result !== null && selected.has(i) && !isCorrectOption && 'bg-destructive/10',
              )}
            >
              <Checkbox
                id={itemId}
                checked={selected.has(i)}
                onCheckedChange={() => toggleOption(i)}
                disabled={result !== null}
              />
              <span>{choice}</span>
            </label>
          );
        })}
      </div>
      {result === null && (
        <button
          type="button"
          onClick={handleCheck}
          disabled={selected.size === 0}
          className="mt-3 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Check
        </button>
      )}
      <Feedback correct={result} explanation={explanation} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  NumericQuestion renderer                                            */
/* ------------------------------------------------------------------ */

export interface NumericQuestionProps {
  id: string;
  prompt: string;
  answer: number;
  tolerance?: number;
  unit?: string;
  explanation?: string;
  onGraded?: (correct: boolean) => void;
  persisted?: QuestionAnswer | undefined;
  quizId?: string;
}

function NumericQuestionRenderer({
  id,
  prompt,
  answer,
  tolerance = 0,
  unit,
  explanation,
  onGraded,
  persisted,
  quizId,
}: NumericQuestionProps) {
  const inputId = `q-${id}-input`;
  const [value, setValue] = React.useState<string>(
    persisted?.value != null ? String(persisted.value) : '',
  );
  const [result, setResult] = React.useState<boolean | null>(
    persisted?.correct != null ? (persisted.correct as boolean) : null,
  );

  const handleCheck = () => {
    const parsed = parseFloat(value);
    if (isNaN(parsed)) return;
    const isCorrect = Math.abs(parsed - answer) <= tolerance;
    setResult(isCorrect);
    onGraded?.(isCorrect);
    const storeId = quizId ?? id;
    setQuestionAnswer(storeId, id, { value: parsed, correct: isCorrect });
  };

  return (
    <div className="not-prose my-4 rounded-lg border border-border bg-card p-4">
      <label htmlFor={inputId} className="mb-3 block text-sm font-medium text-foreground">
        {prompt}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => {
            if (result !== null) return;
            setValue(e.target.value);
          }}
          disabled={result !== null}
          className={cn(
            'h-9 w-32 rounded-md border border-input bg-background px-3 text-sm text-foreground',
            'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
        />
        {unit && (
          <span className="text-sm text-muted-foreground">{unit}</span>
        )}
      </div>
      {result === null && (
        <button
          type="button"
          onClick={handleCheck}
          disabled={value.trim() === '' || isNaN(parseFloat(value))}
          className="mt-3 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Check
        </button>
      )}
      <Feedback correct={result} explanation={explanation} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Quiz (composite)                                                    */
/* ------------------------------------------------------------------ */

export interface QuizProps {
  id: string;
  title?: string;
  questions: Question[];
}

function QuizImpl({ id, title, questions }: QuizProps) {
  const persisted = getQuizProgress(id);
  const [answers, setAnswers] = React.useState<Record<string, { correct: boolean }>>(
    () => {
      const init: Record<string, { correct: boolean }> = {};
      for (const [qId, ans] of Object.entries(persisted)) {
        init[qId] = { correct: ans.correct };
      }
      return init;
    },
  );

  const score = Object.values(answers).filter((a) => a.correct).length;
  const total = questions.length;
  const allAnswered = Object.keys(answers).length === total;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;

  const handleGraded = (questionId: string) => (correct: boolean) => {
    setAnswers((prev) => ({ ...prev, [questionId]: { correct } }));
  };

  const handleReset = () => {
    clearQuizProgress(id);
    setAnswers({});
    // Force re-mount of question renderers by key change — handled via key on the wrapper
    setResetKey((k) => k + 1);
  };

  const [resetKey, setResetKey] = React.useState(0);

  const renderQuestion = (q: Question) => {
    const qPersisted = persisted[q.id];
    switch (q.type) {
      case 'single':
        return (
          <SingleChoiceQuestionRenderer
            key={`${q.id}-${String(resetKey)}`}
            id={q.id}
            prompt={q.prompt}
            choices={q.choices}
            correct={q.correct}
            explanation={q.explanation}
            onGraded={handleGraded(q.id)}
            persisted={qPersisted}
            quizId={id}
          />
        );
      case 'multiple':
        return (
          <MultipleChoiceQuestionRenderer
            key={`${q.id}-${String(resetKey)}`}
            id={q.id}
            prompt={q.prompt}
            choices={q.choices}
            correct={q.correct}
            explanation={q.explanation}
            onGraded={handleGraded(q.id)}
            persisted={qPersisted}
            quizId={id}
          />
        );
      case 'numeric':
        return (
          <NumericQuestionRenderer
            key={`${q.id}-${String(resetKey)}`}
            id={q.id}
            prompt={q.prompt}
            answer={q.answer}
            tolerance={q.tolerance}
            unit={q.unit}
            explanation={q.explanation}
            onGraded={handleGraded(q.id)}
            persisted={qPersisted}
            quizId={id}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="not-prose my-6 rounded-lg border border-border bg-card/50 p-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        {title && (
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
        )}
        <span
          role="status"
          className="ml-auto inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
        >
          {score}/{total}
        </span>
      </div>

      {/* Questions */}
      {questions.map((q) => (
        <React.Fragment key={`${q.id}-${String(resetKey)}`}>
          {renderQuestion(q)}
        </React.Fragment>
      ))}

      {/* Final result panel */}
      {allAnswered && (
        <div className="mt-4 rounded-lg border border-border bg-muted/40 p-4">
          <div aria-live="polite" role="status" className="text-center">
            <p className="text-lg font-semibold text-foreground">
              {score}/{total} ({pct}%)
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {pct >= 70 ? 'Well done!' : 'Keep studying and try again.'}
            </p>
          </div>
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Standalone question wrappers (island impls for standalone usage)    */
/* ------------------------------------------------------------------ */

/**
 * Standalone SingleChoiceQuestion — wraps the renderer with its own persistence.
 */
function StandaloneSingleChoice(props: {
  id: string;
  prompt: string;
  choices: string[];
  correct: number;
  explanation?: string;
}) {
  const persisted = getQuizProgress(props.id)[props.id];
  return (
    <SingleChoiceQuestionRenderer
      {...props}
      persisted={persisted}
      quizId={props.id}
    />
  );
}

/**
 * Standalone MultipleChoiceQuestion — wraps the renderer with its own persistence.
 */
function StandaloneMultipleChoice(props: {
  id: string;
  prompt: string;
  choices: string[];
  correct: number[];
  explanation?: string;
}) {
  const persisted = getQuizProgress(props.id)[props.id];
  return (
    <MultipleChoiceQuestionRenderer
      {...props}
      persisted={persisted}
      quizId={props.id}
    />
  );
}

/**
 * Standalone NumericQuestion — wraps the renderer with its own persistence.
 */
function StandaloneNumericQuestion(props: {
  id: string;
  prompt: string;
  answer: number;
  tolerance?: number;
  unit?: string;
  explanation?: string;
}) {
  const persisted = getQuizProgress(props.id)[props.id];
  return (
    <NumericQuestionRenderer
      {...props}
      persisted={persisted}
      quizId={props.id}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Exports — Quiz is the default (registered as "Quiz" island).       */
/*  The standalone wrappers are registered as separate island names.    */
/* ------------------------------------------------------------------ */

export default QuizImpl;

export {
  QuizImpl,
  StandaloneSingleChoice,
  StandaloneMultipleChoice,
  StandaloneNumericQuestion,
};
