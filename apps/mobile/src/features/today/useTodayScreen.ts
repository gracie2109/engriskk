import { content } from '@lt90/content';
import { PLAN_DAYS, dayN, dueWrongIds, started, streak, taskDoneKey, tasksFor } from '@lt90/core';
import { useAppState, useDispatch, useTodayYmd } from '../../state/AppProvider';
import { bank } from '../bank';
import { describeTask } from './taskInfo';

export const useTodayScreen = () => {
  const today = useTodayYmd();
  const dispatch = useDispatch();
  const profile = useAppState((s) => s.profile);
  const xp = useAppState((s) => s.xp);
  const act = useAppState((s) => s.act);
  const done = useAppState((s) => s.done);
  const wrong = useAppState((s) => s.wrong);

  const n = dayN(profile, today);
  const day = content.days[n - 1];
  const keys = tasksFor(profile?.dailyMinutes ?? 180);
  const tasks = keys.map((k) => ({ ...describeTask(k, day), done: !!done[taskDoneKey(today, k)] }));

  return {
    name: profile?.name ?? '',
    dayNumber: n,
    totalDays: PLAN_DAYS,
    hasStarted: started(profile, today),
    startDate: profile?.start ?? today,
    streak: streak(act, today),
    xp,
    dueCount: dueWrongIds(wrong, today, bank).length,
    tasks,
    doneCount: tasks.filter((t) => t.done).length,
    toggle: (key: (typeof keys)[number]) => dispatch({ type: 'task/toggle', key }),
  };
};
