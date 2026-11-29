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
