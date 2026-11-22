'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Theme = 'system' | 'light' | 'dark';

type ThemeContextValue = { theme: Theme; setTheme: (theme: Theme) => void; error: string };
const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_STORAGE_KEY = 'gutema_theme';

export function isTheme(value: unknown): value is Theme {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('system');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme !== null) {
        if (!isTheme(savedTheme)) throw new Error('Saved theme preference is invalid.');
        setTheme(savedTheme);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load your theme preference.');
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (theme === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your theme preference.');
    }
  }, [ready, theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, error }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider.');
  return context;
}
