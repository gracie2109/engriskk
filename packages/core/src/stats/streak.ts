import { addDays } from '../date/ymd';
import type { Ymd } from '../types/date';

export const XP = {
  task: 15,
  correct: 10,
  card: 5,
  selfRated: 20,
  dictationBase: 10,
} as const;

export const dictationXp = (acc: number): number => XP.dictationBase + Math.round(acc / 10);

/** Consecutive active days ending today (or yesterday if today is still empty). */
export const streak = (act: Record<string, number>, today: Ymd): number => {
  let d = today;
  if (!act[d]) d = addDays(d, -1);
  let n = 0;
  while (act[d]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
};

export const totalActivity = (rows: { day: Ymd; count: number }[]): Record<Ymd, number> => {
  const out: Record<Ymd, number> = {};
  for (const { day, count } of rows) out[day] = (out[day] ?? 0) + count;
  return out;
};

/** Each XP gain counts as one activity for the day (like v1). */
export const bumpActivity = (act: Record<string, number>, today: Ymd): Record<string, number> => ({
  ...act,
  [today]: (act[today] ?? 0) + 1,
});
