import { diffDays } from '../date/ymd';
import type { Ymd } from '../types/date';
import type { Profile } from '../types/state';

export const PLAN_DAYS = 90;
export type TaskKey = 'vocab' | 'listen' | 'gram' | 'read' | 'speak' | 'log';

const ALL_TASKS: TaskKey[] = ['vocab', 'listen', 'gram', 'read', 'speak', 'log'];
const SHORT_TASKS: TaskKey[] = ['vocab', 'listen', 'speak'];

/** Plan day 1..90 for `today`; clamps and defaults to 1 without a profile. */
export const dayN = (profile: Profile | null, today: Ymd): number => {
  if (!profile) return 1;
  return Math.min(PLAN_DAYS, Math.max(1, diffDays(today, profile.start) + 1));
};

export const started = (profile: Profile | null, today: Ymd): boolean =>
  profile !== null && diffDays(today, profile.start) >= 0;

export const tasksFor = (dailyMinutes: number): TaskKey[] =>
  dailyMinutes <= 60 ? [...SHORT_TASKS] : [...ALL_TASKS];

/** Same format as the static web v1: 'YYYY-MM-DD:key'. */
export const taskDoneKey = (day: Ymd, k: TaskKey): string => `${day}:${k}`;
