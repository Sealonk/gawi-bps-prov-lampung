import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getGlobalTheme } from '../services/themeService';

export const THEME_COLOR_OPTIONS = [
  {
    id: 'orange',
    name: 'Oranye GAWI',
    subtitle: 'Default BPS',
    badge: 'Default',
    primaryColor: '#f27f0d',
    hoverColor: '#d9700a',
    lightColor: '#fff7ed',
    accentColor: '#ea580c',
    description: 'Warna hangat dan energik khas GAWI yang mencerminkan semangat kolaborasi dan inovasi.',
    swatches: ['#f27f0d', '#ea580c', '#fff7ed']
  },
  {
    id: 'blue',
    name: 'Biru Samudera',
    subtitle: 'Klasik BPS',
    badge: 'Populer',
    primaryColor: '#1d68cd',
    hoverColor: '#1653a7',
    lightColor: '#eff6ff',
    accentColor: '#1e40af',
    description: 'Warna resmi identitas BPS yang elegan, profesional, berwibawa, dan menyejukkan mata.',
    swatches: ['#1d68cd', '#1e40af', '#eff6ff']
  },
  {
    id: 'emerald',
    name: 'Hijau Zamrud',
    subtitle: 'Segar & Harmonis',
    badge: 'Teduh',
    primaryColor: '#059669',
    hoverColor: '#047857',
    lightColor: '#ecfdf5',
    accentColor: '#047857',
    description: 'Nuansa alam yang memberikan ketenangan visual, stabilitas, dan kenyamanan mata saat bekerja lama.',
    swatches: ['#059669', '#047857', '#ecfdf5']
  },
  {
    id: 'indigo',
    name: 'Indigo Modern',
    subtitle: 'Eksekutif & Futuristik',
    badge: 'Modern',
    primaryColor: '#4f46e5',
    hoverColor: '#4338ca',
    lightColor: '#eef2ff',
    accentColor: '#3730a3',
    description: 'Kombinasi modern berkelas digital untuk tampilan aplikasi yang cerdas dan premium.',
    swatches: ['#4f46e5', '#4338ca', '#eef2ff']
  },
  {
    id: 'violet',
    name: 'Ungu Royal',
    subtitle: 'Mewah & Kreatif',
    badge: 'Elegan',
    primaryColor: '#7c3aed',
    hoverColor: '#6d28d9',
    lightColor: '#f5f3ff',
    accentColor: '#5b21b6',
    description: 'Warna khas eksklusif dengan karakter kuat, mewah, dan menonjolkan kreativitas tim.',
    swatches: ['#7c3aed', '#6d28d9', '#f5f3ff']
  },
  {
    id: 'teal',
    name: 'Teal Bahari',
    subtitle: 'Presisi & Fokus',
    badge: 'Fokus',
    primaryColor: '#0d9488',
    hoverColor: '#0f766e',
    lightColor: '#f0fdfa',
    accentColor: '#115e59',
    description: 'Perpaduan biru-hijau seimbang yang memberi kesan analitis, stabil, dan presisi.',
    swatches: ['#0d9488', '#0f766e', '#f0fdfa']
  },
  {
    id: 'rose',
    name: 'Merah Mawar',
    subtitle: 'Berani & Dinamis',
    badge: 'Dinamis',
    primaryColor: '#e11d48',
    hoverColor: '#be123c',
    lightColor: '#fff1f2',
    accentColor: '#9f1239',
    description: 'Warna dinamis dan bersemangat tinggi yang memberikan kontras visual tajam dan tegas.',
    swatches: ['#e11d48', '#be123c', '#fff1f2']
  },
  {
    id: 'cyan',
    name: 'Sian Cakrawala',
    subtitle: 'Cerah & Lapang',
    badge: 'Cerah',
    primaryColor: '#0284c7',
    hoverColor: '#0369a1',
    lightColor: '#f0f9ff',
    accentColor: '#075985',
    description: 'Warna biru langit cerah yang memberikan kesan lapang, optimis, modern, dan jernih.',
    swatches: ['#0284c7', '#0369a1', '#f0f9ff']
  }
];

export const THEME_MODE_OPTIONS = [
  {
    id: 'light',
    name: 'Mode Terang',
    icon: 'light_mode',
    desc: 'Tampilan bersih dengan kontras optimal untuk bekerja di ruangan terang'
  },
  {
    id: 'dark',
    name: 'Mode Gelap',
    icon: 'dark_mode',
    desc: 'Latar gelap ramah mata yang mengurangi silau cahaya dan hemat energi'
  },
  {
    id: 'system',
    name: 'Otomatis (Sistem)',
    icon: 'settings_brightness',
    desc: 'Menyesuaikan mode secara otomatis dengan preferensi tema sistem operasi Anda'
  }
];

export const SIDEBAR_STYLE_OPTIONS = [
  {
    id: 'slate',
    name: 'Deep Slate',
    badge: 'Default',
    bg: '#0f172a',
    border: '#1e293b',
    desc: 'Nuansa gelap keabuan premium dengan kontras halus dan aksen warna aktif'
  },
  {
    id: 'midnight',
    name: 'Midnight Navy',
    badge: 'Biru Malam',
    bg: '#0b1329',
    border: '#172554',
    desc: 'Nuansa biru malam pekat berkarakter formal dan berwibawa'
  },
  {
    id: 'zinc',
    name: 'Charcoal Black',
    badge: 'Hitam Pekat',
    bg: '#121316',
    border: '#27272a',
    desc: 'Nuansa hitam pekat minimalis dengan kontras tajam ala antarmuka developer'
  }
];

const ThemeContext = createContext({
  colorTheme: 'orange',
  setColorTheme: () => {},
  mode: 'light',
  setMode: () => {},
  sidebarStyle: 'slate',
  setSidebarStyle: () => {},
  resetToDefault: () => {},
  refreshGlobalTheme: () => Promise.resolve(),
  currentColorConfig: THEME_COLOR_OPTIONS[0],
  currentModeConfig: THEME_MODE_OPTIONS[0],
  currentSidebarConfig: SIDEBAR_STYLE_OPTIONS[0]
});

export const ThemeProvider = ({ children }) => {
  const [colorTheme, setColorThemeState] = useState(() => {
    return localStorage.getItem('gawi_theme_color') || 'orange';
  });

  const [mode, setModeState] = useState(() => {
    return localStorage.getItem('gawi_theme_mode') || 'light';
  });

  const [sidebarStyle, setSidebarStyleState] = useState(() => {
    return localStorage.getItem('gawi_sidebar_style') || 'slate';
  });

  const [isThemeLoaded, setIsThemeLoaded] = useState(false);

  // Sync active global theme from backend on load
  const refreshGlobalTheme = useCallback(async () => {
    try {
      const globalTheme = await getGlobalTheme();
      if (globalTheme) {
        if (globalTheme.color_theme) {
          setColorThemeState(globalTheme.color_theme);
          localStorage.setItem('gawi_theme_color', globalTheme.color_theme);
        }
        if (globalTheme.mode) {
          setModeState(globalTheme.mode);
          localStorage.setItem('gawi_theme_mode', globalTheme.mode);
        }
        if (globalTheme.sidebar_style) {
          setSidebarStyleState(globalTheme.sidebar_style);
          localStorage.setItem('gawi_sidebar_style', globalTheme.sidebar_style);
        }
      }
      setIsThemeLoaded(true);
      return globalTheme;
    } catch (err) {
      console.error('Failed to load global theme:', err);
      setIsThemeLoaded(true);
      return null;
    }
  }, []);

  useEffect(() => {
    refreshGlobalTheme();
  }, [refreshGlobalTheme]);

  // Apply color theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorTheme);
    localStorage.setItem('gawi_theme_color', colorTheme);
  }, [colorTheme]);

  // Apply sidebar style to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-sidebar', sidebarStyle);
    localStorage.setItem('gawi_sidebar_style', sidebarStyle);
  }, [sidebarStyle]);

  // Apply dark mode class to <html>
  useEffect(() => {
    const root = document.documentElement;

    const applyDarkMode = (isDark) => {
      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    if (mode === 'dark') {
      applyDarkMode(true);
    } else if (mode === 'light') {
      applyDarkMode(false);
    } else if (mode === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      applyDarkMode(mediaQuery.matches);

      const handleChange = (e) => {
        applyDarkMode(e.matches);
      };

      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    localStorage.setItem('gawi_theme_mode', mode);
  }, [mode]);

  const setColorTheme = (themeId) => {
    setColorThemeState(themeId);
  };

  const setMode = (modeId) => {
    setModeState(modeId);
  };

  const setSidebarStyle = (styleId) => {
    setSidebarStyleState(styleId);
  };

  const resetToDefault = () => {
    setColorThemeState('orange');
    setModeState('light');
    setSidebarStyleState('slate');
  };

  const currentColorConfig = THEME_COLOR_OPTIONS.find(c => c.id === colorTheme) || THEME_COLOR_OPTIONS[0];
  const currentModeConfig = THEME_MODE_OPTIONS.find(m => m.id === mode) || THEME_MODE_OPTIONS[0];
  const currentSidebarConfig = SIDEBAR_STYLE_OPTIONS.find(s => s.id === sidebarStyle) || SIDEBAR_STYLE_OPTIONS[0];

  return (
    <ThemeContext.Provider
      value={{
        colorTheme,
        setColorTheme,
        mode,
        setMode,
        sidebarStyle,
        setSidebarStyle,
        resetToDefault,
        refreshGlobalTheme,
        isThemeLoaded,
        currentColorConfig,
        currentModeConfig,
        currentSidebarConfig
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
