import { Text as RNText, type TextProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';

type Variant = 'h1' | 'h2' | 'body' | 'small';
const sizes: Record<Variant, { fontSize: number; lineHeight: number; fontFamily: string }> = {
  h1: { fontSize: 24, lineHeight: 30, fontFamily: font.extra },
  h2: { fontSize: 17, lineHeight: 23, fontFamily: font.bold },
  body: { fontSize: 15, lineHeight: 23, fontFamily: font.regular },
  small: { fontSize: 13, lineHeight: 19, fontFamily: font.regular },
};

export const Text = ({ variant = 'body', muted, style, ...rest }: TextProps & { variant?: Variant; muted?: boolean }) => {
  const { colors } = useTheme();
  return <RNText {...rest} style={[sizes[variant], { color: muted ? colors.muted : colors.fg }, style]} />;
};
