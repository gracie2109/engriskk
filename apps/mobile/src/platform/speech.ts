import * as Speech from 'expo-speech';
import { parseSpeakerLine } from '@lt90/core';

let token = 0;

export const stopSpeaking = () => {
  token++;
  void Speech.stop();
};

/** Reads lines one after another; "Woman:"/"Man:" prefixes change the pitch like the static web v1. */
export const speakLines = (lines: string[], rate = 1, onDone?: () => void): void => {
  stopSpeaking();
  const mine = token;
  let i = 0;
  const next = () => {
    if (mine !== token) return;
    const line = lines[i++];
    if (line === undefined) {
      onDone?.();
      return;
    }
    const { text, pitch } = parseSpeakerLine(line);
    Speech.speak(text, { language: 'en-US', rate, pitch, onDone: next, onError: next, onStopped: () => undefined });
  };
  next();
};
