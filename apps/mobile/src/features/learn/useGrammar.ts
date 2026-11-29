import { content, labelsOf } from '@lt90/content';
import { useRouter } from 'expo-router';
import { bank } from '../bank';
import { startQuiz } from '../quiz/session';

export const useGrammar = () => {
  const router = useRouter();
  const countFor = (topic: string) => Object.values(bank).filter((q) => q.topic === topic).length;
  const startTopic = (topic: string) => {
    const g = content.grammar.find((x) => x.id === topic);
    const ids = Object.values(bank).filter((q) => q.topic === topic).map((q) => q.id);
    startQuiz({ title: `Ngữ pháp: ${g?.title ?? topic}`, ids, mode: 'instant', backHref: `/practice/grammar/${topic}`, markTask: 'gram' });
    router.push('/quiz');
  };
  return { topics: content.grammar, labels: labelsOf.topics, countFor, startTopic };
};
