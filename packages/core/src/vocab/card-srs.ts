import { addDays } from '../date/ymd';
import type { Ymd } from '../types/date';
import type { CardState, Rating } from '../types/state';
import { shuffle } from '../quiz/shuffle';

export const NEW_CARDS_PER_DAY = 15;
export const DEFAULT_EASE = 2.3;
export const MIN_EASE = 1.3;
/** Safety cap (v1 had none): keeps due dates sane after many 'easy' ratings. */
export const MAX_IVL = 365;

export const rateCard = (
  prev: CardState | undefined,
  r: Rating,
  today: Ymd,
  nowIso: string,
): CardState => {
  const base = prev ?? { ivl: 0, ease: DEFAULT_EASE, due: today, born: today, updatedAt: nowIso };
  let { ivl, ease } = base;
  const cur = ivl || 1;
  if (r === 0) {
    ivl = 1;
    ease = Math.max(MIN_EASE, ease - 0.2);
  } else if (r === 1) {
    ivl = Math.max(1, Math.round(cur * 1.2));
  } else if (r === 2) {
    ivl = Math.max(2, Math.round(cur * ease));
  } else {
    ivl = Math.max(4, Math.round(cur * ease * 1.4) + 1);
    ease += 0.1;
  }
  ivl = Math.min(MAX_IVL, ivl);
  return { ivl, ease, born: base.born, due: r === 0 ? today : addDays(today, ivl), updatedAt: nowIso };
};

/** `due` is shuffled; `fresh` keeps deck order, capped by today's new-card budget. */
export const vocabQueue = <T extends { word: string }>(
  deck: T[],
  srs: Record<string, CardState>,
  today: Ymd,
  rng: () => number,
): { due: T[]; fresh: T[] } => {
  const due = deck.filter((c) => {
    const s = srs[c.word];
    return s !== undefined && s.due <= today;
  });
  const newToday = Object.values(srs).filter((s) => s.born === today).length;
  const fresh = deck.filter((c) => !srs[c.word]).slice(0, Math.max(0, NEW_CARDS_PER_DAY - newToday));
  return { due: shuffle(due, rng), fresh };
};

export const knownCount = (srs: Record<string, CardState>): number =>
  Object.values(srs).filter((s) => s.ivl >= 7).length;
