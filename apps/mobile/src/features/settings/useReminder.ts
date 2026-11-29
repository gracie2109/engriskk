import { useEffect, useState } from 'react';
import { appStorage } from '../../platform/storage';
import { disableDailyReminder, enableDailyReminder, remindersSupported } from '../../platform/reminder';

const KEY = 'lt90.reminder.v1';
export type ReminderPref = { on: boolean; hour: number; minute: number };
const DEFAULT: ReminderPref = { on: false, hour: 20, minute: 0 };

export const useReminder = () => {
  const [pref, setPref] = useState<ReminderPref>(DEFAULT);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void appStorage.getItem(KEY).then((raw) => {
      if (!raw) return;
      try { setPref({ ...DEFAULT, ...(JSON.parse(raw) as Partial<ReminderPref>) }); } catch { /* ignore bad data */ }
    });
  }, []);

  const apply = async (next: ReminderPref) => {
    setMessage('');
    if (next.on) {
      const ok = await enableDailyReminder(next.hour, next.minute);
      if (!ok) { setMessage('Chưa được cấp quyền thông báo. Hãy bật trong cài đặt của máy.'); return; }
    } else {
      await disableDailyReminder();
    }
    setPref(next);
    await appStorage.setItem(KEY, JSON.stringify(next));
  };

  return {
    supported: remindersSupported, pref, message,
    toggle: () => apply({ ...pref, on: !pref.on }),
    setHour: (h: number) => apply({ ...pref, hour: (h + 24) % 24 }),
  };
};
