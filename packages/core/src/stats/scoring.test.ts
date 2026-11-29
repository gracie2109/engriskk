import { describe, expect, it } from 'vitest';
import { ymd } from '../../test/helpers';
import type { Attempt } from '../types/state';
import { accuracyByPart, estimate, topWrongTopics } from './scoring';

const att = (part: Attempt['part'], topic: string, ok: boolean): Attempt => ({ id: 'x', day: ymd('2026-01-01'), part, topic, ok });

describe('scoring', () => {
  it('estimates the v1 bands', () => {
    expect(estimate(0)).toEqual([60, 140]);
    expect(estimate(1)).toEqual([810, 890]);
    expect(estimate(0.5)).toEqual([435, 515]);
  });
  it('returns multiples of 5 and stays within 10..990', () => {
    for (const a of [0.333, 0.777, 1.5, -1]) {
      const [lo, hi] = estimate(a);
      expect(lo % 5).toBe(0);
      expect(lo).toBeGreaterThanOrEqual(10);
      expect(hi).toBeLessThanOrEqual(990);
    }
  });
  it('groups accuracy and wrong topics', () => {
    const a = [att('p5', 'tobe', false), att('p5', 'tobe', false), att('p5', 'ps', true), att('p2', 'resp', false)];
    expect(accuracyByPart(a)).toEqual({ p5: [1, 3], p2: [0, 1] });
    expect(topWrongTopics(a, 1)).toEqual([['tobe', 2]]);
  });
});
