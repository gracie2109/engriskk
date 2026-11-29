import { isYmd, type Attempt, type CardState, type MockResult, type Part, type UserState, type UserWord, type WrongItem, type Ymd } from '@lt90/core';
import { withTotals } from '../store/reducer';

/** Shape of the static web v1 backup (localStorage key `lt90v1`). Everything is optional: files may be old or hand-edited. */
type V1 = {
  v: 1; profile?: { name?: unknown; level?: unknown; target?: unknown; daily?: unknown; start?: unknown } | null;
  done?: Record<string, unknown>; xp?: unknown; act?: Record<string, unknown>; wrong?: Record<string, unknown>;
  attempts?: unknown[]; mocks?: unknown[]; srs?: Record<string, unknown>; words?: unknown[];
  dict?: Record<string, unknown>; speak?: Record<string, unknown>; theme?: unknown;
};
export type ImportCounts = { tasks: number; wrong: number; attempts: number; mocks: number; cards: number; words: number; dictation: number; speaking: number; activityDays: number };
export type ImportPlan = { counts: ImportCounts; skipped: number; profileSet: boolean; next: UserState };
export type ParseResult = { ok: true; data: V1 } | { ok: false; message: string };

const EPOCH = new Date(0).toISOString();
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const int = (x: unknown, lo: number, hi: number): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? Math.round(x) : null);
const ymd = (x: unknown): Ymd | null => (typeof x === 'string' && isYmd(x) ? x : null);

/** Deterministic UUID from text, so importing the same file twice produces the same ids. */
export const stableUuid = (text: string): string => {
  const h = [0x811c9dc5, 0x01000193, 0xdeadbeef, 0x9e3779b9];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    for (let k = 0; k < 4; k++) h[k] = Math.imul((h[k] as number) ^ (c + k * 31), 0x01000193) >>> 0;
  }
  const hex = h.map((n) => n.toString(16).padStart(8, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};

export const parseV1 = (text: string): ParseResult => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, message: 'Tệp không phải JSON hợp lệ.' };
  }
  if (!isObj(raw) || raw.v !== 1) return { ok: false, message: 'Đây không phải bản sao lưu của web cũ (thiếu "v": 1).' };
  return { ok: true, data: raw as V1 };
};

const PARTS: Part[] = ['p2', 'p3', 'p5', 'p7'];
const QID = /^p[2357]-\d+(-\d+)?$/;
const LEVELS = ['0-250', '250-300', '300-400', '400+'];

/** Builds the merged state without touching the current one. Existing local data always wins over imported data. */
export const planImport = (cur: UserState, v1: V1): ImportPlan => {
  let skipped = 0;
  const bad = () => void skipped++;
  const next: UserState = { ...cur, done: { ...cur.done }, stamps: { ...cur.stamps }, wrong: { ...cur.wrong }, srs: { ...cur.srs }, dict: { ...cur.dict }, speak: { ...cur.speak }, own: { ...cur.own } };
  const counts: ImportCounts = { tasks: 0, wrong: 0, attempts: 0, mocks: 0, cards: 0, words: 0, dictation: 0, speaking: 0, activityDays: 0 };

  let profileSet = false;
  const p = v1.profile;
  if (!cur.profile && isObj(p)) {
    const start = ymd(p.start);
    const daily = int(Number(p.daily), 15, 480);
    if (start && daily) {
      const level = typeof p.level === 'string' && LEVELS.includes(p.level) ? p.level : '250-300';
      next.profile = { name: typeof p.name === 'string' ? p.name.slice(0, 40) : '', level, target: int(p.target, 10, 990) ?? 500, dailyMinutes: daily, start };
      next.stamps.profile = EPOCH;
      profileSet = true;
    } else bad();
  }
  if (!cur.profile && (v1.theme === 'light' || v1.theme === 'dark')) next.theme = v1.theme;

  for (const k of Object.keys(v1.done ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}:(vocab|listen|gram|read|speak|log)$/.test(k) || !isYmd(k.slice(0, 10))) { bad(); continue; }
    if (!next.done[k] && !(`task:${k}` in next.stamps)) { next.done[k] = true; next.stamps[`task:${k}`] = EPOCH; counts.tasks++; }
  }
  const xp = int(v1.xp, 0, 10_000_000);
  if (xp !== null) next.xpBase = Math.max(cur.xpBase, xp);
  for (const [day, n] of Object.entries(v1.act ?? {})) {
    const c = int(n, 0, 10_000);
    if (!isYmd(day) || c === null) { bad(); continue; }
    const have = next.own[day] ?? { count: 0, xp: 0 };
    if (c > have.count) { next.own[day] = { ...have, count: c }; counts.activityDays++; }
  }
  for (const [qid, w] of Object.entries(v1.wrong ?? {})) {
    const o = isObj(w) ? w : {};
    const due = ymd(o.due); const step = int(o.step, 0, 4); const n = int(o.n, 1, 10_000);
    if (!QID.test(qid) || !due || step === null || n === null) { bad(); continue; }
    if (!next.wrong[qid]) { next.wrong[qid] = { step, due, n, updatedAt: EPOCH } satisfies WrongItem; counts.wrong++; }
  }
  for (const [word, c] of Object.entries(v1.srs ?? {})) {
    const o = isObj(c) ? c : {};
    const due = ymd(o.due); const born = ymd(o.born); const ivl = int(o.ivl, 0, 3650);
    const ease = typeof o.ease === 'number' && o.ease >= 1.3 && o.ease <= 5 ? o.ease : null;
    if (!word || word.length > 64 || !due || !born || ivl === null || ease === null) { bad(); continue; }
    if (!next.srs[word]) { next.srs[word] = { ivl, ease, due, born, updatedAt: EPOCH } satisfies CardState; counts.cards++; }
  }
  const known = new Set(cur.words.map((w) => w.word.toLowerCase()));
  const words: UserWord[] = [...cur.words];
  for (const w of v1.words ?? []) {
    const o = isObj(w) ? w : {};
    if (typeof o.w !== 'string' || !o.w || o.w.length > 64 || known.has(o.w.toLowerCase())) { if (typeof o.w !== 'string') bad(); continue; }
    known.add(o.w.toLowerCase());
    words.push({ word: o.w, pos: String(o.p ?? '').slice(0, 32), meaningVi: String(o.vn ?? '').slice(0, 300), example: String(o.ex ?? '').slice(0, 300), source: 'import-v1', deleted: false, updatedAt: EPOCH });
    counts.words++;
  }
  next.words = words;
  for (const [i, acc] of Object.entries(v1.dict ?? {})) {
    const a = int(acc, 0, 100);
    if (!/^\d+$/.test(i) || a === null) { bad(); continue; }
    const cur2 = next.dict[`dict-${i}`];
    if (!cur2 || a > cur2.acc) { next.dict[`dict-${i}`] = { acc: a, day: cur2?.day ?? ('2026-01-01' as Ymd) }; counts.dictation++; }
  }
  for (const [i, s] of Object.entries(v1.speak ?? {})) {
    const o = isObj(s) ? s : {};
    const rating = int(o.v, 1, 3); const day = ymd(o.t);
    if (!/^\d+$/.test(i) || rating === null || !day) { bad(); continue; }
    if (!next.speak[`speak-${i}`]) { next.speak[`speak-${i}`] = { rating: rating as 1 | 2 | 3, day, updatedAt: EPOCH }; counts.speaking++; }
  }
  const haveAttempt = new Set(cur.attempts.map((a) => a.id));
  const attempts: Attempt[] = [...cur.attempts];
  (v1.attempts ?? []).forEach((a, i) => {
    const o = isObj(a) ? a : {};
    const day = ymd(o.t); const part = PARTS.find((x) => x === o.p);
    if (!day || !part || typeof o.c !== 'string') { bad(); return; }
    const id = stableUuid(`attempt:${i}:${day}:${part}:${o.c}:${o.ok ? 1 : 0}`);
    if (!haveAttempt.has(id)) { attempts.push({ id, day, part, topic: o.c.slice(0, 32), ok: !!o.ok }); haveAttempt.add(id); counts.attempts++; }
  });
  next.attempts = attempts.slice(-800);
  const haveMock = new Set(cur.mocks.map((m) => m.id));
  const mocks: MockResult[] = [...cur.mocks];
  (v1.mocks ?? []).forEach((m, i) => {
    const o = isObj(m) ? m : {};
    const day = ymd(o.t); const n = int(o.n, 1, 200); const ok = int(o.ok, 0, 200); const lo = int(o.lo, 10, 990); const hi = int(o.hi, 10, 990);
    if (!day || n === null || ok === null || ok > n || lo === null || hi === null || hi < lo) { bad(); return; }
    const id = stableUuid(`mock:${i}:${day}:${n}:${ok}`);
    if (haveMock.has(id)) return;
    haveMock.add(id);
    const by: MockResult['byPart'] = {};
    for (const part of PARTS) {
      const pair = isObj(o.by) ? (o.by[part] as unknown) : undefined;
      if (Array.isArray(pair) && int(pair[0], 0, 200) !== null && int(pair[1], 0, 200) !== null) by[part] = [pair[0] as number, pair[1] as number];
    }
    mocks.push({ id, day, mode: n >= 60 ? 'full' : 'quick', n, ok, lo, hi, byPart: by, durationSec: int(o.sec, 0, 36_000) ?? 0 });
    counts.mocks++;
  });
  next.mocks = mocks;
  return { counts, skipped, profileSet, next: withTotals(next) };
};

export const hasChanges = (p: ImportPlan): boolean => p.profileSet || Object.values(p.counts).some((n) => n > 0);
