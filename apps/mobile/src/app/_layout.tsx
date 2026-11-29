import {
  BeVietnamPro_400Regular, BeVietnamPro_600SemiBold, BeVietnamPro_700Bold, BeVietnamPro_800ExtraBold, useFonts,
} from '@expo-google-fonts/be-vietnam-pro';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { AppProvider, useAppState } from '../state/AppProvider';
import { SyncProvider } from '../state/SyncProvider';
import { AppThemeProvider, useTheme } from '../theme/ThemeProvider';

const Shell = () => {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
};

const Themed = () => {
  const choice = useAppState((s) => s.theme);
  return (
    <AppThemeProvider choice={choice}>
      <Shell />
    </AppThemeProvider>
  );
};

export default function RootLayout() {
  const [loaded, error] = useFonts({ BeVietnamPro_400Regular, BeVietnamPro_600SemiBold, BeVietnamPro_700Bold, BeVietnamPro_800ExtraBold });
  const spinner = (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator accessibilityLabel="Đang tải" />
    </View>
  );
  if (!loaded && !error) return spinner;
  return (
    <AppProvider fallback={spinner}>
      <SyncProvider>
        <Themed />
      </SyncProvider>
    </AppProvider>
  );
}
