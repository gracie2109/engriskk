import { describe, expect, it } from 'vitest';
import { NOW, seeded, ymd } from '../../test/helpers';
import type { CardState } from '../types/state';
import { knownCount, rateCard, vocabQueue } from './card-srs';

const t0 = ymd('2026-01-01');

describe('card-srs', () => {
  it('rates a new card at each level', () => {
    expect(rateCard(undefined, 0, t0, NOW)).toMatchObject({ ivl: 1, due: t0 });
    expect(rateCard(undefined, 1, t0, NOW).ivl).toBe(1);
    expect(rateCard(undefined, 2, t0, NOW)).toMatchObject({ ivl: 2, due: '2026-01-03' });
    const easy = rateCard(undefined, 3, t0, NOW);
    expect(easy.ivl).toBe(4);
    expect(easy.ease).toBeCloseTo(2.4);
  });
  it('never drops ease below 1.3', () => {
    let c: CardState | undefined;
    for (let i = 0; i < 20; i++) c = rateCard(c, 0, t0, NOW);
    expect(c?.ease).toBeCloseTo(1.3);
  });
  const deck = Array.from({ length: 30 }, (_, i) => ({ word: `w${i}` }));
  it('limits new cards to 15 per day', () => {
    expect(vocabQueue(deck, {}, t0, seeded(1)).fresh).toHaveLength(15);
    const srs: Record<string, CardState> = {};
    for (let i = 0; i < 10; i++) srs[`w${i}`] = rateCard(undefined, 2, t0, NOW);
    expect(vocabQueue(deck, srs, t0, seeded(1)).fresh).toHaveLength(5);
    expect(vocabQueue(deck, srs, ymd('2026-01-02'), seeded(1)).fresh).toHaveLength(15);
  });
  it('queues due cards and counts known ones', () => {
    const c = rateCard(undefined, 2, t0, NOW);
    const srs = { w0: c, w1: { ...c, ivl: 9 } };
    expect(vocabQueue(deck, srs, ymd('2026-01-03'), seeded(1)).due.map((d) => d.word).sort()).toEqual(['w0', 'w1']);
    expect(knownCount(srs)).toBe(1);
  });
});

describe('card-srs cap', () => {
  it('caps the interval at 365 days', () => {
    let c: CardState | undefined;
    for (let i = 0; i < 30; i++) c = rateCard(c, 3, t0, NOW);
    expect(c?.ivl).toBe(365);
  });
});
