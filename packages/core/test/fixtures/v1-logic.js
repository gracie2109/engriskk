// Verbatim logic from app/index.html (static web v1), parameterised by S/today
// so it can run in Node. Test-only: do not import from production code.
export const addD = (s, n) => {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
};
export function record(S, today, q, ok) {
  S.attempts.push({ t: today, p: q.part, c: q.topic, ok: ok ? 1 : 0 });
  if (S.attempts.length > 800) S.attempts.splice(0, S.attempts.length - 800);
  if (!ok) { S.wrong[q.id] = { step: 0, due: addD(today, 1), n: (S.wrong[q.id]?.n || 0) + 1 }; }
}
export function reviewResult(S, today, q, ok) {
  const IV = [1, 3, 7, 14, 30]; const w = S.wrong[q.id];
  S.attempts.push({ t: today, p: q.part, c: q.topic, ok: ok ? 1 : 0 });
  if (!w) return;
  if (ok) { w.step++; if (w.step >= IV.length) delete S.wrong[q.id]; else w.due = addD(today, IV[w.step]); }
  else { w.step = 0; w.due = addD(today, 1); }
}
export function rateCard(s0, r, t) {
  let s = s0 ? { ...s0 } : { ivl: 0, ease: 2.3, due: t, born: t };
  if (r === 0) { s.ivl = 1; s.ease = Math.max(1.3, s.ease - .2); }
  else if (r === 1) { s.ivl = Math.max(1, Math.round((s.ivl || 1) * 1.2)); }
  else if (r === 2) { s.ivl = Math.max(2, Math.round((s.ivl || 1) * s.ease)); }
  else { s.ivl = Math.max(4, Math.round((s.ivl || 1) * s.ease * 1.4) + 1); s.ease += .1; }
  s.due = r === 0 ? t : addD(t, s.ivl);
  return s;
}
export function estimate(acc) { const mid = Math.round((100 + acc * 750) / 5) * 5; return [Math.max(10, mid - 40), Math.min(990, mid + 40)]; }
export const norm = (s) => s.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
export function lcsDiff(ref, got) {
  const n = ref.length, m = got.length, dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = ref[i] === got[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (ref[i] === got[j]) { out.push(['ok', ref[i]]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push(['miss', ref[i]]); i++; } else { out.push(['no', got[j]]); j++; } }
  while (i < n) out.push(['miss', ref[i++]]); while (j < m) out.push(['no', got[j++]]);
  return out;
}
