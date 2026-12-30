import React, { createContext, useContext, useEffect, useState } from 'react';

export type SurfaceTheme = 'alabaster' | 'paper' | 'sakura' | 'midnight';
export type AccentScheme = 'indigo' | 'emerald' | 'rose' | 'violet' | 'amber';

export interface ThemeOption<T extends string> {
  id: T;
  label: string;
  description: string;
  swatch: string;
  ring: string;
}

export const SURFACE_THEMES: ThemeOption<SurfaceTheme>[] = [
  {
    id: 'alabaster',
    label: 'Bright Alabaster',
    description: 'Default airy light-novel canvas',
    swatch: '#FAF9F6',
    ring: '#CBD5E1',
  },
  {
    id: 'paper',
    label: 'Warm Parchment',
    description: 'Soft ivory cream for long reading',
    swatch: '#F5EFE2',
    ring: '#D6C7A9',
  },
  {
    id: 'sakura',
    label: 'Sakura Daylight',
    description: 'Subtle blossom-tinted brightness',
    swatch: '#FDF4F8',
    ring: '#F5C2D7',
  },
  {
    id: 'midnight',
    label: 'Midnight Novel',
    description: 'Deep slate dark mode for night play',
    swatch: '#0F172A',
    ring: '#334155',
  },
];

export const ACCENT_SCHEMES: ThemeOption<AccentScheme>[] = [
  {
    id: 'indigo',
    label: 'Indigo & Sky',
    description: 'Crisp classic ArcKeeper palette',
    swatch: '#4F46E5',
    ring: '#818CF8',
  },
  {
    id: 'violet',
    label: 'Astral Violet',
    description: 'Mystic arcane amethyst tones',
    swatch: '#7C3AED',
    ring: '#A78BFA',
  },
  {
    id: 'emerald',
    label: 'Verdant Emerald',
    description: 'Fresh forest & teal clarity',
    swatch: '#059669',
    ring: '#34D399',
  },
  {
    id: 'rose',
    label: 'Crimson Sakura',
    description: 'Vibrant anime blossom coral',
    swatch: '#E11D48',
    ring: '#FB7185',
  },
  {
    id: 'amber',
    label: 'Gilded Dawn',
    description: 'Warm sunlit sovereign gold',
    swatch: '#D97706',
    ring: '#FBBF24',
  },
];

interface ThemeContextValue {
  surface: SurfaceTheme;
  accent: AccentScheme;
  setSurface: (surface: SurfaceTheme) => void;
  setAccent: (accent: AccentScheme) => void;
  resetTheme: () => void;
}

const STORAGE_KEY = 'arckeeper_theme_v1';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadInitialTheme(): { surface: SurfaceTheme; accent: AccentScheme } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{ surface: SurfaceTheme; accent: AccentScheme }>;
      const validSurface = SURFACE_THEMES.some((t) => t.id === parsed.surface)
        ? (parsed.surface as SurfaceTheme)
        : 'alabaster';
      const validAccent = ACCENT_SCHEMES.some((a) => a.id === parsed.accent)
        ? (parsed.accent as AccentScheme)
        : 'indigo';
      return { surface: validSurface, accent: validAccent };
    }
  } catch {
    // ignore storage errors
  }
  return { surface: 'alabaster', accent: 'indigo' };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [surface, setSurfaceState] = useState<SurfaceTheme>(() => loadInitialTheme().surface);
  const [accent, setAccentState] = useState<AccentScheme>(() => loadInitialTheme().accent);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = surface;
    root.dataset.accent = accent;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ surface, accent }));
    } catch {
      // ignore
    }
  }, [surface, accent]);

  const setSurface = (next: SurfaceTheme) => setSurfaceState(next);
  const setAccent = (next: AccentScheme) => setAccentState(next);
  const resetTheme = () => {
    setSurfaceState('alabaster');
    setAccentState('indigo');
  };

  return (
    <ThemeContext.Provider value={{ surface, accent, setSurface, setAccent, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
