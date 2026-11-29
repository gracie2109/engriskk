import { View } from 'react-native';
import { Button, Card, Pill, Text } from '../../ui';
import type { QuizResult } from './useQuiz';

const LETTERS = ['A', 'B', 'C', 'D'];

export const ResultView = ({ r, onBack }: { r: QuizResult; onBack: () => void }) => (
  <View style={{ gap: 12 }}>
    <Card>
      <Pill label="Hoàn thành" tone="good" />
      <Text variant="h1">{r.ok}/{r.n} câu đúng</Text>
      {r.est ? <Text muted>Ước lượng điểm TOEIC: {r.est[0]}–{r.est[1]} (chỉ là ước lượng từ bài ngắn).</Text> : null}
      {r.wrong.length > 0 ? <Text variant="small" muted>Câu sai đã được thêm vào danh sách ôn.</Text> : <Text variant="small" muted>Không có câu sai.</Text>}
      <Button label="Xong" variant="primary" onPress={onBack} />
    </Card>
    {r.wrong.map((w) => (
      <Card key={w.q.id}>
        <Text variant="h2">{w.q.part === 'p2' ? (w.q.context?.audio?.[0] ?? w.q.stem) : w.q.stem}</Text>
        <Text>Bạn chọn: {w.picked === null ? '(bỏ trống)' : `${LETTERS[w.picked]}. ${w.q.options[w.order[w.picked] ?? 0]}`}</Text>
        <Text>Đáp án: {LETTERS[w.answerIndex]}. {w.q.options[w.q.answer]}</Text>
        <Text variant="small" muted>{w.q.explanation}</Text>
      </Card>
    ))}
  </View>
);
