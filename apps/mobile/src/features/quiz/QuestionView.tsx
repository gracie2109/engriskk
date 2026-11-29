import { View } from 'react-native';
import { Button, Card, Pill, QuizOption, Text } from '../../ui';
import type { useQuiz } from './useQuiz';

type Q = ReturnType<typeof useQuiz>;
const LETTERS = ['A', 'B', 'C', 'D'];

export const QuestionView = ({ z }: { z: Q }) => {
  const q = z.q;
  if (!q) return <Text>Không có câu hỏi.</Text>;
  const ctx = q.context;
  return (
    <View style={{ gap: 12 }}>
      {ctx?.audio ? (
        <Card>
          <Text muted>{q.part === 'p2' ? 'Nghe câu hỏi rồi chọn câu trả lời phù hợp.' : 'Nghe đoạn hội thoại rồi trả lời.'}</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button label="▶ Nghe" variant="primary" onPress={() => z.play(false)} />
            <Button label="Nghe chậm" onPress={() => z.play(true)} />
          </View>
          {z.revealed ? <Text variant="small" muted>{ctx.audio.join('\n')}</Text> : null}
        </Card>
      ) : null}
      {ctx?.text ? (
        <Card>
          {ctx.title ? <Pill label={ctx.title} /> : null}
          <Text>{ctx.text}</Text>
        </Card>
      ) : null}
      <Card>
        {q.part === 'p2' ? null : <Text variant="h2">{q.stem}</Text>}
        {z.order.map((orig, k) => {
          const state = z.revealed
            ? k === z.answerIndex ? 'correct' : z.picked === k ? 'wrong' : 'idle'
            : z.picked === k ? 'selected' : 'idle';
          return <QuizOption key={orig} letter={LETTERS[k] ?? String(k + 1)} label={q.options[orig] ?? ''} state={state} onPress={() => z.pick(k)} disabled={z.revealed && z.instant} />;
        })}
        {z.revealed && z.instant ? <Text variant="small" muted>{q.explanation}</Text> : null}
      </Card>
    </View>
  );
};
