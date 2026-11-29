import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { Card, Pill, Screen, Text } from '../../../ui';

const ITEMS: { title: string; hint: string; route: string | null }[] = [
  { title: 'Nghe chép chính tả', hint: '40 câu, chấm theo từng từ', route: '/practice/dictation' },
  { title: 'Từ vựng', hint: 'Thẻ ôn lặp lại ngắt quãng', route: '/practice/vocab' },
  { title: 'Ngữ pháp', hint: '17 chủ điểm kèm bài tập', route: '/practice/grammar' },
  { title: 'Đọc hiểu', hint: 'Part 7, bài ngắn', route: '/practice/reading' },
  { title: 'Nói và shadowing', hint: '6 đề nói', route: '/practice/speaking' },
  { title: 'Thi thử', hint: 'Bản ngắn 20 câu, bản đầy đủ 75 câu', route: '/practice/mock' },
];

export default function PracticeMenu() {
  const router = useRouter();
  return (
    <Screen>
      <Text variant="h1">Luyện tập</Text>
      {ITEMS.map((it) => (
        <Pressable
          key={it.title}
          accessibilityRole="button"
          disabled={!it.route}
          onPress={() => it.route && router.push(it.route as never)}
          style={{ opacity: it.route ? 1 : 0.6 }}>
          <Card>
            <Text variant="h2">{it.title}</Text>
            <Text variant="small" muted>{it.hint}</Text>
            {it.route ? null : <Pill label="Sắp có" tone="amber" />}
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
