import React, { createContext, useContext, useMemo } from 'react';
import { darkColors, lightColors, ThemeMode, spacing, radius, typography, durations, components } from './tokens';

// Hardcoded to dark for now — TODO(next session): replace with useColorScheme() or persisted user setting
const FIXED_MODE: ThemeMode = 'dark';

export interface ThemeContextValue {
  mode: ThemeMode;
  colors: typeof darkColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  durations: typeof durations;
  components: typeof components;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const value = useMemo<ThemeContextValue>(() => ({
    mode: FIXED_MODE,
    colors: FIXED_MODE === 'dark' ? darkColors : lightColors,
    spacing,
    radius,
    typography,
    durations,
    components,
  }), []);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
