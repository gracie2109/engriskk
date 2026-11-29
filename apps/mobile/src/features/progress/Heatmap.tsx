import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { HeatCell } from './useProgress';

export const Heatmap = ({ columns }: { columns: HeatCell[][] }) => {
  const { colors } = useTheme();
  const shade = (n: number): string => (n === 0 ? colors.surface2 : n < 4 ? colors.primarySoft : n < 8 ? colors.good : colors.primary);
  return (
    <View
      style={{ flexDirection: 'row', gap: 3 }}
      accessibilityLabel="Bản đồ hoạt động 13 tuần gần nhất"
      accessibilityRole="image"
    >
      {columns.map((col, i) => (
        <View key={i} style={{ flex: 1, gap: 3 }}>
          {col.map((c) => (
            <View key={c.day} style={{ aspectRatio: 1, borderRadius: 3, backgroundColor: shade(c.count) }} />
          ))}
        </View>
      ))}
    </View>
  );
};
