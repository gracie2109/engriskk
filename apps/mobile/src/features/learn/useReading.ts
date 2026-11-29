import { content } from '@lt90/content';
import { useRouter } from 'expo-router';
import { startQuiz } from '../quiz/session';

export const useReading = () => {
  const router = useRouter();
  const start = (i: number) => {
    const set = content.p7[i];
    if (!set) return;
    startQuiz({ title: `Đọc hiểu: ${set.title}`, ids: set.questions.map((q) => q.id), mode: 'instant', backHref: '/practice/reading', markTask: 'read' });
    router.push('/quiz');
  };
  return { passages: content.p7, start };
};
