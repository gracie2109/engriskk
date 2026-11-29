import { mockIds } from '@lt90/core';
import { useRouter } from 'expo-router';
import { useAppState } from '../../state/AppProvider';
import { bank } from '../bank';
import { startQuiz } from '../quiz/session';

export const useMock = () => {
  const router = useRouter();
  const mocks = useAppState((s) => s.mocks);
  const start = (mode: 'quick' | 'full') => {
    startQuiz({
      title: mode === 'quick' ? 'Thi thử bản ngắn' : 'Thi thử đầy đủ',
      ids: mockIds(bank, mode, Math.random), mode: 'deferred', backHref: '/practice/mock', mockMode: mode,
    });
    router.push('/quiz');
  };
  return { start, history: mocks.slice(-5).reverse() };
};
