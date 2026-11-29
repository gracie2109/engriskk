import { describe, expect, it } from 'vitest';
import { NOW, ymd } from '../../test/helpers';
import type { Question, QuestionBank } from '../types/question';
import type { WrongItem } from '../types/state';
import { dueWrongIds, isResolved, recordWrong, reviewAnswer } from './wrong-srs';

const t0 = ymd('2026-01-01');

describe('wrong-srs', () => {
  it('records a wrong answer due tomorrow and accumulates n', () => {
    const a = recordWrong(undefined, t0, NOW);
    expect(a).toMatchObject({ step: 0, due: '2026-01-02', n: 1 });
    expect(recordWrong(a, t0, NOW).n).toBe(2);
  });
  it('climbs the ladder 3, 7, 14, 30 then resolves', () => {
    let w: WrongItem = recordWrong(undefined, t0, NOW);
    const dues: string[] = [];
    for (let i = 0; i < 5; i++) {
      w = reviewAnswer(w, true, t0, NOW);
      dues.push(w.due);
    }
    expect(dues.slice(0, 4)).toEqual(['2026-01-04', '2026-01-08', '2026-01-15', '2026-01-31']);
    expect(isResolved(w)).toBe(true);
  });
  it('a wrong answer at step 3 resets to step 0', () => {
    let w = recordWrong(undefined, t0, NOW);
    for (let i = 0; i < 3; i++) w = reviewAnswer(w, true, t0, NOW);
    const r = reviewAnswer(w, false, t0, NOW);
    expect(r).toMatchObject({ step: 0, due: '2026-01-02' });
  });
  const q = (id: string): Question => ({ id, part: 'p5', topic: 't', stem: 's', options: ['a', 'b'], answer: 0, explanation: 'e' });
  const bank: QuestionBank = { a: q('a'), b: q('b') };
  it('lists due and overdue ids, drops missing and resolved ones', () => {
    const wrong: Record<string, WrongItem> = {
      a: { step: 0, due: ymd('2025-12-01'), n: 1, updatedAt: NOW },
      b: { step: 0, due: ymd('2026-02-01'), n: 1, updatedAt: NOW },
      gone: { step: 0, due: ymd('2025-12-01'), n: 1, updatedAt: NOW },
    };
    expect(dueWrongIds(wrong, t0, bank)).toEqual(['a']);
    const done = { ...wrong, a: { ...(wrong.a as WrongItem), resolvedAt: t0 } };
    expect(dueWrongIds(done, t0, bank)).toEqual([]);
  });
});
