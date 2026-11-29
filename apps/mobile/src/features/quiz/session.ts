import type { TaskKey } from '@lt90/core';

export type QuizConfig = {
  title: string;
  ids: string[];
  /** instant: answer shows at once. deferred: answers show after finishing (mock tests). review: instant, updates the wrong-answer ladder. */
  mode: 'instant' | 'deferred' | 'review';
  backHref: string;
  mockMode?: 'quick' | 'full';
  /** Task ticked when the quiz is finished. */
  markTask?: TaskKey;
};

let current: QuizConfig | null = null;

/** The screen that starts a quiz calls this, then navigates to /quiz. */
export const startQuiz = (config: QuizConfig): void => {
  current = config;
};
export const getQuiz = (): QuizConfig | null => current;
