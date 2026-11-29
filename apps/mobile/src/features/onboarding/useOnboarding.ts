import type { Profile } from '@lt90/core';
import { isYmd } from '@lt90/core';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useDispatch, useTodayYmd } from '../../state/AppProvider';

export const LEVELS = ['0-250', '250-300', '300-400', '400+'] as const;
export const MINUTES = [60, 120, 180] as const;
export const TARGETS = [450, 500, 550, 650] as const;

export const useOnboarding = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const today = useTodayYmd();
  const [name, setName] = useState('');
  const [level, setLevel] = useState<string>('250-300');
  const [target, setTarget] = useState<number>(500);
  const [minutes, setMinutes] = useState<number>(180);
  const [start, setStart] = useState<string>(today);

  const startOk = isYmd(start);
  const submit = () => {
    if (!startOk) return;
    const profile: Profile = { name: name.trim().slice(0, 40), level, target, dailyMinutes: minutes, start };
    dispatch({ type: 'profile/set', profile });
    router.replace('/');
  };
  return { name, setName, level, setLevel, target, setTarget, minutes, setMinutes, start, setStart, startOk, submit };
};
