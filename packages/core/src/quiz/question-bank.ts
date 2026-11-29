import type { ContentBundle } from '../types/content';
import type { Part, Question, QuestionBank } from '../types/question';

/** Ids match the static web v1 so saved "wrong" data keeps working. */
export const buildQuestionBank = (c: ContentBundle): QuestionBank => {
  const bank: Record<string, Question> = {};
  const add = (q: Question) => {
    bank[q.id] = q;
  };
  for (const q of c.p5) {
    add({ id: q.id, part: 'p5', topic: q.topic, stem: q.stem, options: q.options, answer: q.answer, explanation: q.explanation });
  }
  for (const q of c.p2) {
    add({
      id: q.id, part: 'p2', topic: 'resp', stem: q.prompt, options: q.options,
      answer: q.answer, explanation: q.explanation, context: { audio: [q.prompt] },
    });
  }
  for (const set of c.p3) {
    for (const q of set.questions) {
      add({ ...q, part: 'p3', topic: 'conv', context: { audio: set.lines } });
    }
  }
  for (const set of c.p7) {
    for (const q of set.questions) {
      add({ ...q, part: 'p7', topic: 'read', context: { title: set.title, text: set.text } });
    }
  }
  return bank;
};

export const idsOfPart = (bank: QuestionBank, part: Part): string[] =>
  Object.keys(bank).filter((id) => bank[id]?.part === part);
