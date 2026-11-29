export type DayItem = {
  n: number;
  week: number;
  phase: 1 | 2 | 3;
  grammar: string;
  listening: string;
  reading: string;
  speaking: string;
  sunday: boolean;
};

export type P5Item = {
  id: string;
  topic: string;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type P2Item = {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type SubQuestion = {
  id: string;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type P3Item = { id: string; lines: string[]; questions: SubQuestion[] };
export type P7Item = { id: string; title: string; text: string; questions: SubQuestion[] };

export type DictationItem = { id: string; level: string; text: string; vi: string };

export type VocabItem = {
  id: string;
  word: string;
  pos: string;
  meaningVi: string;
  exampleEn: string;
};

export type GrammarItem = { id: string; title: string; body: string; examples: string[] };
export type SpeakingItem = { id: string; title: string; task: string; script: string[] };

export type ContentBundle = {
  days: DayItem[];
  p2: P2Item[];
  p3: P3Item[];
  p5: P5Item[];
  p7: P7Item[];
  dictation: DictationItem[];
  vocab: VocabItem[];
  grammar: GrammarItem[];
  speaking: SpeakingItem[];
};
