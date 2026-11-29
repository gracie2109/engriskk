import { content } from '@lt90/content';
import { dictationScore, type DiffToken } from '@lt90/core';
import { useCallback, useEffect, useState } from 'react';
import { speakLines, stopSpeaking } from '../../platform/speech';
import { useAppState, useDispatch } from '../../state/AppProvider';

export type DictResult = { tokens: DiffToken[]; acc: number; missed: string[] };

export const useDictation = () => {
  const dispatch = useDispatch();
  const dict = useAppState((s) => s.dict);
  const words = useAppState((s) => s.words);
  const ttsRate = useAppState((s) => s.ttsRate);
  const [index, setIndex] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [result, setResult] = useState<DictResult | null>(null);
  const [saved, setSaved] = useState(0);

  useEffect(() => () => stopSpeaking(), []);

  const open = useCallback((i: number) => {
    stopSpeaking();
    setIndex(i);
    setText('');
    setResult(null);
    setSaved(0);
  }, []);
  const back = useCallback(() => {
    stopSpeaking();
    setIndex(null);
  }, []);

  const item = index === null ? null : (content.dictation[index] ?? null);

  const play = (slow: boolean) => {
    if (item) speakLines([item.text], slow ? 0.75 * ttsRate : ttsRate);
  };

  const check = () => {
    if (!item) return;
    const r = dictationScore(item.text, text);
    setResult(r);
    dispatch({ type: 'dict/score', itemId: item.id, acc: r.acc });
    dispatch({ type: 'task/mark', key: 'listen' });
  };

  const saveMissed = () => {
    if (!item || !result) return;
    const known = new Set([...content.vocab.map((v) => v.word.toLowerCase()), ...words.map((w) => w.word.toLowerCase())]);
    let n = 0;
    for (const w of result.missed) {
      if (known.has(w)) continue;
      dispatch({ type: 'words/add', word: { word: w, pos: 'từ chép sai', meaningVi: `Nghĩa: tra từ điển. Câu: ${item.vi}`, example: item.text } });
      n++;
    }
    setSaved(n);
  };

  const go = (delta: number) => {
    if (index === null) return;
    const n = index + delta;
    if (n >= 0 && n < content.dictation.length) open(n);
  };

  return {
    items: content.dictation, best: dict, index, item, text, setText, result, saved,
    open, back, play, check, saveMissed, go, canSave: !!result && result.missed.length > 0,
  };
};
