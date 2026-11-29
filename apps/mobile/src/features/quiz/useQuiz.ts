import {
  estimate, gradeQuiz, shuffleOptions,
  type Question,
} from '@lt90/core';
import { useEffect, useMemo, useState } from 'react';
import { speakLines, stopSpeaking } from '../../platform/speech';
import { useAppState, useDispatch } from '../../state/AppProvider';
import { bank } from '../bank';
import type { QuizConfig } from './session';


export type QuizResult = { ok: number; n: number; est: [number, number] | null; wrong: { q: Question; picked: number | null; answerIndex: number; order: number[] }[] };

export const useQuiz = (config: QuizConfig) => {
  const dispatch = useDispatch();
  const ttsRate = useAppState((s) => s.ttsRate);
  const [startedAt] = useState(() => Date.now());
  const questions = useMemo(() => config.ids.map((id) => bank[id]).filter((q): q is Question => !!q), [config.ids]);
  const shuffled = useMemo(() => questions.map((q) => shuffleOptions(q, Math.random)), [questions]);
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>(() => questions.map(() => null));
  const [result, setResult] = useState<QuizResult | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const q = questions[index];
  const sh = shuffled[index];
  const picked = picks[index] ?? null;
  const instant = config.mode !== 'deferred';
  const revealed = result !== null || (instant && picked !== null);

  const finish = (finalPicks: (number | null)[]) => {
    const inputs = questions.map((qq, i) => ({ q: qq, picked: finalPicks[i] ?? null, answerIndex: shuffled[i]?.answerIndex ?? 0 }));
    const g = gradeQuiz(inputs);
    if (!instant) {
      inputs.forEach((x) => dispatch({ type: 'quiz/answer', question: x.q, ok: x.picked === x.answerIndex }));
    }
    dispatch({ type: 'quiz/finish', correct: g.ok });
    const est = config.mockMode ? estimate(g.n ? g.ok / g.n : 0) : null;
    if (config.mockMode && est) {
      dispatch({ type: 'mock/finish', result: { mode: config.mockMode, n: g.n, ok: g.ok, lo: est[0], hi: est[1], byPart: g.byPart, durationSec: Math.round((Date.now() - startedAt) / 1000) } });
    }
    if (config.markTask) dispatch({ type: 'task/mark', key: config.markTask });
    setResult({
      ok: g.ok, n: g.n, est,
      wrong: inputs.map((x, i) => ({ ...x, order: shuffled[i]?.order ?? [] })).filter((x) => x.picked !== x.answerIndex),
    });
  };

  const pick = (k: number) => {
    if (!q || result || (instant && picked !== null)) return;
    const next = picks.slice();
    next[index] = k;
    setPicks(next);
    if (instant) {
      const ok = k === shuffled[index]?.answerIndex;
      dispatch(config.mode === 'review' ? { type: 'review/answer', question: q, ok } : { type: 'quiz/answer', question: q, ok });
    }
  };

  const go = (delta: number) => {
    stopSpeaking();
    const n = index + delta;
    if (n >= 0 && n < questions.length) setIndex(n);
  };

  const last = index === questions.length - 1;
  const canFinish = instant ? last && picked !== null : picks.every((p) => p !== null) || last;

  const play = (slow: boolean) => {
    const audio = q?.context?.audio;
    if (audio) speakLines(audio, slow ? 0.75 * ttsRate : ttsRate);
  };

  return {
    total: questions.length, index, q, order: sh?.order ?? [], answerIndex: sh?.answerIndex ?? 0,
    picked, revealed, result, instant, last, canFinish, pick, go, play,
    finish: () => finish(picks), answered: picks.filter((p) => p !== null).length,
  };
};
