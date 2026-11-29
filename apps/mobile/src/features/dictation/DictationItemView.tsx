import { TextInput, View } from 'react-native';
import { content } from '@lt90/content';
import { useTheme } from '../../theme/ThemeProvider';
import { font, radius } from '../../theme/tokens';
import { Button, Card, DiffText, Pill, Text } from '../../ui';
import type { useDictation } from './useDictation';

type D = ReturnType<typeof useDictation>;

export const DictationItemView = ({ d }: { d: D }) => {
  const { colors } = useTheme();
  const item = d.item;
  if (!item || d.index === null) return null;
  const last = content.dictation.length - 1;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button label="‹ Danh sách" onPress={d.back} />
        <Pill label={item.level} />
      </View>
      <Text variant="h1">Câu {d.index + 1}/{content.dictation.length}</Text>

      <Card>
        <Text muted>Nghe rồi gõ lại đúng những gì bạn nghe được.</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button label="▶ Nghe" variant="primary" onPress={() => d.play(false)} />
          <Button label="Nghe chậm" onPress={() => d.play(true)} />
        </View>
        <TextInput
          accessibilityLabel="Gõ lại câu bạn nghe"
          value={d.text}
          onChangeText={d.setText}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          placeholder="Gõ ở đây..."
          placeholderTextColor={colors.muted}
          style={{ minHeight: 88, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, color: colors.fg, fontFamily: font.regular, fontSize: 16, textAlignVertical: 'top', backgroundColor: colors.surface2 }}
        />
        <Button label="Kiểm tra" variant="primary" onPress={d.check} disabled={d.text.trim().length === 0} />
      </Card>

      {d.result ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="h2">Kết quả</Text>
            <Pill label={`${d.result.acc}%`} tone={d.result.acc >= 80 ? 'good' : 'amber'} />
          </View>
          <DiffText tokens={d.result.tokens} />
          <Text variant="small" muted>− là từ bạn thiếu, + là từ thừa.</Text>
          <Text>Đáp án: {item.text}</Text>
          <Text muted>{item.vi}</Text>
          {d.canSave ? <Button label="Lưu từ chép sai vào bộ từ" onPress={d.saveMissed} /> : null}
          {d.saved > 0 ? <Text variant="small" style={{ color: colors.good }}>Đã lưu {d.saved} từ.</Text> : null}
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button label="‹ Trước" onPress={() => d.go(-1)} disabled={d.index === 0} /></View>
        <View style={{ flex: 1 }}><Button label="Sau ›" onPress={() => d.go(1)} disabled={d.index === last} /></View>
      </View>
    </View>
  );
};
