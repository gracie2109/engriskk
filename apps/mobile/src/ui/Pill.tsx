import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, space } from '../theme/tokens';
import { Text } from './Text';

export const Pill = ({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'good' | 'amber' | 'bad' }) => {
  const { colors } = useTheme();
  const map = {
    neutral: [colors.primarySoft, colors.primary],
    good: [colors.goodSoft, colors.good],
    amber: [colors.amberSoft, colors.amber],
    bad: [colors.badSoft, colors.bad],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text variant="small" style={{ color: fg, fontFamily: font.semi }}>{label}</Text>
    </View>
  );
};
