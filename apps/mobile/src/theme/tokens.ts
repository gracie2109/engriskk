/** Colors from the "Lộ Trình 90" design system (same values as the static web v1). */
export type Colors = {
  bg: string; surface: string; surface2: string; fg: string; muted: string; line: string;
  primary: string; primaryFg: string; primarySoft: string;
  amber: string; amberSoft: string; good: string; goodSoft: string; bad: string; badSoft: string;
};

export const light: Colors = {
  bg: '#f6f8fb', surface: '#ffffff', surface2: '#eef3f6', fg: '#0f1f2b', muted: '#587080', line: '#dde5ec',
  primary: '#0f6b72', primaryFg: '#ffffff', primarySoft: '#d9eef0',
  amber: '#b45309', amberSoft: '#fdf0d9', good: '#0b7a55', goodSoft: '#d8f3e7', bad: '#b42318', badSoft: '#fde3e0',
};

export const dark: Colors = {
  bg: '#0c161d', surface: '#142330', surface2: '#1b2f3e', fg: '#e8f1f6', muted: '#93aab9', line: '#25394a',
  primary: '#5cc4cb', primaryFg: '#06262a', primarySoft: '#143c42',
  amber: '#f5b14a', amberSoft: '#3a2b10', good: '#47d6a0', goodSoft: '#103a2c', bad: '#ff8a7e', badSoft: '#40201d',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const font = {
  regular: 'BeVietnamPro_400Regular',
  semi: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
  extra: 'BeVietnamPro_800ExtraBold',
} as const;

export const MIN_TOUCH = 44;
