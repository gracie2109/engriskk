import { content } from '@lt90/content';
import { speakLines, stopSpeaking } from '../../platform/speech';
import { useAppState, useDispatch } from '../../state/AppProvider';
import { useEffect } from 'react';

export const useSpeaking = (id?: string) => {
  const dispatch = useDispatch();
  const notes = useAppState((s) => s.speak);
  const ttsRate = useAppState((s) => s.ttsRate);
  useEffect(() => () => stopSpeaking(), []);
  const prompt = id ? content.speaking.find((p) => p.id === id) : undefined;
  return {
    prompts: content.speaking, notes, prompt,
    play: (slow: boolean) => prompt && speakLines(prompt.script, slow ? 0.75 * ttsRate : ttsRate),
    stop: stopSpeaking,
    rate: (rating: 1 | 2 | 3) => prompt && dispatch({ type: 'speak/rate', promptId: prompt.id, rating }),
  };
};
