import { Redirect, useRouter } from 'expo-router';
import { View } from 'react-native';
import { QuestionView } from '../features/quiz/QuestionView';
import { ResultView } from '../features/quiz/ResultView';
import { getQuiz, type QuizConfig } from '../features/quiz/session';
import { useQuiz } from '../features/quiz/useQuiz';
import { Button, Pill, Screen, Text } from '../ui';

const QuizBody = ({ config }: { config: QuizConfig }) => {
  const router = useRouter();
  const z = useQuiz(config);
  const back = () => router.replace(config.backHref as never);
  if (z.total === 0) {
    return (
      <Screen>
        <Text variant="h1">{config.title}</Text>
        <Text muted>Chưa có câu hỏi nào.</Text>
        <Button label="Quay lại" onPress={back} />
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button label="‹ Thoát" onPress={back} />
        <Pill label={z.result ? 'Kết quả' : `Câu ${z.index + 1}/${z.total}`} />
      </View>
      <Text variant="h1">{config.title}</Text>
      {z.result ? (
        <ResultView r={z.result} onBack={back} />
      ) : (
        <>
          <QuestionView z={z} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button label="‹ Trước" onPress={() => z.go(-1)} disabled={z.index === 0} /></View>
            <View style={{ flex: 1 }}>
              {z.last ? (
                <Button label="Nộp bài" variant="primary" onPress={z.finish} disabled={!z.canFinish} />
              ) : (
                <Button label="Sau ›" variant="primary" onPress={() => z.go(1)} disabled={z.instant && z.picked === null} />
              )}
            </View>
          </View>
          {!z.instant ? <Text variant="small" muted>Đáp án chỉ hiện sau khi nộp bài. Đã trả lời {z.answered}/{z.total}.</Text> : null}
        </>
      )}
    </Screen>
  );
};

export default function QuizScreen() {
  const config = getQuiz();
  if (!config) return <Redirect href="/practice" />;
  return <QuizBody config={config} />;
}
