export type ThemeMode = 'light' | 'dark';

export interface SemanticColors {
  // Surfaces
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textHint: string;

  // Brand
  lime: string;

  // Semantic
  success: string;
  error: string;
  warning: string;
}

export const lightColors: SemanticColors = {
  // Surfaces — light mode (today's existing values)
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  border: '#E8E8E8',

  // Text — light mode
  textPrimary: '#1F1F1F',
  textSecondary: '#555555',
  textTertiary: '#999999',
  textHint: '#BBBBBB',

  // Brand — constant across modes
  lime: '#A4FF00',

  // Semantic — light mode
  success: '#00C896',
  error: '#FF4747',
  warning: '#FFB800',
};

export const darkColors: SemanticColors = {
  // Surfaces — dark mode (new)
  background: '#1F1F1F',
  surface: '#2A2A2A',
  surfaceElevated: '#333333',
  border: '#3D3D3D',

  // Text — dark mode
  textPrimary: '#F5F5F5',
  textSecondary: '#B0B0B0',
  textTertiary: '#8A8A8A',
  textHint: '#6E6E6E',

  // Brand — constant across modes
  lime: '#A4FF00',

  // Semantic — dark mode
  success: '#00E0A8',
  error: '#FF6B6B',
  warning: '#FFC933',
};

// Temporary backward-compat aliases for migration (delete once no references remain)
export const colors = darkColors;

export const spacing = {
  2: 2,
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  20: 20,
  24: 24,
  28: 28,
  32: 32,
} as const;

export const radius = {
  small: 8,
  medium: 12,
  large: 16,
  xLarge: 20,
  max: 24,
} as const;

export const typography = {
  fontFamily: 'Poppins',
  sizes: {
    display: 32,
    h1: 26,
    h2: 22,
    h3: 18,
    h4: 16,
    h5: 14,
    body: 15,
    caption: 12,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },
} as const;

export const durations = {
  fast: 150,
  base: 300,
  slow: 500,
  verySlow: 800,
} as const;

export const components = {
  button: {
    height: 56,
    radius: 16,
  },
  input: {
    height: 56,
    radius: 12,
    focusBorderWidth: 2,
  },
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  typography,
  durations,
  components,
};
