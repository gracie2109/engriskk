import { TextInput, View } from 'react-native';
import { LEVELS, MINUTES, TARGETS, useOnboarding } from '../features/onboarding/useOnboarding';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius } from '../theme/tokens';
import { Button, Card, Screen, Text } from '../ui';

const Choice = <T extends string | number>({ label, value, options, onPick, fmt }: { label: string; value: T; options: readonly T[]; onPick: (v: T) => void; fmt?: (v: T) => string }) => (
  <View style={{ gap: 6 }}>
    <Text variant="small" muted>{label}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Button key={String(o)} label={fmt ? fmt(o) : String(o)} variant={o === value ? 'primary' : 'secondary'} onPress={() => onPick(o)} accessibilityLabel={`${label}: ${fmt ? fmt(o) : String(o)}`} />
      ))}
    </View>
  </View>
);

export default function Onboarding() {
  const o = useOnboarding();
  const { colors } = useTheme();
  const input = { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, color: colors.fg, fontFamily: font.regular, fontSize: 16, backgroundColor: colors.surface2, minHeight: 44 };
  return (
    <Screen>
      <Text variant="h1">Chào mừng đến Lộ Trình 90</Text>
      <Text muted>Vài thông tin để xếp lịch học 90 ngày cho bạn. Dữ liệu lưu ngay trên máy này.</Text>
      <Card>
        <Text variant="small" muted>Tên của bạn (không bắt buộc)</Text>
        <TextInput accessibilityLabel="Tên của bạn" value={o.name} onChangeText={o.setName} maxLength={40} style={input} placeholder="Ví dụ: Linh" placeholderTextColor={colors.muted} />
        <Choice label="Trình độ TOEIC hiện tại" value={o.level} options={LEVELS} onPick={o.setLevel} />
        <Choice label="Mục tiêu điểm" value={o.target} options={TARGETS} onPick={o.setTarget} />
        <Choice label="Thời gian học mỗi ngày" value={o.minutes} options={MINUTES} onPick={o.setMinutes} fmt={(m) => `${m / 60} giờ`} />
        <Text variant="small" muted>Ngày bắt đầu (YYYY-MM-DD)</Text>
        <TextInput accessibilityLabel="Ngày bắt đầu" value={o.start} onChangeText={o.setStart} autoCapitalize="none" style={input} />
        {o.startOk ? null : <Text variant="small" style={{ color: colors.bad }}>Ngày chưa đúng dạng YYYY-MM-DD.</Text>}
        <Button label="Bắt đầu" variant="primary" onPress={o.submit} disabled={!o.startOk} />
      </Card>
    </Screen>
  );
}
