import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const remindersSupported = Platform.OS !== 'web';

const ID = 'lt90-daily';

/** Schedules one local daily notification (no server, no push token). Returns false when permission is refused. */
export const enableDailyReminder = async (hour: number, minute: number): Promise<boolean> => {
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: 'Lộ Trình 90', body: 'Đến giờ học rồi. Chỉ cần làm xong một việc hôm nay.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
  });
  return true;
};

export const disableDailyReminder = async (): Promise<void> => {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
};
