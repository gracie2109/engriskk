import { View } from 'react-native';
import { Card, Pill, Text } from '../../ui';
import { useTheme } from '../../theme/ThemeProvider';
import type { WeekRow } from './usePath';

const PHASE = { 1: 'Nền tảng', 2: 'Tăng tốc', 3: 'Về đích' } as const;

export const WeekCard = ({ row }: { row: WeekRow }) => {
  const { colors } = useTheme();
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="h2">Tuần {row.week}</Text>
        <Pill label={PHASE[row.phase]} />
      </View>
      {row.days.map(({ item, done, today }) => (
        <View
          key={item.n}
          style={{
            flexDirection: 'row', gap: 8, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 8,
            backgroundColor: today ? colors.primarySoft : 'transparent',
          }}
        >
          <Text variant="small" style={{ width: 52, color: done ? colors.good : colors.muted }}>
            {done ? '✓ ' : ''}Ngày {item.n}
          </Text>
          <Text variant="small" style={{ flex: 1 }}>{item.sunday ? 'Ôn tập và thi thử' : item.grammar}</Text>
        </View>
      ))}
    </Card>
  );
};
