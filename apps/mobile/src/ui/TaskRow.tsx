import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, font, radius, space } from '../theme/tokens';
import { Text } from './Text';

type Props = { title: string; detail: string; time: string; done: boolean; onToggle: () => void; onOpen?: () => void };

/** A task with a checkbox. The check mark is a symbol, so state is not shown by color alone. */
export const TaskRow = ({ title, detail, time, done, onToggle, onOpen }: Props) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderColor: colors.line }]}>
      <Pressable
        accessibilityRole="checkbox"
        aria-checked={done}
        accessibilityLabel={`Đánh dấu xong: ${title}`}
        onPress={onToggle}
        style={styles.hit}>
        <View style={[styles.box, { borderColor: done ? colors.good : colors.muted, backgroundColor: done ? colors.good : 'transparent' }]}>
          {done ? <Text style={{ color: colors.surface, fontFamily: font.bold }}>✓</Text> : null}
        </View>
      </Pressable>
      <Pressable accessibilityRole={onOpen ? 'button' : 'text'} onPress={onOpen} disabled={!onOpen} style={styles.body}>
        <Text style={{ fontFamily: font.semi, textDecorationLine: done ? 'line-through' : 'none' }}>{title}</Text>
        <Text variant="small" muted>{detail}</Text>
      </Pressable>
      <Text variant="small" muted>{time}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderTopWidth: 1, minHeight: MIN_TOUCH + 8, paddingVertical: space.sm },
  hit: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  box: { width: 26, height: 26, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
});
