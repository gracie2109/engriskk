import { describe, expect, it } from 'vitest';
import { ymd } from '../../test/helpers';
import type { Profile } from '../types/state';
import { dayN, started, taskDoneKey, tasksFor } from './day';

const profile: Profile = { name: 'a', level: 'A2', target: 500, dailyMinutes: 180, start: ymd('2026-11-23') };

describe('plan day', () => {
  it('defaults to 1 without a profile', () => {
    expect(dayN(null, ymd('2026-11-23'))).toBe(1);
    expect(started(null, ymd('2026-11-23'))).toBe(false);
  });
  it('clamps before start and after day 90', () => {
    expect(dayN(profile, ymd('2026-11-01'))).toBe(1);
    expect(started(profile, ymd('2026-11-01'))).toBe(false);
    expect(dayN(profile, ymd('2026-11-23'))).toBe(1);
    expect(started(profile, ymd('2026-11-23'))).toBe(true);
    expect(dayN(profile, ymd('2027-02-20'))).toBe(90);
    expect(dayN(profile, ymd('2027-06-01'))).toBe(90);
  });
  it('picks tasks by daily minutes', () => {
    expect(tasksFor(60)).toEqual(['vocab', 'listen', 'speak']);
    expect(tasksFor(180)).toHaveLength(6);
  });
  it('keeps the v1 done key format', () => {
    expect(taskDoneKey(ymd('2026-11-23'), 'vocab')).toBe('2026-11-23:vocab');
  });
});
