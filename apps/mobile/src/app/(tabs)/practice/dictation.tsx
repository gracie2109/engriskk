import { useDictation } from '../../../features/dictation/useDictation';
import { DictationItemView } from '../../../features/dictation/DictationItemView';
import { DictationList } from '../../../features/dictation/DictationList';
import { Card, Screen, Text } from '../../../ui';

export default function DictationScreen() {
  const d = useDictation();
  return (
    <Screen>
      {d.item ? (
        <DictationItemView d={d} />
      ) : (
        <>
          <Text variant="h1">Nghe chép chính tả</Text>
          <Card>
            <Text muted>Máy đọc từng câu bằng giọng tiếng Anh có sẵn trên thiết bị. Gõ lại câu nghe được, app chấm theo từng từ.</Text>
          </Card>
          <DictationList items={d.items} best={d.best} onOpen={d.open} />
        </>
      )}
    </Screen>
  );
}
