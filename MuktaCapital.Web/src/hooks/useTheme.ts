// src/hooks/useTheme.ts   (ya jahan tumhare baaki hooks/store hain)
// Light/Dark theme: choice localStorage mein yaad rehti hai. Pehli baar device ki setting se shuru hota hai.
import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'mc_theme';

const getInitialTheme = (): Theme => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* localStorage band ho to chup-chap aage badho */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark'); // Tailwind ke dark: classes isi se chalte hain
  root.style.colorScheme = theme; // scrollbar, form controls bhi theme ke rang mein
};

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  return { theme, isDark: theme === 'dark', toggle, setTheme };
}