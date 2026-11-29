import type { MockResult, Profile, Question, Rating, TaskKey, ThemeChoice, UserState, Ymd } from '@lt90/core';

export type Action =
  | { type: 'profile/set'; profile: Profile }
  | { type: 'settings/set'; theme?: ThemeChoice; ttsRate?: number }
  | { type: 'task/toggle'; key: TaskKey }
  | { type: 'task/mark'; key: TaskKey }
  | { type: 'quiz/answer'; question: Question; ok: boolean }
  | { type: 'quiz/finish'; correct: number }
  | { type: 'review/answer'; question: Question; ok: boolean }
  | { type: 'mock/finish'; result: Omit<MockResult, 'id' | 'day'> }
  | { type: 'vocab/rate'; word: string; rating: Rating }
  | { type: 'dict/score'; itemId: string; acc: number }
  | { type: 'speak/rate'; promptId: string; rating: 1 | 2 | 3 }
  | { type: 'words/add'; word: { word: string; pos: string; meaningVi: string; example: string } }
  | { type: 'state/replace'; state: UserState }
  | { type: 'reset' };

/** Side inputs the reducer must not read itself (keeps it pure and testable). */
export type Ctx = { today: Ymd; nowIso: string; newId: () => string };
