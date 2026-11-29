export type Part = 'p2' | 'p3' | 'p5' | 'p7';
export type QuestionId = string; // 'p5-0', 'p2-3', 'p3-1-0', 'p7-2-1'

export type Question = {
  id: QuestionId;
  part: Part;
  topic: string;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
  context?: { audio?: string[]; title?: string; text?: string };
};

export type QuestionBank = Readonly<Record<QuestionId, Question>>;
