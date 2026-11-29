import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, font, radius, space } from '../theme/tokens';
import { Text } from './Text';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  accessibilityLabel?: string;
};

export const Button = ({ label, onPress, variant = 'secondary', disabled, accessibilityLabel }: Props) => {
  const { colors } = useTheme();
  const bg = variant === 'primary' ? colors.primary : colors.surface;
  const border = variant === 'danger' ? colors.bad : variant === 'primary' ? colors.primary : colors.line;
  const fg = variant === 'primary' ? colors.primaryFg : variant === 'danger' ? colors.bad : colors.fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }]}>
      <Text style={{ color: fg, fontFamily: font.semi, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: { minHeight: MIN_TOUCH, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space.lg, paddingVertical: space.sm, justifyContent: 'center' },
});
