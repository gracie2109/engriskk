import { View } from 'react-native';
import { Text } from '../../ui';
import { useTheme } from '../../theme/ThemeProvider';

/** Vertical bars (value 10..990 scale for scores). */
export const ScoreBars = ({ items }: { items: { id: string; mid: number; day: string }[] }) => {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 120 }}>
      {items.map((m) => (
        <View key={m.id} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
          <Text variant="small">{m.mid}</Text>
          <View style={{ width: '70%', height: `${Math.max(4, (m.mid / 990) * 80)}%`, backgroundColor: colors.primary, borderRadius: 4 }} />
        </View>
      ))}
    </View>
  );
};

export const PercentBar = ({ pct }: { pct: number | null }) => {
  const { colors } = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface2, overflow: 'hidden', flex: 1 }}>
      <View style={{ width: `${pct ?? 0}%`, height: '100%', backgroundColor: colors.good }} />
    </View>
  );
};
