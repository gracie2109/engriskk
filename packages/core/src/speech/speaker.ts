export type Speaker = 'woman' | 'man' | 'other';

/** Splits 'Woman: Hello' into speaker + text and picks a voice pitch (v1: woman 1.25, others 0.8). */
export const parseSpeakerLine = (
  line: string,
): { speaker: Speaker | null; text: string; pitch: number } => {
  const m = /^(Woman|Man|Speaker \w+):\s*/.exec(line);
  if (!m) return { speaker: null, text: line, pitch: 1 };
  const speaker: Speaker = m[1] === 'Woman' ? 'woman' : m[1] === 'Man' ? 'man' : 'other';
  return { speaker, text: line.slice(m[0].length), pitch: speaker === 'woman' ? 1.25 : 0.8 };
};
