'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Theme = 'system' | 'light' | 'dark';
export type FontFamily =
  | 'modern'
  | 'system'
  | 'arial'
  | 'times-new-roman'
  | 'inter'
  | 'manrope'
  | 'roboto'
  | 'lora'
  | 'merriweather'
  | 'dancing-script'
  | 'pacifico'
  | 'caveat'
  | 'patrick-hand'
  | 'oswald'
  | 'bebas-neue'
  | 'unifraktur-cook'
  | 'unifraktur-maguntia';
export type BodyFontFamily =
  | 'arial'
  | 'times-new-roman'
  | 'inter'
  | 'manrope'
  | 'roboto'
  | 'lora'
  | 'merriweather'
  | 'caveat'
  | 'patrick-hand'
  | 'system';

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  fontFamily: FontFamily;
  setFontFamily: (fontFamily: FontFamily) => void;
  bodyFontFamily: BodyFontFamily;
  setBodyFontFamily: (fontFamily: BodyFontFamily) => void;
  mobileMode: boolean;
  setMobileMode: (mobileMode: boolean) => void;
  error: string;
  fontError: string;
  bodyFontError: string;
  mobileModeError: string;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_STORAGE_KEY = 'gutema_theme';
const FONT_FAMILY_STORAGE_KEY = 'gutema_font_family';
const BODY_FONT_FAMILY_STORAGE_KEY = 'gutema_body_font_family';
const MOBILE_MODE_STORAGE_KEY = 'gutema_mobile_mode';

export function isTheme(value: unknown): value is Theme {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function isFontFamily(value: unknown): value is FontFamily {
  return value === 'modern' ||
    value === 'system' ||
    value === 'arial' ||
    value === 'times-new-roman' ||
    value === 'inter' ||
    value === 'manrope' ||
    value === 'roboto' ||
    value === 'lora' ||
    value === 'merriweather' ||
    value === 'dancing-script' ||
    value === 'pacifico' ||
    value === 'caveat' ||
    value === 'patrick-hand' ||
    value === 'oswald' ||
    value === 'bebas-neue' ||
    value === 'unifraktur-cook' ||
    value === 'unifraktur-maguntia';
}

export function isBodyFontFamily(value: unknown): value is BodyFontFamily {
  return value === 'arial' ||
    value === 'times-new-roman' ||
    value === 'inter' ||
    value === 'manrope' ||
    value === 'roboto' ||
    value === 'lora' ||
    value === 'merriweather' ||
    value === 'caveat' ||
    value === 'patrick-hand' ||
    value === 'system';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('system');
  const [fontFamily, setFontFamily] = useState<FontFamily>('modern');
  const [bodyFontFamily, setBodyFontFamily] = useState<BodyFontFamily>('inter');
  const [mobileMode, setMobileMode] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [fontFamilyReady, setFontFamilyReady] = useState(false);
  const [fontError, setFontError] = useState('');
  const [bodyFontFamilyReady, setBodyFontFamilyReady] = useState(false);
  const [bodyFontError, setBodyFontError] = useState('');
  const [mobileModeReady, setMobileModeReady] = useState(false);
  const [mobileModeError, setMobileModeError] = useState('');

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
    try {
      const savedBodyFontFamily = window.localStorage.getItem(BODY_FONT_FAMILY_STORAGE_KEY);
      if (savedBodyFontFamily !== null) {
        if (!isBodyFontFamily(savedBodyFontFamily)) throw new Error('Saved body font family preference is invalid.');
        setBodyFontFamily(savedBodyFontFamily);
      }
    } catch (cause) {
      setBodyFontError(cause instanceof Error ? cause.message : 'Could not load your body font family preference.');
    } finally {
      setBodyFontFamilyReady(true);
    }
  }, []);

  useEffect(() => {
    try {
      const savedMobileMode = window.localStorage.getItem(MOBILE_MODE_STORAGE_KEY);
      if (savedMobileMode !== null) {
        if (savedMobileMode !== 'true' && savedMobileMode !== 'false')
          throw new Error('Saved mobile mode preference is invalid.');
        setMobileMode(savedMobileMode === 'true');
      }
    } catch (cause) {
      setMobileModeError(cause instanceof Error ? cause.message : 'Could not load your mobile mode preference.');
    } finally {
      setMobileModeReady(true);
    }
  }, []);

  useEffect(() => {
    try {
      const savedFontFamily = window.localStorage.getItem(FONT_FAMILY_STORAGE_KEY);
      if (savedFontFamily !== null) {
        if (!isFontFamily(savedFontFamily)) throw new Error('Saved font family preference is invalid.');
        setFontFamily(savedFontFamily);
      }
    } catch (cause) {
      setFontError(cause instanceof Error ? cause.message : 'Could not load your font family preference.');
    } finally {
      setFontFamilyReady(true);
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

  useEffect(() => {
    if (!fontFamilyReady) return;

    document.documentElement.setAttribute('data-font-family', fontFamily);

    try {
      window.localStorage.setItem(FONT_FAMILY_STORAGE_KEY, fontFamily);
    } catch (cause) {
      setFontError(cause instanceof Error ? cause.message : 'Could not save your font family preference.');
    }
  }, [fontFamily, fontFamilyReady]);

  useEffect(() => {
    if (!bodyFontFamilyReady) return;

    document.documentElement.setAttribute('data-body-font-family', bodyFontFamily);

    try {
      window.localStorage.setItem(BODY_FONT_FAMILY_STORAGE_KEY, bodyFontFamily);
    } catch (cause) {
      setBodyFontError(cause instanceof Error ? cause.message : 'Could not save your body font family preference.');
    }
  }, [bodyFontFamily, bodyFontFamilyReady]);

  useEffect(() => {
    if (!mobileModeReady) return;

    if (mobileMode) document.documentElement.setAttribute('data-mobile-mode', 'true');
    else document.documentElement.removeAttribute('data-mobile-mode');

    try {
      window.localStorage.setItem(MOBILE_MODE_STORAGE_KEY, String(mobileMode));
    } catch (cause) {
      setMobileModeError(cause instanceof Error ? cause.message : 'Could not save your mobile mode preference.');
    }
  }, [mobileMode, mobileModeReady]);

  return (
    <ThemeContext.Provider value={{
      theme,
      setTheme,
      fontFamily,
      setFontFamily,
      bodyFontFamily,
      setBodyFontFamily,
      mobileMode,
      setMobileMode,
      error,
      fontError,
      bodyFontError,
      mobileModeError,
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider.');
  return context;
}
