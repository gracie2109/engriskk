import {
  XP, dictationXp, rateCard, recordWrong, reviewAnswer, taskDoneKey,
  type Attempt, type Question, type UserState,
} from '@lt90/core';
import type { Action, Ctx } from './actions';
import { initialState } from './state';

export const MAX_ATTEMPTS = 800;

/** Recomputes the cached totals (`xp`, `act`) from base, own and others. */
export const withTotals = (s: UserState): UserState => {
  let xp = s.xpBase;
  const act: Record<string, number> = {};
  const add = (day: string, a: { count: number; xp: number }) => {
    xp += a.xp;
    act[day] = (act[day] ?? 0) + a.count;
  };
  for (const [day, a] of Object.entries(s.own)) add(day, a);
  for (const [key, a] of Object.entries(s.others)) add(key.split('|')[0] as string, a);
  return { ...s, xp, act };
};

const bump = (s: UserState, points: number, ctx: Ctx): UserState => {
  const cur = s.own[ctx.today] ?? { count: 0, xp: 0 };
  return withTotals({ ...s, own: { ...s.own, [ctx.today]: { count: cur.count + 1, xp: cur.xp + points } } });
};

const withAttempt = (s: UserState, q: Question, ok: boolean, ctx: Ctx): UserState => {
  const a: Attempt = { id: ctx.newId(), day: ctx.today, part: q.part, topic: q.topic, ok, qid: q.id };
  return { ...s, attempts: [...s.attempts, a].slice(-MAX_ATTEMPTS) };
};

const stamp = (s: UserState, name: string, ctx: Ctx): UserState => ({ ...s, stamps: { ...s.stamps, [name]: ctx.nowIso } });

const markDone = (s: UserState, key: Parameters<typeof taskDoneKey>[1], ctx: Ctx): UserState => {
  const k = taskDoneKey(ctx.today, key);
  return s.done[k] ? s : stamp({ ...s, done: { ...s.done, [k]: true } }, `task:${k}`, ctx);
};

export const reducer = (s: UserState, a: Action, ctx: Ctx): UserState => {
  switch (a.type) {
    case 'profile/set':
      return stamp({ ...s, profile: a.profile }, 'profile', ctx);
    case 'settings/set':
      return stamp({ ...s, theme: a.theme ?? s.theme, ttsRate: a.ttsRate ?? s.ttsRate }, 'settings', ctx);
    case 'task/toggle': {
      const k = taskDoneKey(ctx.today, a.key);
      if (s.done[k]) {
        const rest = { ...s.done };
        delete rest[k]; // un-ticking does not take XP back (like v1)
        return stamp({ ...s, done: rest }, `task:${k}`, ctx);
      }
      return bump(stamp({ ...s, done: { ...s.done, [k]: true } }, `task:${k}`, ctx), XP.task, ctx);
    }
    case 'task/mark':
      return markDone(s, a.key, ctx);
    case 'quiz/answer': {
      const next = withAttempt(s, a.question, a.ok, ctx);
      if (a.ok) return next; // a right answer in normal practice does not touch `wrong`
      return { ...next, wrong: { ...next.wrong, [a.question.id]: recordWrong(next.wrong[a.question.id], ctx.today, ctx.nowIso) } };
    }
    case 'quiz/finish':
      return a.correct > 0 ? bump(s, a.correct * XP.correct, ctx) : s;
    case 'review/answer': {
      const next = withAttempt(s, a.question, a.ok, ctx);
      const prev = next.wrong[a.question.id];
      if (!prev) return next;
      return { ...next, wrong: { ...next.wrong, [a.question.id]: reviewAnswer(prev, a.ok, ctx.today, ctx.nowIso) } };
    }
    case 'mock/finish':
      return { ...s, mocks: [...s.mocks, { ...a.result, id: ctx.newId(), day: ctx.today }] };
    case 'vocab/rate': {
      const next = { ...s, srs: { ...s.srs, [a.word]: rateCard(s.srs[a.word], a.rating, ctx.today, ctx.nowIso) } };
      return a.rating > 0 ? bump(next, XP.card, ctx) : next;
    }
    case 'dict/score': {
      const prev = s.dict[a.itemId];
      const base = prev ? s : bump(s, dictationXp(a.acc), ctx);
      return { ...base, dict: { ...base.dict, [a.itemId]: { acc: Math.max(prev?.acc ?? 0, a.acc), day: ctx.today } } };
    }
    case 'speak/rate':
      return markDone(
        bump({ ...s, speak: { ...s.speak, [a.promptId]: { rating: a.rating, day: ctx.today, updatedAt: ctx.nowIso } } }, XP.selfRated, ctx),
        'speak',
        ctx,
      );
    case 'words/add': {
      const exists = s.words.some((w) => w.word.toLowerCase() === a.word.word.toLowerCase());
      if (exists) return s;
      return { ...s, words: [...s.words, { ...a.word, source: 'dictation', deleted: false, updatedAt: ctx.nowIso }] };
    }
    case 'state/replace':
      return a.state;
    case 'reset':
      return initialState();
  }
};
