import type { DayItem, TaskKey } from '@lt90/core';

export type TaskInfo = { key: TaskKey; title: string; detail: string; time: string; route: string | null };

const BASE: Record<TaskKey, { title: string; time: string; route: string | null }> = {
  vocab: { title: 'Từ vựng', time: '30 phút', route: '/practice/vocab' },
  listen: { title: 'Nghe chép chính tả', time: '50 phút', route: '/practice/dictation' },
  gram: { title: 'Ngữ pháp', time: '40 phút', route: '/practice/grammar' },
  read: { title: 'Đọc hiểu', time: '25 phút', route: '/practice/reading' },
  speak: { title: 'Nói', time: '25 phút', route: '/practice/speaking' },
  log: { title: 'Ôn câu sai', time: '10 phút', route: '/review' },
};

const detailFor = (key: TaskKey, d: DayItem | undefined): string => {
  switch (key) {
    case 'vocab': return 'Ôn thẻ đến hạn và học từ mới';
    case 'listen': return d?.listening || 'Nghe và chép lại từng câu';
    case 'gram': return `Hôm nay: ${d?.grammar ?? ''}`;
    case 'read': return d?.reading || 'Đọc một bài ngắn';
    case 'speak': return d?.speaking || 'Nói và tự chấm';
    case 'log': return 'Xem lại câu đã làm sai';
  }
};

export const describeTask = (key: TaskKey, day: DayItem | undefined): TaskInfo => ({
  key,
  ...BASE[key],
  detail: detailFor(key, day),
});
