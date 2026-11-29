import { Pressable } from 'react-native';
import { useReading } from '../../../features/learn/useReading';
import { BackButton, Card, Pill, Screen, Text } from '../../../ui';

export default function ReadingScreen() {
  const r = useReading();
  return (
    <Screen>
      <BackButton label="‹ Luyện tập" />
      <Text variant="h1">Đọc hiểu</Text>
      {r.passages.map((p, i) => (
        <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Bài đọc ${i + 1}: ${p.title}`} onPress={() => r.start(i)}>
          <Card>
            <Pill label={p.title} />
            <Text variant="h2">Bài {i + 1}</Text>
            <Text variant="small" muted>{p.questions.length} câu hỏi</Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
