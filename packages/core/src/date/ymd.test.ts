import { describe, expect, it } from 'vitest';
import { ymd } from '../../test/helpers';
import { addDays, diffDays, formatDdMm, isYmd, parseYmd, toYmd } from './ymd';

describe('ymd', () => {
  it('adds across month, leap year and year end', () => {
    expect(addDays(ymd('2026-01-31'), 1)).toBe('2026-02-01');
    expect(addDays(ymd('2028-02-28'), 1)).toBe('2028-02-29');
    expect(addDays(ymd('2026-12-31'), 1)).toBe('2027-01-01');
    expect(addDays(ymd('2026-03-01'), -1)).toBe('2026-02-28');
  });
  it('diffDays can be negative', () => {
    expect(diffDays(ymd('2026-01-10'), ymd('2026-01-01'))).toBe(9);
    expect(diffDays(ymd('2026-01-01'), ymd('2026-01-10'))).toBe(-9);
  });
  it('validates dates', () => {
    expect(isYmd('2026-02-30')).toBe(false);
    expect(isYmd('2026-2-3')).toBe(false);
    expect(isYmd('2028-02-29')).toBe(true);
  });
  it('parses and formats', () => {
    expect(parseYmd(ymd('2026-12-05'))).toEqual({ y: 2026, m: 12, d: 5 });
    expect(formatDdMm(ymd('2026-12-05'))).toBe('05/12');
    expect(() => parseYmd('nope' as never)).toThrow();
  });
  it('toYmd uses local calendar date', () => {
    expect(toYmd(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('is stable across a US DST change', () => {
    // Works in any TZ because arithmetic goes through UTC.
    expect(diffDays(ymd('2026-03-09'), ymd('2026-03-08'))).toBe(1);
    expect(addDays(ymd('2026-11-01'), 1)).toBe('2026-11-02');
  });
});
