import React, { createContext, useContext, useMemo, useState } from 'react';
import { DARK_COLORS, LIGHT_COLORS, type AtlasColors } from '../ui/atlasTheme';

type ThemeContextType = {
  isDark: boolean;
  colors: AtlasColors;
  toggleTheme: () => void;
  isFocusMode: boolean;
  toggleFocusMode: () => void;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(true);
  const [isFocusMode, setIsFocusMode] = useState(false);

  const value = useMemo(
    () => ({
      isDark,
      colors: isDark ? DARK_COLORS : LIGHT_COLORS,
      toggleTheme: () => setIsDark((d) => !d),
      isFocusMode,
      toggleFocusMode: () => setIsFocusMode((f) => !f),
    }),
    [isDark, isFocusMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
