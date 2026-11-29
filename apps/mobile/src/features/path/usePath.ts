import { addDays, dayN, started, taskDoneKey, tasksFor, type DayItem } from '@lt90/core';
import { content } from '@lt90/content';
import { useAppState, useTodayYmd } from '../../state/AppProvider';

export type WeekRow = { week: number; phase: 1 | 2 | 3; days: { item: DayItem; done: boolean; today: boolean }[] };

/** Weeks of the 90-day plan with a "done" flag per day (all of that day's tasks ticked). */
export const usePath = () => {
  const today = useTodayYmd();
  const profile = useAppState((s) => s.profile);
  const doneMap = useAppState((s) => s.done);
  const current = dayN(profile, today);
  const keys = tasksFor(profile?.dailyMinutes ?? 90);

  const isDone = (n: number): boolean => {
    if (!profile) return false;
    const ymd = addDays(profile.start, n - 1);
    return keys.every((k) => doneMap[taskDoneKey(ymd, k)]);
  };

  const weeks = new Map<number, WeekRow>();
  for (const item of content.days) {
    const row = weeks.get(item.week) ?? { week: item.week, phase: item.phase, days: [] };
    row.days.push({ item, done: isDone(item.n), today: started(profile, today) && item.n === current });
    weeks.set(item.week, row);
  }
  const rows = [...weeks.values()];
  const doneCount = rows.reduce((a, r) => a + r.days.filter((d) => d.done).length, 0);
  return { rows, current, doneCount, total: content.days.length };
};
