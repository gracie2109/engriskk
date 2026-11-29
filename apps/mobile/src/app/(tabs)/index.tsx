import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useTodayScreen } from '../../features/today/useTodayScreen';
import { Button, Card, Pill, Screen, StatCard, TaskRow, Text } from '../../ui';
import { useTheme } from '../../theme/ThemeProvider';

export default function TodayScreen() {
  const t = useTodayScreen();
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="h1">{t.name ? `Chào ${t.name}` : 'Chào bạn'}</Text>
          <Button label="⚙ Cài đặt" onPress={() => router.push('/settings')} />
        </View>
        <Text muted>
          Ngày {t.dayNumber}/{t.totalDays}
          {t.hasStarted ? '' : ` · lộ trình bắt đầu ${t.startDate}`}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <StatCard label="Chuỗi ngày" value={t.streak} color={colors.amber} />
        <StatCard label="XP" value={t.xp} color={colors.amber} />
        <StatCard label="Câu cần ôn" value={t.dueCount} />
      </View>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="h2">Việc hôm nay</Text>
          <Pill label={`${t.doneCount}/${t.tasks.length} xong`} tone={t.doneCount === t.tasks.length ? 'good' : 'neutral'} />
        </View>
        {t.tasks.map((task) => (
          <TaskRow
            key={task.key}
            title={task.title}
            detail={task.detail}
            time={task.time}
            done={task.done}
            onToggle={() => t.toggle(task.key)}
            onOpen={task.route ? () => router.push(task.route as never) : undefined}
          />
        ))}
      </Card>
    </Screen>
  );
}
