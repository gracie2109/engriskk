import { Redirect, Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';
import { useAppState } from '../../state/AppProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { font } from '../../theme/tokens';

const TabIcon = ({ glyph, color }: { glyph: string; color: ColorValue }) => (
  <Text style={{ color, fontSize: 20 }}>{glyph}</Text>
);
const icon = (glyph: string) =>
  function renderIcon({ color }: { color: ColorValue }) {
    return <TabIcon glyph={glyph} color={color} />;
  };

export default function TabsLayout() {
  const hasProfile = useAppState((s) => s.profile !== null);
  const { colors } = useTheme();
  if (!hasProfile) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarLabelStyle: { fontFamily: font.semi, fontSize: 11 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Hôm nay', tabBarIcon: icon('⌂') }} />
      <Tabs.Screen name="path" options={{ title: 'Lộ trình', tabBarIcon: icon('☰') }} />
      <Tabs.Screen name="practice" options={{ title: 'Luyện', tabBarIcon: icon('✎') }} />
      <Tabs.Screen name="review" options={{ title: 'Ôn câu sai', tabBarIcon: icon('↻') }} />
      <Tabs.Screen name="progress" options={{ title: 'Tiến độ', tabBarIcon: icon('▤') }} />
    </Tabs>
  );
}
