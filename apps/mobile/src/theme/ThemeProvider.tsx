import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import type { ThemeChoice } from '@lt90/core';
import { dark, light, type Colors } from './tokens';

type Theme = { colors: Colors; isDark: boolean };
const ThemeContext = createContext<Theme>({ colors: light, isDark: false });

export const AppThemeProvider = ({ choice, children }: { choice: ThemeChoice; children: ReactNode }) => {
  const system = useColorScheme();
  const isDark = choice === 'auto' ? system === 'dark' : choice === 'dark';
  const value = useMemo(() => ({ colors: isDark ? dark : light, isDark }), [isDark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): Theme => useContext(ThemeContext);
