import type { Question } from '../types/question';

/** Fisher-Yates on a copy. `rng` returns a number in [0, 1). */
export const shuffle = <T>(a: readonly T[], rng: () => number): T[] => {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
};

/** `order[k]` is the original index shown at position k. */
export const shuffleOptions = (
  q: Question,
  rng: () => number,
): { order: number[]; answerIndex: number } => {
  const order = shuffle(
    q.options.map((_, i) => i),
    rng,
  );
  return { order, answerIndex: order.indexOf(q.answer) };
};
