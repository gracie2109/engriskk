import { describe, expect, it } from 'vitest';
import { seeded } from '../../test/helpers';
import type { ContentBundle, SubQuestion } from '../types/content';
import { gradeQuiz, mockIds } from './mock';
import { buildQuestionBank, idsOfPart } from './question-bank';
import { shuffle, shuffleOptions } from './shuffle';

const sq = (id: string): SubQuestion => ({ id, stem: 's', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'e' });
const content = {
  days: [], dictation: [], vocab: [], grammar: [], speaking: [],
  p5: Array.from({ length: 40 }, (_, i) => ({ id: `p5-${i}`, topic: 'tobe', stem: 's', options: ['a', 'b', 'c', 'd'], answer: 1, explanation: 'e' })),
  p2: Array.from({ length: 15 }, (_, i) => ({ id: `p2-${i}`, prompt: 'p', options: ['a', 'b', 'c'], answer: 0, explanation: 'e' })),
  p3: Array.from({ length: 4 }, (_, i) => ({ id: `p3-${i}`, lines: ['Woman: Hi'], questions: [sq(`p3-${i}-0`), sq(`p3-${i}-1`)] })),
  p7: Array.from({ length: 4 }, (_, i) => ({ id: `p7-${i}`, title: 't', text: 'x', questions: [sq(`p7-${i}-0`), sq(`p7-${i}-1`), sq(`p7-${i}-2`)] })),
} satisfies ContentBundle;
const bank = buildQuestionBank(content);

describe('question bank', () => {
  it('builds 75 questions with v1 ids and contexts', () => {
    expect(Object.keys(bank)).toHaveLength(75);
    expect(bank['p3-1-0']?.context?.audio).toEqual(['Woman: Hi']);
    expect(bank['p7-2-1']?.context?.title).toBe('t');
    expect(bank['p2-3']?.answer).toBe(0);
    expect(idsOfPart(bank, 'p5')).toHaveLength(40);
  });
});

describe('mock and shuffle', () => {
  it('quick mock is 4/4/8/4 without duplicates', () => {
    const ids = mockIds(bank, 'quick', seeded(7));
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);
    expect(ids.filter((i) => i.startsWith('p5')).length).toBe(8);
  });
  it('full mock has every question, grouped by part, repeatable by seed', () => {
    const a = mockIds(bank, 'full', seeded(3));
    expect(a).toHaveLength(75);
    expect(a).toEqual(mockIds(bank, 'full', seeded(3)));
    expect(a[0]?.startsWith('p2')).toBe(true);
  });
  it('shuffle keeps elements and options track the answer', () => {
    expect(shuffle([1, 2, 3, 4], seeded(1)).sort()).toEqual([1, 2, 3, 4]);
    const q = bank['p5-0'];
    if (!q) throw new Error('missing');
    const { order, answerIndex } = shuffleOptions(q, seeded(9));
    expect(order[answerIndex]).toBe(q.answer);
  });
  it('grades a quiz', () => {
    const q0 = bank['p5-0'];
    const q1 = bank['p2-0'];
    if (!q0 || !q1) throw new Error('missing');
    const r = gradeQuiz([{ q: q0, picked: 1, answerIndex: 1 }, { q: q1, picked: null, answerIndex: 0 }]);
    expect(r).toEqual({ ok: 1, n: 2, byPart: { p5: [1, 1], p2: [0, 1] }, wrongIds: ['p2-0'] });
  });
});
