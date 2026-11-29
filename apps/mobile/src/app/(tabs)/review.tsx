import { useReview } from '../../features/review/useReview';
import { Button, Card, Screen, StatCard, Text } from '../../ui';
import { View } from 'react-native';

export default function ReviewScreen() {
  const r = useReview();
  return (
    <Screen>
      <Text variant="h1">Ôn câu sai</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <StatCard label="Đến hạn hôm nay" value={r.dueCount} />
        <StatCard label="Đang ôn" value={r.open} />
        <StatCard label="Đã thuộc" value={r.resolved} />
      </View>
      <Card>
        <Text muted>Câu sai được nhắc lại sau 1, 3, 7, 14 và 30 ngày. Trả lời đúng cả 5 lần là câu đó đã thuộc.</Text>
        <Button label={r.dueCount ? `Ôn ${r.dueCount} câu` : 'Hôm nay không có câu cần ôn'} variant="primary" onPress={r.start} disabled={r.dueCount === 0} />
      </Card>
    </Screen>
  );
}
