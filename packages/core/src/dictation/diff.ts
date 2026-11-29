export type DiffToken = ['ok' | 'miss' | 'no', string];

export const normalizeWords = (s: string): string[] =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

/** 'ok' = matched, 'miss' = in reference only, 'no' = extra word typed. */
export const lcsDiff = (ref: string[], got: string[]): DiffToken[] => {
  const n = ref.length;
  const m = got.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const at = (i: number, j: number) => dp[i]?.[j] ?? 0;
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      (dp[i] as number[])[j] = ref[i] === got[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const out: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (ref[i] === got[j]) {
      out.push(['ok', ref[i] as string]);
      i++;
      j++;
    } else if (at(i + 1, j) >= at(i, j + 1)) {
      out.push(['miss', ref[i++] as string]);
    } else {
      out.push(['no', got[j++] as string]);
    }
  }
  while (i < n) out.push(['miss', ref[i++] as string]);
  while (j < m) out.push(['no', got[j++] as string]);
  return out;
};

export const dictationScore = (
  ref: string,
  got: string,
): { tokens: DiffToken[]; acc: number; missed: string[] } => {
  const r = normalizeWords(ref);
  const tokens = lcsDiff(r, normalizeWords(got));
  const ok = tokens.filter((t) => t[0] === 'ok').length;
  const acc = r.length === 0 ? 0 : Math.round((ok / r.length) * 100);
  const missed = [...new Set(tokens.filter((t) => t[0] === 'miss' && t[1].length > 2).map((t) => t[1]))];
  return { tokens, acc, missed };
};
