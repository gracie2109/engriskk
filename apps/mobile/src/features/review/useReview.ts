import { dueWrongIds, isResolved } from '@lt90/core';
import { useRouter } from 'expo-router';
import { useAppState, useTodayYmd } from '../../state/AppProvider';
import { bank } from '../bank';
import { startQuiz } from '../quiz/session';

export const useReview = () => {
  const router = useRouter();
  const today = useTodayYmd();
  const wrong = useAppState((s) => s.wrong);
  const due = dueWrongIds(wrong, today, bank);
  const items = Object.values(wrong);
  const open = items.filter((w) => !isResolved(w)).length;

  const start = () => {
    startQuiz({ title: 'Ôn câu sai', ids: due, mode: 'review', backHref: '/review', markTask: 'log' });
    router.push('/quiz');
  };
  return { dueCount: due.length, open, resolved: items.length - open, start };
};
