import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useSpeaking } from '../../../../features/speaking/useSpeaking';
import { BackButton, Button, Card, Screen, Text } from '../../../../ui';

export default function SpeakingPrompt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useSpeaking(id);
  const p = s.prompt;
  if (!p) return <Screen><BackButton /><Text>Không tìm thấy đề này.</Text></Screen>;
  const saved = s.notes[p.id];
  return (
    <Screen>
      <BackButton label="‹ Danh sách" />
      <Text variant="h1">{p.title}</Text>
      <Card>
        <Text>{p.task}</Text>
      </Card>
      <Card>
        <Text variant="h2">Bài mẫu</Text>
        {p.script.map((l) => <Text key={l} muted>{l}</Text>)}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button label="▶ Nghe mẫu" variant="primary" onPress={() => s.play(false)} />
          <Button label="Nghe chậm" onPress={() => s.play(true)} />
          <Button label="Dừng" onPress={s.stop} />
        </View>
        <Text variant="small" muted>Nghe một câu, nhại lại to (shadowing), rồi tự nói bài của bạn trong 45–60 giây.</Text>
      </Card>
      <Card>
        <Text variant="h2">Tự chấm</Text>
        {saved ? <Text variant="small" muted>Lần chấm gần nhất: {saved.day}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button label="Chưa tốt" onPress={() => s.rate(1)} />
          <Button label="Được" onPress={() => s.rate(2)} />
          <Button label="Tốt" variant="primary" onPress={() => s.rate(3)} />
        </View>
      </Card>
    </Screen>
  );
}
