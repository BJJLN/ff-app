import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppTheme = 'dark' | 'light';
export type DarkContrastMode = 'balanced' | 'comfort' | 'oled';

export interface DarkContrastMeta {
  id: DarkContrastMode;
  label: string;
  shortLabel: string;
  description: string;
  metaThemeColor: string;
  previewBg: string;
  previewSurface: string;
  previewAccent: string;
  previewText: string;
}

export const DARK_CONTRAST_MODES: readonly DarkContrastMeta[] = [
  {
    id: 'balanced',
    label: 'رمادي فاخر',
    shortLabel: 'رمادي فاخر',
    description: 'سواد مطفي مع درجات الجرافيت والرمادي الفضي لراحة بصرية متوازنة ليلاً',
    metaThemeColor: '#0B0B0D',
    previewBg: '#0B0B0D',
    previewSurface: '#151518',
    previewAccent: '#C4C4CC',
    previewText: '#E8E8EC',
  },
  {
    id: 'comfort',
    label: 'فحمي هادئ',
    shortLabel: 'فحمي هادئ',
    description: 'درجات رمادي فحمي ناعمة وتباين مخفف يقلل إجهاد العين في السهر الطويل',
    metaThemeColor: '#111113',
    previewBg: '#111113',
    previewSurface: '#1B1B1F',
    previewAccent: '#A1A1AA',
    previewText: '#DFDFDE',
  },
  {
    id: 'oled',
    label: 'ليلي عميق',
    shortLabel: 'ليلي عميق',
    description: 'سواد أوبسيديان عميق وإضاءة خافتة جداً لغرف الظلام التام',
    metaThemeColor: '#050506',
    previewBg: '#050506',
    previewSurface: '#0F0F12',
    previewAccent: '#8E8E96',
    previewText: '#D2D2D8',
  },
];

const THEME_STORAGE_KEY = 'fff_theme';
const CONTRAST_STORAGE_KEY = 'fff_dark_contrast';
const VOICE_NIGHT_COMFORT_KEY = 'fff_voice_night_comfort';

function getInitialTheme(): AppTheme {
  return 'dark';
}

function getInitialDarkContrast(): DarkContrastMode {
  if (typeof window === 'undefined') return 'balanced';
  try {
    const saved = window.localStorage.getItem(CONTRAST_STORAGE_KEY);
    if (saved === 'balanced' || saved === 'comfort' || saved === 'oled') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'balanced';
}

function getInitialVoiceNightComfort(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(VOICE_NIGHT_COMFORT_KEY);
    if (saved === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

function applyAppearanceToDom(
  _theme: AppTheme,
  darkContrast: DarkContrastMode,
  voiceNightComfort: boolean
) {
  const root = document.documentElement;
  root.classList.add('dark');
  root.style.colorScheme = 'dark';
  root.dataset.theme = 'dark';
  root.dataset.darkContrast = darkContrast;
  root.dataset.voiceNightComfort = voiceNightComfort ? 'on' : 'off';

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const modeMeta =
      DARK_CONTRAST_MODES.find((m) => m.id === darkContrast) || DARK_CONTRAST_MODES[0];
    meta.setAttribute('content', modeMeta.metaThemeColor);
  }
}

function runWithSmoothTransition(applyFn: () => void) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    applyFn();
    return;
  }
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    applyFn();
    return;
  }

  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => unknown;
  };
  if (typeof docWithVT.startViewTransition === 'function') {
    try {
      docWithVT.startViewTransition(applyFn);
      return;
    } catch {
      // fallback to CSS transition class
    }
  }

  const root = document.documentElement;
  root.classList.add('theme-transitioning');
  applyFn();
  window.setTimeout(() => {
    root.classList.remove('theme-transitioning');
  }, 320);
}

interface ThemeContextValue {
  theme: AppTheme;
  isDark: boolean;
  darkContrast: DarkContrastMode;
  voiceNightComfort: boolean;
  setTheme: (next: AppTheme) => void;
  toggleTheme: () => void;
  setDarkContrast: (next: DarkContrastMode) => void;
  setVoiceNightComfort: (next: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  isDark: true,
  darkContrast: 'balanced',
  voiceNightComfort: true,
  setTheme: () => {},
  toggleTheme: () => {},
  setDarkContrast: () => {},
  setVoiceNightComfort: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme] = useState<AppTheme>(() => getInitialTheme());
  const [darkContrast, setDarkContrastState] = useState<DarkContrastMode>(() =>
    getInitialDarkContrast()
  );
  const [voiceNightComfort, setVoiceNightComfortState] = useState<boolean>(() =>
    getInitialVoiceNightComfort()
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } catch {
      // ignore storage restrictions
    }
    applyAppearanceToDom(theme, darkContrast, voiceNightComfort);
  }, [theme, darkContrast, voiceNightComfort]);

  const setTheme = useCallback(
    (_next: AppTheme) => {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
      } catch {
        // ignore storage restrictions
      }
      applyAppearanceToDom('dark', darkContrast, voiceNightComfort);
    },
    [darkContrast, voiceNightComfort]
  );

  const setDarkContrast = useCallback(
    (next: DarkContrastMode) => {
      setDarkContrastState((prev) => {
        if (prev === next) return prev;
        try {
          window.localStorage.setItem(CONTRAST_STORAGE_KEY, next);
        } catch {
          // ignore storage restrictions
        }
        runWithSmoothTransition(() =>
          applyAppearanceToDom('dark', next, voiceNightComfort)
        );
        return next;
      });
    },
    [voiceNightComfort]
  );

  const setVoiceNightComfort = useCallback(
    (next: boolean) => {
      setVoiceNightComfortState((prev) => {
        if (prev === next) return prev;
        try {
          window.localStorage.setItem(VOICE_NIGHT_COMFORT_KEY, next ? 'true' : 'false');
        } catch {
          // ignore storage restrictions
        }
        runWithSmoothTransition(() =>
          applyAppearanceToDom('dark', darkContrast, next)
        );
        return next;
      });
    },
    [darkContrast]
  );

  const toggleTheme = useCallback(() => {
    setTheme('dark');
  }, [setTheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        darkContrast,
        voiceNightComfort,
        setTheme,
        toggleTheme,
        setDarkContrast,
        setVoiceNightComfort,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
