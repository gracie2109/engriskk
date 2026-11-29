import { View } from 'react-native';
import { useVocab } from '../../../features/vocab/useVocab';
import { BackButton, Button, Card, Pill, Screen, StatCard, Text } from '../../../ui';
import { useTheme } from '../../../theme/ThemeProvider';

export default function VocabScreen() {
  const v = useVocab();
  const { colors } = useTheme();

  if (v.queue && v.card) {
    return (
      <Screen>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Button label="‹ Thoát" onPress={v.end} />
          <Pill label={`Còn ${v.remaining} thẻ`} />
        </View>
        <Card>
          {v.card.pos ? <Pill label={v.card.pos} /> : null}
          <Text variant="h1" style={{ fontSize: 32, lineHeight: 40 }}>{v.card.word}</Text>
          <Button label="▶ Nghe" onPress={() => v.say(v.card?.word ?? '')} />
          {v.shown ? (
            <>
              <Text variant="h2">{v.card.meaningVi}</Text>
              <Text muted>{v.card.example}</Text>
            </>
          ) : (
            <Button label="Xem nghĩa" variant="primary" onPress={v.flip} />
          )}
        </Card>
        {v.shown ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 120 }}><Button label="Quên" variant="danger" onPress={() => v.rate(0)} /></View>
            <View style={{ flex: 1, minWidth: 120 }}><Button label="Khó" onPress={() => v.rate(1)} /></View>
            <View style={{ flex: 1, minWidth: 120 }}><Button label="Nhớ" onPress={() => v.rate(2)} /></View>
            <View style={{ flex: 1, minWidth: 120 }}><Button label="Dễ" variant="primary" onPress={() => v.rate(3)} /></View>
          </View>
        ) : null}
      </Screen>
    );
  }

  const finished = v.queue !== null;
  return (
    <Screen>
      <BackButton label="‹ Luyện tập" />
      <Text variant="h1">Từ vựng</Text>
      {finished ? (
        <Card>
          <Pill label="Hoàn thành" tone="good" />
          <Text variant="h2">Xong thẻ hôm nay</Text>
          <Text muted>Đã ôn {v.reviewed} thẻ.</Text>
          <Button label="Về trang Luyện" variant="primary" onPress={v.end} />
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <StatCard label="Đến hạn" value={v.dueCount} />
        <StatCard label="Từ mới hôm nay" value={v.newCount} />
        <StatCard label="Đã thuộc" value={v.known} color={colors.good} />
      </View>
      <Card>
        <Text variant="small" muted>Tối đa 15 từ mới mỗi ngày. Chọn Quên thì thẻ quay lại ngay trong buổi này.</Text>
        <Button label={v.dueCount + v.newCount ? `Bắt đầu ${v.dueCount + v.newCount} thẻ` : 'Hôm nay đã xong'} variant="primary" onPress={v.start} disabled={v.dueCount + v.newCount === 0} />
        <Text variant="small" muted>Bộ từ gồm {v.deckSize} từ (100 từ công sở và từ bạn lưu từ bài chép chính tả).</Text>
      </Card>
    </Screen>
  );
}
