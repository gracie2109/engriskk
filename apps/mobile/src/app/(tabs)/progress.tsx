import { View } from 'react-native';
import { PercentBar, ScoreBars } from '../../features/progress/Bars';
import { Heatmap } from '../../features/progress/Heatmap';
import { useProgress } from '../../features/progress/useProgress';
import { Card, Screen, StatCard, Text } from '../../ui';

export default function ProgressScreen() {
  const p = useProgress();
  return (
    <Screen>
      <Text variant="h1">Tiến độ</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <StatCard label="Chuỗi ngày" value={p.streak} />
        <StatCard label="Điểm XP" value={p.xp} />
        <StatCard label="Câu đã làm" value={p.answered} />
      </View>
      <Card>
        <Text variant="h2">13 tuần gần nhất</Text>
        <Heatmap columns={p.columns} />
      </Card>
      <Card>
        <Text variant="h2">Độ chính xác theo phần</Text>
        {p.parts.map((x) => (
          <View key={x.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text variant="small" style={{ width: 56 }}>{x.label}</Text>
            <PercentBar pct={x.pct} />
            <Text variant="small" style={{ width: 80, textAlign: 'right' }}>{x.pct === null ? 'chưa làm' : `${x.pct}% (${x.ok}/${x.n})`}</Text>
          </View>
        ))}
        <Text variant="small" muted>
          {p.band ? `Ước lượng TOEIC: khoảng ${p.band[0]}–${p.band[1]} (chỉ để tham khảo).` : 'Làm ít nhất 10 câu để có ước lượng điểm.'}
        </Text>
      </Card>
      <Card>
        <Text variant="h2">Chủ đề hay sai</Text>
        {p.wrongTopics.length === 0 ? <Text muted>Chưa có câu sai nào.</Text> : p.wrongTopics.map(([t, n]) => (
          <View key={t} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text>{t}</Text><Text muted>{n} lần</Text>
          </View>
        ))}
      </Card>
      <Card>
        <Text variant="h2">Điểm thi thử</Text>
        {p.mocks.length === 0 ? <Text muted>Chưa có bài thi thử.</Text> : <ScoreBars items={p.mocks} />}
      </Card>
    </Screen>
  );
}
