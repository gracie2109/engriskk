import { useMock } from '../../../features/learn/useMock';
import { BackButton, Button, Card, Screen, Text } from '../../../ui';
import { View } from 'react-native';

export default function MockScreen() {
  const m = useMock();
  return (
    <Screen>
      <BackButton label="‹ Luyện tập" />
      <Text variant="h1">Thi thử</Text>
      <Card>
        <Text muted>Làm hết bài mới thấy đáp án. Câu sai tự vào danh sách ôn. Điểm chỉ là ước lượng.</Text>
        <Button label="Bản ngắn · 20 câu (khoảng 15 phút)" variant="primary" onPress={() => m.start('quick')} />
        <Button label="Bản đầy đủ · 75 câu (khoảng 45 phút)" onPress={() => m.start('full')} />
      </Card>
      {m.history.length > 0 ? (
        <Card>
          <Text variant="h2">Gần đây</Text>
          {m.history.map((r) => (
            <View key={r.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text>{r.day} · {r.mode === 'full' ? 'đầy đủ' : 'ngắn'}</Text>
              <Text>{r.ok}/{r.n} · {r.lo}-{r.hi}</Text>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
