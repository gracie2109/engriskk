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
export type ThemeChoice = 'auto' | 'light' | 'dark';

/** Everything stored on the device (and synced from M5). Keys of `done` look like 'YYYY-MM-DD:vocab'. */
export type UserState = {
  version: 2;
  profile: Profile | null;
  theme: ThemeChoice;
  ttsRate: number;
  xp: number;
  act: Record<string, number>;
  done: Record<string, boolean>;
  attempts: Attempt[];
  wrong: Record<QuestionId, WrongItem>;
  srs: Record<string, CardState>;
  words: UserWord[];
  dict: Record<string, { acc: number; day: Ymd }>;
  speak: Record<string, SpeakNote>;
  mocks: MockResult[];
};
