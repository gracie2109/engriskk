import type { Part, Question, QuestionBank, QuestionId } from '../types/question';
import { idsOfPart } from './question-bank';
import { shuffle } from './shuffle';

const QUICK_COUNTS: [Part, number][] = [['p2', 4], ['p3', 4], ['p5', 8], ['p7', 4]];
const FULL_ORDER: Part[] = ['p2', 'p3', 'p5', 'p7'];

/** quick: 20 random questions (4/4/8/4). full: every question, shuffled inside each part. */
export const mockIds = (bank: QuestionBank, mode: 'quick' | 'full', rng: () => number): QuestionId[] => {
  if (mode === 'full') return FULL_ORDER.flatMap((p) => shuffle(idsOfPart(bank, p), rng));
  return QUICK_COUNTS.flatMap(([p, n]) => shuffle(idsOfPart(bank, p), rng).slice(0, n));
};

export type GradeInput = { q: Question; picked: number | null; answerIndex: number };
export type GradeResult = {
  ok: number;
  n: number;
  byPart: Partial<Record<Part, [number, number]>>;
  wrongIds: QuestionId[];
};

export const gradeQuiz = (qs: GradeInput[]): GradeResult => {
  const byPart: Partial<Record<Part, [number, number]>> = {};
  const wrongIds: QuestionId[] = [];
  let ok = 0;
  for (const { q, picked, answerIndex } of qs) {
    const right = picked === answerIndex;
    const cell = byPart[q.part] ?? [0, 0];
    byPart[q.part] = [cell[0] + (right ? 1 : 0), cell[1] + 1];
    if (right) ok++;
    else wrongIds.push(q.id);
  }
  return { ok, n: qs.length, byPart, wrongIds };
};
