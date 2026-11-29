import type { Part } from '../types/question';
import type { Attempt } from '../types/state';

/** Rough TOEIC score band from accuracy 0..1. Estimate only. */
export const estimate = (acc: number): [lo: number, hi: number] => {
  const mid = Math.round((100 + acc * 750) / 5) * 5;
  return [Math.max(10, mid - 40), Math.min(990, mid + 40)];
};

export const accuracyByPart = (attempts: Attempt[]): Partial<Record<Part, [ok: number, n: number]>> => {
  const out: Partial<Record<Part, [number, number]>> = {};
  for (const a of attempts) {
    const cell = out[a.part] ?? [0, 0];
    out[a.part] = [cell[0] + (a.ok ? 1 : 0), cell[1] + 1];
  }
  return out;
};

export const topWrongTopics = (attempts: Attempt[], limit = 5): [topic: string, n: number][] => {
  const counts = new Map<string, number>();
  for (const a of attempts) if (!a.ok) counts.set(a.topic, (counts.get(a.topic) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, limit);
};
