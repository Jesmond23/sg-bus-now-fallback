
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext(null);
// mode: 'light' | 'dark' | 'system'
export function ThemeProvider({ children }) {
  const system = useColorScheme(); // 'light' | 'dark'
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState('system');

  // hydrate once
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('themeMode');
        if (saved === 'light' || saved === 'dark' || saved === 'system') setMode(saved);
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  // compute actual
  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');

  const setThemeMode = async (next) => {
    setMode(next);                      // optimistic (prevents “flip back”)
    await AsyncStorage.setItem('themeMode', next);
  };

  const value = useMemo(() => ({ mode, isDark, setThemeMode }), [mode, isDark]);

  if (!hydrated) return null; // or a tiny Splash to avoid flicker
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
export default ThemeProvider;
