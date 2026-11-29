import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, font, radius, space } from '../theme/tokens';
import { Text } from './Text';

type State = 'idle' | 'selected' | 'correct' | 'wrong';
type Props = { letter: string; label: string; state: State; onPress: () => void; disabled?: boolean };

/** Correct/wrong are also shown with ✓ / ✗ and a spoken label, not only color. */
export const QuizOption = ({ letter, label, state, onPress, disabled }: Props) => {
  const { colors } = useTheme();
  const bg = state === 'correct' ? colors.goodSoft : state === 'wrong' ? colors.badSoft : state === 'selected' ? colors.primarySoft : colors.surface;
  const border = state === 'correct' ? colors.good : state === 'wrong' ? colors.bad : state === 'selected' ? colors.primary : colors.line;
  const mark = state === 'correct' ? '✓' : state === 'wrong' ? '✗' : '';
  const status = state === 'correct' ? ', đúng' : state === 'wrong' ? ', sai' : state === 'selected' ? ', đã chọn' : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${letter}. ${label}${status}`}
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: border, backgroundColor: bg }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: border, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="small" style={{ fontFamily: font.bold }}>{letter}</Text>
      </View>
      <Text style={{ flex: 1 }}>{label}</Text>
      {mark ? <Text style={{ fontFamily: font.bold, color: state === 'correct' ? colors.good : colors.bad }}>{mark}</Text> : null}
    </Pressable>
  );
};
