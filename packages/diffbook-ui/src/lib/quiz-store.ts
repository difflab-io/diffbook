import { persistentAtom } from '@nanostores/persistent';

/* ------------------------------------------------------------------ */
/*  Quiz / question progress persistence (localStorage via nanostores) */
/* ------------------------------------------------------------------ */

/**
 * Per-question answer record stored in the quiz progress map.
 */
export interface QuestionAnswer {
  /** The user's raw answer (selected index, set of indices, or numeric value). */
  value: unknown;
  /** Whether the answer was graded correct. */
  correct: boolean;
}

/**
 * Progress state for a single quiz (or standalone question).
 * Keyed by question `id` within the quiz.
 */
export type QuizProgress = Record<string, QuestionAnswer>;

/**
 * Internal: the full persisted state is a map of quiz-id -> QuizProgress.
 * We use a single atom for all quizzes to keep the API simple.
 * Each quiz (or standalone question acting as a quiz of one) is keyed separately.
 */
const $allProgress = persistentAtom<Record<string, QuizProgress>>(
  'diffbook:quiz',
  {},
  { encode: JSON.stringify, decode: JSON.parse },
);

/**
 * Get persisted progress for a quiz (or standalone question).
 */
export function getQuizProgress(quizId: string): QuizProgress {
  return $allProgress.get()[quizId] ?? {};
}

/**
 * Record an answer for a question within a quiz (or standalone).
 */
export function setQuestionAnswer(
  quizId: string,
  questionId: string,
  answer: QuestionAnswer,
): void {
  const all = { ...$allProgress.get() };
  const quiz = { ...(all[quizId] ?? {}) };
  quiz[questionId] = answer;
  all[quizId] = quiz;
  $allProgress.set(all);
}

/**
 * Clear all progress for a quiz (reset).
 */
export function clearQuizProgress(quizId: string): void {
  const all = { ...$allProgress.get() };
  delete all[quizId];
  $allProgress.set(all);
}

export { $allProgress };
