import { TextInput } from 'react-native';
import { useImport } from '../../features/settings/useImport';
import { useTheme } from '../../theme/ThemeProvider';
import { font, radius } from '../../theme/tokens';
import { BackButton, Button, Card, Screen, Text } from '../../ui';

const LABELS: [keyof NonNullable<ReturnType<typeof useImport>['plan']>['counts'], string][] = [
  ['tasks', 'nhiệm vụ đã tick'], ['wrong', 'câu sai cần ôn'], ['attempts', 'lượt làm bài'], ['mocks', 'bài thi thử'],
  ['cards', 'thẻ từ'], ['words', 'từ đã lưu'], ['dictation', 'điểm chép chính tả'], ['speaking', 'lần tự chấm nói'], ['activityDays', 'ngày hoạt động'],
];

export default function ImportScreen() {
  const i = useImport();
  const { colors } = useTheme();
  return (
    <Screen>
      <BackButton />
      <Text variant="h1">Nhập dữ liệu từ web cũ</Text>
      <Card>
        <Text muted>Ở web cũ, vào Tiến độ, chọn sao chép bản sao lưu, rồi dán vào đây (hoặc chọn tệp .json). Dữ liệu đang có trên máy luôn được giữ; nhập hai lần không bị nhân đôi.</Text>
        <Button label="Chọn tệp sao lưu" onPress={i.pickFile} />
        <TextInput
          accessibilityLabel="Nội dung sao lưu"
          value={i.text}
          onChangeText={i.setText}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          placeholder='{"v":1,...}'
          placeholderTextColor={colors.muted}
          style={{ minHeight: 120, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, color: colors.fg, fontFamily: font.regular, backgroundColor: colors.surface2, textAlignVertical: 'top' }}
        />
        <Button label="Xem trước" variant="primary" onPress={i.preview} disabled={i.text.trim().length < 2} />
        {i.message ? <Text variant="small" muted>{i.message}</Text> : null}
      </Card>

      {i.plan ? (
        <Card>
          <Text variant="h2">Sẽ nhập</Text>
          {i.plan.profileSet ? <Text>• hồ sơ của bạn</Text> : null}
          {LABELS.filter(([k]) => (i.plan?.counts[k] ?? 0) > 0).map(([k, label]) => (
            <Text key={k}>• {i.plan?.counts[k]} {label}</Text>
          ))}
          {i.plan.skipped > 0 ? <Text variant="small" muted>Bỏ qua {i.plan.skipped} mục không hợp lệ.</Text> : null}
          <Button label="Nhập vào app" variant="primary" onPress={i.apply} />
        </Card>
      ) : null}
      {i.done ? <Card><Text style={{ color: colors.good }}>Đã nhập xong. Về màn Hôm nay để xem.</Text></Card> : null}
    </Screen>
  );
}
