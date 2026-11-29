import { useLocalSearchParams } from 'expo-router';
import { useGrammar } from '../../../../features/learn/useGrammar';
import { BackButton, Button, Card, Screen, Text } from '../../../../ui';

export default function GrammarTopic() {
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const g = useGrammar();
  const t = g.topics.find((x) => x.id === topic);
  if (!t) return <Screen><BackButton /><Text>Không tìm thấy chủ điểm này.</Text></Screen>;
  const n = g.countFor(t.id);
  return (
    <Screen>
      <BackButton label="‹ Ngữ pháp" />
      <Text variant="h1">{t.title}</Text>
      <Card>
        <Text>{t.body}</Text>
        {t.examples.map((e) => <Text key={e} variant="small" muted>• {e}</Text>)}
      </Card>
      <Button label={n ? `Làm ${n} câu luyện tập` : 'Chưa có câu luyện tập'} variant="primary" onPress={() => g.startTopic(t.id)} disabled={n === 0} />
    </Screen>
  );
}
