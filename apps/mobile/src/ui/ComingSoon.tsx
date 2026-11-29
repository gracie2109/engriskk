import { Card } from './Card';
import { Screen } from './Screen';
import { Text } from './Text';

export const ComingSoon = ({ title }: { title: string }) => (
  <Screen>
    <Text variant="h1">{title}</Text>
    <Card>
      <Text variant="h2">Sắp có</Text>
      <Text muted>Màn này đang được xây dựng. Trong lúc chờ, bạn vẫn dùng được bản web tĩnh cũ.</Text>
    </Card>
  </Screen>
);
