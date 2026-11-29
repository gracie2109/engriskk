import { describe, expect, it } from 'vitest';
import { ymd } from '../../test/helpers';
import { bumpActivity, dictationXp, streak, totalActivity } from './streak';

const today = ymd('2026-01-10');

describe('streak', () => {
  it('counts consecutive days', () => {
    expect(streak({}, today)).toBe(0);
    expect(streak({ '2026-01-09': 1 }, today)).toBe(1);
    expect(streak({ '2026-01-10': 1, '2026-01-09': 2, '2026-01-08': 1 }, today)).toBe(3);
    expect(streak({ '2026-01-10': 1, '2026-01-08': 1 }, today)).toBe(1);
  });
  it('merges rows and bumps activity', () => {
    expect(totalActivity([{ day: today, count: 1 }, { day: today, count: 2 }])).toEqual({ [today]: 3 });
    expect(bumpActivity({ [today]: 1 }, today)[today]).toBe(2);
  });
  it('computes dictation xp', () => {
    expect(dictationXp(85)).toBe(19);
  });
});
