import { usePath } from '../../features/path/usePath';
import { WeekCard } from '../../features/path/WeekCard';
import { Screen, StatCard, Text } from '../../ui';
import { View } from 'react-native';

export default function PathScreen() {
  const p = usePath();
  return (
    <Screen>
      <Text variant="h1">Lộ trình 90 ngày</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <StatCard label="Hôm nay" value={`Ngày ${p.current}`} />
        <StatCard label="Ngày hoàn thành" value={`${p.doneCount}/${p.total}`} />
      </View>
      {p.rows.map((r) => <WeekCard key={r.week} row={r} />)}
    </Screen>
  );
}
