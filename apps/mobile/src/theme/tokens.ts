import { Platform } from 'react-native';

export const COLORS = {
  background: '#FAF8F3',
  surface: '#F4F1EA',
  surfaceElevated: '#FFFFFF',
  forest: '#1C4D3A',
  forestPressed: '#14382A',
  sage: '#5D7469',
  sageLight: '#E7EFEA',
  ink: '#1A2420',
  inkSecondary: '#4E5B55',
  inkMuted: '#7E8A84',
  border: '#E4E0D6',
  white: '#FFFFFF',
} as const;

export const FONTS = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'serif',
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'sans-serif',
  }),
} as const;
