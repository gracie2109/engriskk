import type { Ymd } from '../src/types/date';

export const ymd = (s: string) => s as Ymd;
export const NOW = '2026-01-01T00:00:00.000Z';

/** Deterministic rng (mulberry32). */
export const seeded = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
