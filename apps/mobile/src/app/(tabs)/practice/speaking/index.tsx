import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { useSpeaking } from '../../../../features/speaking/useSpeaking';
import { BackButton, Card, Pill, Screen, Text } from '../../../../ui';

const RATING = { 1: 'Chưa tốt', 2: 'Được', 3: 'Tốt' } as const;

export default function SpeakingList() {
  const s = useSpeaking();
  const router = useRouter();
  return (
    <Screen>
      <BackButton label="‹ Luyện tập" />
      <Text variant="h1">Nói và shadowing</Text>
      {s.prompts.map((p) => {
        const n = s.notes[p.id];
        return (
          <Pressable key={p.id} accessibilityRole="button" onPress={() => router.push(`/practice/speaking/${p.id}` as never)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
              <Text style={{ flex: 1 }}>{p.title}</Text>
              {n ? <Pill label={RATING[n.rating]} tone={n.rating === 3 ? 'good' : 'amber'} /> : <Text variant="small" muted>Chưa làm</Text>}
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
