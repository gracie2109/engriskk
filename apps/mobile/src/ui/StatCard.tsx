import { View } from 'react-native';
import { Card } from './Card';
import { Text } from './Text';

export const StatCard = ({ label, value, color }: { label: string; value: string | number; color?: string }) => (
  <Card style={{ flex: 1, minWidth: 100, padding: 12, gap: 2 }}>
    <Text variant="small" muted>{label}</Text>
    <View>
      <Text variant="h1" style={color ? { color } : undefined}>{String(value)}</Text>
    </View>
  </Card>
);
