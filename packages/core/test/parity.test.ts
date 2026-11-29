import { describe, expect, it } from 'vitest';
import { normalizeWords, lcsDiff } from '../src/dictation/diff';
import { estimate } from '../src/stats/scoring';
import { rateCard } from '../src/vocab/card-srs';
import { recordWrong, reviewAnswer } from '../src/review/wrong-srs';
import type { WrongItem } from '../src/types/state';
import * as v1 from './fixtures/v1-logic.js';
import { NOW, seeded, ymd } from './helpers';

describe('parity with static web v1 (200 seeded random sequences)', () => {
  it('wrong-answer ladder matches record/reviewResult', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = seeded(seed);
      const S = { attempts: [] as unknown[], wrong: {} as Record<string, { step: number; due: string; n: number }> };
      let wrong: Record<string, WrongItem> = {};
      let day = '2026-01-01';
      for (let step = 0; step < 40; step++) {
        day = v1.addD(day, Math.floor(rng() * 4));
        const q = { id: `p5-${Math.floor(rng() * 4)}`, part: 'p5', topic: 't' };
        const ok = rng() < 0.5;
        const review = rng() < 0.5;
        if (review) {
          v1.reviewResult(S, day, q, ok);
          const prev = wrong[q.id];
          if (prev) {
            const next = reviewAnswer(prev, ok, ymd(day), NOW);
            if (next.resolvedAt) delete wrong[q.id];
            else wrong = { ...wrong, [q.id]: next };
          }
        } else {
          v1.record(S, day, q, ok);
          if (!ok) wrong = { ...wrong, [q.id]: recordWrong(wrong[q.id], ymd(day), NOW) };
        }
        const mine = Object.fromEntries(Object.entries(wrong).map(([k, w]) => [k, { step: w.step, due: w.due, n: w.n }]));
        expect(mine).toEqual(S.wrong);
      }
    }
  });

  it('rateCard matches v1', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = seeded(seed);
      let a: ReturnType<typeof v1.rateCard> | undefined;
      let b: ReturnType<typeof rateCard> | undefined;
      let day = '2026-01-01';
      for (let i = 0; i < 25; i++) {
        day = v1.addD(day, Math.floor(rng() * 3));
        const r = Math.floor(rng() * 4) as 0 | 1 | 2 | 3;
        a = v1.rateCard(a, r, day);
        if (a.ivl > 365) break; // core caps ivl at 365; v1 has no cap
        b = rateCard(b, r, ymd(day), NOW);
        expect({ ivl: b.ivl, ease: b.ease, due: b.due, born: b.born }).toEqual(a);
      }
    }
  });

  it('estimate and dictation diff match v1', () => {
    for (let i = 0; i <= 100; i++) expect(estimate(i / 100)).toEqual(v1.estimate(i / 100));
    const words = ['send', 'the', 'report', 'by', 'noon', 'please', 'today', 'we', 'meet'];
    for (let seed = 1; seed <= 200; seed++) {
      const rng = seeded(seed);
      const pick = () => Array.from({ length: Math.floor(rng() * 8) }, () => words[Math.floor(rng() * words.length)] as string).join(' ');
      const [ref, got] = [pick(), pick()];
      expect(normalizeWords(ref)).toEqual(v1.norm(ref));
      expect(lcsDiff(normalizeWords(ref), normalizeWords(got))).toEqual(v1.lcsDiff(v1.norm(ref), v1.norm(got)));
    }
  });
});
