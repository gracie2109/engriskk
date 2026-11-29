import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { useGrammar } from '../../../../features/learn/useGrammar';
import { BackButton, Card, Pill, Screen, Text } from '../../../../ui';

export default function GrammarList() {
  const g = useGrammar();
  const router = useRouter();
  return (
    <Screen>
      <BackButton label="‹ Luyện tập" />
      <Text variant="h1">Ngữ pháp</Text>
      {g.topics.map((t) => (
        <Pressable key={t.id} accessibilityRole="button" onPress={() => router.push(`/practice/grammar/${t.id}` as never)}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <Text style={{ flex: 1 }}>{t.title}</Text>
            <Pill label={`${g.countFor(t.id)} câu`} />
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
