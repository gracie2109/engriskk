import { content } from '@lt90/content';
import { knownCount, vocabQueue, type Rating } from '@lt90/core';
import { useState } from 'react';
import { speakLines } from '../../platform/speech';
import { useAppState, useDispatch, useTodayYmd } from '../../state/AppProvider';

export type Card = { word: string; pos: string; meaningVi: string; example: string };

export const useVocab = () => {
  const today = useTodayYmd();
  const dispatch = useDispatch();
  const srs = useAppState((s) => s.srs);
  const words = useAppState((s) => s.words);
  const ttsRate = useAppState((s) => s.ttsRate);
  const [queue, setQueue] = useState<Card[] | null>(null);
  const [shown, setShown] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const deck: Card[] = [
    ...content.vocab.map((v) => ({ word: v.word, pos: v.pos, meaningVi: v.meaningVi, example: v.exampleEn })),
    ...words.filter((w) => !w.deleted).map((w) => ({ word: w.word, pos: w.pos, meaningVi: w.meaningVi, example: w.example })),
  ];
  const { due, fresh } = vocabQueue(deck, srs, today, Math.random);

  const start = () => {
    setReviewed(0);
    setShown(false);
    setQueue([...due, ...fresh]);
  };
  const end = () => setQueue(null);

  const rate = (r: Rating) => {
    if (!queue || queue.length === 0) return;
    const [card, ...rest] = queue;
    if (!card) return;
    dispatch({ type: 'vocab/rate', word: card.word, rating: r });
    if (r > 0) setReviewed((n) => n + 1);
    const nextQueue = r === 0 ? [...rest, card] : rest; // "forgot" comes back later in this session
    setQueue(nextQueue);
    setShown(false);
    if (nextQueue.length === 0) dispatch({ type: 'task/mark', key: 'vocab' });
  };

  return {
    deckSize: deck.length, dueCount: due.length, newCount: fresh.length, known: knownCount(srs),
    queue, card: queue?.[0] ?? null, remaining: queue?.length ?? 0, reviewed,
    shown, flip: () => setShown(true), start, end, rate,
    say: (text: string) => speakLines([text], ttsRate),
  };
};
