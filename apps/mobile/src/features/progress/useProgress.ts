import { accuracyByPart, addDays, estimate, streak, topWrongTopics, type Part, type Ymd } from '@lt90/core';
import { useAppState, useTodayYmd } from '../../state/AppProvider';

export const WEEKS = 13;
const PARTS: [Part, string][] = [['p2', 'Part 2'], ['p3', 'Part 3'], ['p5', 'Part 5'], ['p7', 'Part 7']];

export type HeatCell = { day: Ymd; count: number };

/** 13 columns (weeks) x 7 rows, newest day last; the last column ends on today. */
export const useProgress = () => {
  const today = useTodayYmd();
  const act = useAppState((s) => s.act);
  const xp = useAppState((s) => s.xp);
  const attempts = useAppState((s) => s.attempts);
  const mocks = useAppState((s) => s.mocks);

  const total = WEEKS * 7;
  const cells: HeatCell[] = [];
  for (let i = total - 1; i >= 0; i--) {
    const day = addDays(today, -i);
    cells.push({ day, count: act[day] ?? 0 });
  }
  const columns: HeatCell[][] = [];
  for (let w = 0; w < WEEKS; w++) columns.push(cells.slice(w * 7, w * 7 + 7));

  const byPart = accuracyByPart(attempts);
  const parts = PARTS.map(([p, label]) => {
    const [ok, n] = byPart[p] ?? [0, 0];
    return { label, ok, n, pct: n ? Math.round((ok / n) * 100) : null };
  });
  const answered = attempts.length;
  const okAll = attempts.filter((a) => a.ok).length;
  const band = answered >= 10 ? estimate(okAll / answered) : null;

  return {
    columns, streak: streak(act, today), xp, parts, band, answered,
    wrongTopics: topWrongTopics(attempts, 5),
    mocks: mocks.slice(-8).map((m) => ({ id: m.id, mid: Math.round((m.lo + m.hi) / 2), day: m.day })),
  };
};
