import type { Ymd } from '../types/date';

const RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const make = (y: number, m: number, d: number) => `${pad(y, 4)}-${pad(m)}-${pad(d)}` as Ymd;

/** Local calendar date of `d` (device time zone). */
export const toYmd = (d: Date): Ymd => make(d.getFullYear(), d.getMonth() + 1, d.getDate());

export const isYmd = (s: string): s is Ymd => {
  const m = RE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
};

export const parseYmd = (s: Ymd): { y: number; m: number; d: number } => {
  const m = RE.exec(s);
  if (!m) throw new Error(`Invalid Ymd: ${s}`);
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
};

const utcDays = (s: Ymd) => {
  const { y, m, d } = parseYmd(s);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

export const addDays = (s: Ymd, n: number): Ymd => {
  const { y, m, d } = parseYmd(s);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return make(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
};

/** a - b in whole days. */
export const diffDays = (a: Ymd, b: Ymd): number => utcDays(a) - utcDays(b);

export const formatDdMm = (s: Ymd): string => {
  const { m, d } = parseYmd(s);
  return `${pad(d)}/${pad(m)}`;
};
