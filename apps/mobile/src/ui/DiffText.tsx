import type { DiffToken } from '@lt90/core';
import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius } from '../theme/tokens';
import { Text } from './Text';

/** ok = matched, miss = word you left out (underlined, with a "−" mark), no = extra word (struck through, "+"). */
export const DiffText = ({ tokens }: { tokens: DiffToken[] }) => {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {tokens.map(([kind, word], i) => {
        const style =
          kind === 'ok'
            ? { backgroundColor: colors.goodSoft, color: colors.good }
            : kind === 'miss'
              ? { backgroundColor: colors.badSoft, color: colors.bad, textDecorationLine: 'underline' as const }
              : { backgroundColor: colors.amberSoft, color: colors.amber, textDecorationLine: 'line-through' as const };
        const mark = kind === 'miss' ? '− ' : kind === 'no' ? '+ ' : '';
        return (
          <Text key={`${i}-${word}`} style={{ ...style, fontFamily: font.semi, borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2 }}>
            {mark}
            {word}
          </Text>
        );
      })}
    </View>
  );
};
