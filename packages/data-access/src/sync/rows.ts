import type { UserState } from '@lt90/core';
import type { OutboxOp, Row, Table } from './types';

type Entry = { table: Table; kind: 'upsert' | 'insert'; key: string; row: Row };

const taskParts = (k: string): { day: string; task: string } | null => {
  const m = /^(\d{4}-\d{2}-\d{2}):(\w+)$/.exec(k);
  return m ? { day: m[1] as string, task: m[2] as string } : null;
};

/** Every row this device owns, as DB rows (no user_id). Keys are stable per row. */
export const snapshot = (s: UserState, deviceId: string): Entry[] => {
  const out: Entry[] = [];
  const up = (table: Table, key: string, row: Row) => out.push({ table, kind: 'upsert', key, row });

  if (s.profile) {
    up('profiles', 'me', {
      display_name: s.profile.name, level: s.profile.level, target: s.profile.target,
      daily_minutes: s.profile.dailyMinutes, start_date: s.profile.start, xp_base: s.xpBase,
      updated_at: s.stamps.profile ?? new Date(0).toISOString(),
    });
  }
  up('settings', 'me', { theme: s.theme, tts_rate: s.ttsRate, updated_at: s.stamps.settings ?? new Date(0).toISOString() });

  const taskKeys = new Set([...Object.keys(s.done), ...Object.keys(s.stamps).filter((k) => k.startsWith('task:')).map((k) => k.slice(5))]);
  for (const k of taskKeys) {
    const p = taskParts(k);
    if (!p) continue;
    up('daily_tasks', k, { day: p.day, task_key: p.task, done: !!s.done[k], updated_at: s.stamps[`task:${k}`] ?? new Date(0).toISOString() });
  }
  for (const [day, a] of Object.entries(s.own)) {
    up('activity', day, { day, device_id: deviceId, count: a.count, xp: a.xp, updated_at: new Date(0).toISOString() });
  }
  for (const [qid, w] of Object.entries(s.wrong)) {
    up('wrong_items', qid, { qid, step: Math.min(w.step, 5), due: w.due, wrong_count: w.n, resolved_on: w.resolvedAt ?? null, updated_at: w.updatedAt });
  }
  for (const [word, c] of Object.entries(s.srs)) {
    up('vocab_srs', word, { word, ivl: c.ivl, ease: Math.round(c.ease * 100) / 100, due: c.due, born: c.born, updated_at: c.updatedAt });
  }
  for (const w of s.words) {
    up('user_words', w.word, { word: w.word, pos: w.pos, meaning_vi: w.meaningVi, example: w.example, source: w.source, deleted: w.deleted, updated_at: w.updatedAt });
  }
  for (const [item, d] of Object.entries(s.dict)) {
    up('dictation', item, { item_id: item, best_acc: d.acc, updated_at: `${d.day}T00:00:00.000Z` });
  }
  for (const [prompt, n] of Object.entries(s.speak)) {
    up('speaking_notes', prompt, { prompt_id: prompt, rating: n.rating, day: n.day, duration_sec: null, updated_at: n.updatedAt });
  }
  for (const a of s.attempts) {
    out.push({ table: 'attempts', kind: 'insert', key: a.id, row: { id: a.id, day: a.day, part: a.part, topic: a.topic, qid: a.qid ?? null, ok: a.ok, created_at: `${a.day}T00:00:00.000Z` } });
  }
  for (const m of s.mocks) {
    out.push({ table: 'mock_results', kind: 'insert', key: m.id, row: { id: m.id, day: m.day, mode: m.mode, n: m.n, ok: m.ok, est_lo: m.lo, est_hi: m.hi, by_part: m.byPart, duration_sec: m.durationSec, created_at: `${m.day}T00:00:00.000Z` } });
  }
  return out;
};

const keyOf = (e: Entry) => `${e.table}|${e.key}`;

/** Rows that are new or different in `next` compared with `prev`. */
export const deriveOps = (prev: UserState, next: UserState, deviceId: string): OutboxOp[] => {
  const before = new Map(snapshot(prev, deviceId).map((e) => [keyOf(e), JSON.stringify(e.row)]));
  return snapshot(next, deviceId)
    .filter((e) => before.get(keyOf(e)) !== JSON.stringify(e.row))
    .map(({ table, kind, key, row }) => ({ table, kind, key, row }));
};

/** All rows as ops (first upload after signing in). */
export const allOps = (s: UserState, deviceId: string): OutboxOp[] =>
  snapshot(s, deviceId).map(({ table, kind, key, row }) => ({ table, kind, key, row }));
