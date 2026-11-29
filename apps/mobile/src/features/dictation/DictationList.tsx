import { Pressable, View } from 'react-native';
import type { DictationItem } from '@lt90/core';
import { Card, Pill, Text } from '../../ui';

type Props = { items: DictationItem[]; best: Record<string, { acc: number }>; onOpen: (i: number) => void };

export const DictationList = ({ items, best, onOpen }: Props) => (
  <View style={{ gap: 8 }}>
    {items.map((it, i) => {
      const acc = best[it.id]?.acc;
      return (
        <Pressable key={it.id} accessibilityRole="button" accessibilityLabel={`Câu ${i + 1}`} onPress={() => onOpen(i)}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <Pill label={it.level} />
            <Text style={{ flex: 1 }}>Câu {i + 1}</Text>
            {acc === undefined ? <Text variant="small" muted>Chưa làm</Text> : <Pill label={`${acc}%`} tone={acc >= 80 ? 'good' : 'amber'} />}
          </Card>
        </Pressable>
      );
    })}
  </View>
);
