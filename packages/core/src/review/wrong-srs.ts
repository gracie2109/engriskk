import { addDays } from '../date/ymd';
import type { Ymd } from '../types/date';
import type { QuestionBank, QuestionId } from '../types/question';
import type { WrongItem } from '../types/state';

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

/** A wrong answer in normal practice: restart the ladder, due tomorrow. */
export const recordWrong = (prev: WrongItem | undefined, today: Ymd, nowIso: string): WrongItem => ({
  step: 0,
  due: addDays(today, 1),
  n: (prev?.n ?? 0) + 1,
  updatedAt: nowIso,
});

export const reviewAnswer = (prev: WrongItem, ok: boolean, today: Ymd, nowIso: string): WrongItem => {
  if (!ok) return { step: 0, due: addDays(today, 1), n: prev.n, updatedAt: nowIso };
  const step = prev.step + 1;
  if (step >= REVIEW_INTERVALS.length) {
    return { ...prev, step, resolvedAt: today, updatedAt: nowIso };
  }
  return { step, due: addDays(today, REVIEW_INTERVALS[step] ?? 1), n: prev.n, updatedAt: nowIso };
};

export const isResolved = (w: WrongItem): boolean => w.resolvedAt !== undefined;

/** Due (or overdue), unresolved, still in the bank. Oldest due first. */
export const dueWrongIds = (
  wrong: Record<QuestionId, WrongItem>,
  today: Ymd,
  bank: QuestionBank,
): QuestionId[] =>
  Object.entries(wrong)
    .filter(([id, w]) => !isResolved(w) && w.due <= today && id in bank)
    .sort(([ia, a], [ib, b]) => (a.due === b.due ? (ia < ib ? -1 : 1) : a.due < b.due ? -1 : 1))
    .map(([id]) => id);
