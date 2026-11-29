import type { Attempt, CardState, MockResult, Part, SpeakNote, UserState, UserWord, WrongItem, Ymd } from '@lt90/core';
import { withTotals } from '../store/reducer';
import type { PulledRows, Row } from './types';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v) || 0);
/** Server wins when times are equal (plan 6.4). */
const remoteNewer = (remote: string, local: string | undefined) => local === undefined || remote >= local;

const mergeProfile = (s: UserState, rows: Row[] = []): UserState => {
  const r = rows[rows.length - 1];
  if (!r || !str(r.start_date)) return s;
  if (!remoteNewer(str(r.updated_at), s.stamps.profile)) return s;
  return {
    ...s,
    xpBase: Math.max(s.xpBase, num(r.xp_base)),
    profile: { name: str(r.display_name), level: str(r.level), target: num(r.target), dailyMinutes: num(r.daily_minutes), start: str(r.start_date) as Ymd },
    stamps: { ...s.stamps, profile: str(r.updated_at) },
  };
};

const mergeSettings = (s: UserState, rows: Row[] = []): UserState => {
  const r = rows[rows.length - 1];
  if (!r || !remoteNewer(str(r.updated_at), s.stamps.settings)) return s;
  const theme = str(r.theme);
  return {
    ...s,
    theme: theme === 'light' || theme === 'dark' ? theme : 'auto',
    ttsRate: num(r.tts_rate) || 1,
    stamps: { ...s.stamps, settings: str(r.updated_at) },
  };
};

const mergeTasks = (s: UserState, rows: Row[] = []): UserState => {
  const done = { ...s.done };
  const stamps = { ...s.stamps };
  for (const r of rows) {
    const k = `${str(r.day)}:${str(r.task_key)}`;
    if (!remoteNewer(str(r.updated_at), stamps[`task:${k}`])) continue;
    if (r.done) done[k] = true;
    else delete done[k];
    stamps[`task:${k}`] = str(r.updated_at);
  }
  return { ...s, done, stamps };
};

/** Other devices only: our own rows are authoritative locally (G-counter). A pulled row replaces that device's value for the day. */
const mergeActivity = (s: UserState, rows: Row[] = [], deviceId: string): UserState => {
  const others = { ...s.others };
  for (const r of rows) {
    if (str(r.device_id) === deviceId) continue;
    others[`${str(r.day)}|${str(r.device_id)}`] = { count: num(r.count), xp: num(r.xp) };
  }
  return withTotals({ ...s, others });
};

const mergeWrong = (s: UserState, rows: Row[] = []): UserState => {
  const wrong = { ...s.wrong };
  for (const r of rows) {
    const qid = str(r.qid);
    const incoming: WrongItem = {
      step: num(r.step), due: str(r.due) as Ymd, n: num(r.wrong_count), updatedAt: str(r.updated_at),
      ...(r.resolved_on ? { resolvedAt: str(r.resolved_on) as Ymd } : {}),
    };
    const cur = wrong[qid];
    if (!cur) wrong[qid] = incoming;
    else if (remoteNewer(incoming.updatedAt, cur.updatedAt)) wrong[qid] = { ...incoming, n: Math.max(incoming.n, cur.n) };
    else wrong[qid] = { ...cur, n: Math.max(incoming.n, cur.n) };
  }
  return { ...s, wrong };
};

const mergeSrs = (s: UserState, rows: Row[] = []): UserState => {
  const srs = { ...s.srs };
  for (const r of rows) {
    const word = str(r.word);
    const incoming: CardState = { ivl: num(r.ivl), ease: num(r.ease), due: str(r.due) as Ymd, born: str(r.born) as Ymd, updatedAt: str(r.updated_at) };
    const cur = srs[word];
    const winner = !cur || remoteNewer(incoming.updatedAt, cur.updatedAt) ? incoming : cur;
    srs[word] = { ...winner, born: (cur && cur.born < incoming.born ? cur.born : incoming.born) as Ymd };
  }
  return { ...s, srs };
};

const mergeWords = (s: UserState, rows: Row[] = []): UserState => {
  const words = [...s.words];
  for (const r of rows) {
    const incoming: UserWord = {
      word: str(r.word), pos: str(r.pos), meaningVi: str(r.meaning_vi), example: str(r.example),
      source: (['dictation', 'manual', 'import-v1'] as const).find((x) => x === r.source) ?? 'dictation',
      deleted: !!r.deleted, updatedAt: str(r.updated_at),
    };
    const i = words.findIndex((w) => w.word.toLowerCase() === incoming.word.toLowerCase());
    if (i < 0) words.push(incoming);
    else if (remoteNewer(incoming.updatedAt, words[i]?.updatedAt)) words[i] = incoming;
  }
  return { ...s, words };
};

const mergeDictation = (s: UserState, rows: Row[] = []): UserState => {
  const dict = { ...s.dict };
  for (const r of rows) {
    const id = str(r.item_id);
    const acc = num(r.best_acc);
    const cur = dict[id];
    if (!cur || acc > cur.acc) dict[id] = { acc, day: str(r.updated_at).slice(0, 10) as Ymd };
  }
  return { ...s, dict };
};

const mergeSpeak = (s: UserState, rows: Row[] = []): UserState => {
  const speak = { ...s.speak };
  for (const r of rows) {
    const id = str(r.prompt_id);
    const rating = num(r.rating);
    const incoming: SpeakNote = { rating: (rating === 1 || rating === 3 ? rating : 2) as 1 | 2 | 3, day: str(r.day) as Ymd, updatedAt: str(r.updated_at) };
    if (remoteNewer(incoming.updatedAt, speak[id]?.updatedAt)) speak[id] = incoming;
  }
  return { ...s, speak };
};

const PARTS: Part[] = ['p2', 'p3', 'p5', 'p7'];
const mergeAttempts = (s: UserState, rows: Row[] = []): UserState => {
  if (rows.length === 0) return s;
  const have = new Set(s.attempts.map((a) => a.id));
  const added: Attempt[] = rows
    .filter((r) => !have.has(str(r.id)))
    .map((r) => ({
      id: str(r.id), day: str(r.day) as Ymd, part: PARTS.find((p) => p === r.part) ?? 'p5', topic: str(r.topic), ok: !!r.ok,
      ...(r.qid ? { qid: str(r.qid) } : {}),
    }));
  const all = [...s.attempts, ...added].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  return { ...s, attempts: all.slice(-800) };
};

const mergeMocks = (s: UserState, rows: Row[] = []): UserState => {
  const have = new Set(s.mocks.map((m) => m.id));
  const added: MockResult[] = rows
    .filter((r) => !have.has(str(r.id)))
    .map((r) => ({
      id: str(r.id), day: str(r.day) as Ymd, mode: r.mode === 'full' ? 'full' : 'quick', n: num(r.n), ok: num(r.ok),
      lo: num(r.est_lo), hi: num(r.est_hi), byPart: (r.by_part ?? {}) as MockResult['byPart'], durationSec: num(r.duration_sec),
    }));
  return added.length ? { ...s, mocks: [...s.mocks, ...added].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)) } : s;
};

/** Applies rows pulled from the server using the per-table rules of plan 6.4. Pure. */
export const mergeRows = (s: UserState, rows: PulledRows, deviceId: string): UserState => {
  let next = s;
  next = mergeProfile(next, rows.profiles);
  next = mergeSettings(next, rows.settings);
  next = mergeTasks(next, rows.daily_tasks);
  next = mergeActivity(next, rows.activity, deviceId);
  next = mergeWrong(next, rows.wrong_items);
  next = mergeSrs(next, rows.vocab_srs);
  next = mergeWords(next, rows.user_words);
  next = mergeDictation(next, rows.dictation);
  next = mergeSpeak(next, rows.speaking_notes);
  next = mergeAttempts(next, rows.attempts);
  next = mergeMocks(next, rows.mock_results);
  return next;
};
