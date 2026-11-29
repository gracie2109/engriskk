import type { Ymd } from './date';
import type { Part, QuestionId } from './question';

export type Profile = {
  name: string;
  level: string;
  target: number;
  dailyMinutes: number;
  start: Ymd;
};

export type WrongItem = { step: number; due: Ymd; n: number; resolvedAt?: Ymd; updatedAt: string };

export type Attempt = {
  id: string;
  day: Ymd;
  part: Part;
  topic: string;
  ok: boolean;
  qid?: QuestionId;
};

export type MockResult = {
  id: string;
  day: Ymd;
  mode: 'quick' | 'full';
  n: number;
  ok: number;
  lo: number;
  hi: number;
  byPart: Partial<Record<Part, [number, number]>>;
  durationSec: number;
};

export type CardState = { ivl: number; ease: number; due: Ymd; born: Ymd; updatedAt: string };
/** 0 = forgot, 1 = hard, 2 = good, 3 = easy */
export type Rating = 0 | 1 | 2 | 3;

export type UserWord = { word: string; pos: string; meaningVi: string; example: string; source: 'dictation' | 'manual' | 'import-v1'; deleted: boolean; updatedAt: string };
export type SpeakNote = { rating: 1 | 2 | 3; day: Ymd; updatedAt: string };
export type DayActivity = { count: number; xp: number };
export type ThemeChoice = 'auto' | 'light' | 'dark';

/** Everything stored on the device (and synced from M5). Keys of `done` look like 'YYYY-MM-DD:vocab'. */
export type UserState = {
  version: 2;
  profile: Profile | null;
  theme: ThemeChoice;
  ttsRate: number;
  /** Total XP = xpBase + sum of xp in `own` and `others`. Cached; recomputed by the reducer. */
  xp: number;
  /** Activity count per day (own + others). Cached. */
  act: Record<string, number>;
  /** XP imported from the static web v1 (it kept no per-day XP). */
  xpBase: number;
  /** This device's activity per day (what it uploads). */
  own: Record<string, DayActivity>;
  /** Other devices' activity, keyed 'YYYY-MM-DD|deviceId' (read from the server). */
  others: Record<string, DayActivity>;
  /** ISO time of the last local edit of profile, settings and each task ('profile', 'settings', 'task:<day>:<key>'). Used to resolve sync conflicts. */
  stamps: Record<string, string>;
  done: Record<string, boolean>;
  attempts: Attempt[];
  wrong: Record<QuestionId, WrongItem>;
  srs: Record<string, CardState>;
  words: UserWord[];
  dict: Record<string, { acc: number; day: Ymd }>;
  speak: Record<string, SpeakNote>;
  mocks: MockResult[];
};
