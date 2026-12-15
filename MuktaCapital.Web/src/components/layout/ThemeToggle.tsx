// src/components/layout/ThemeToggle.tsx
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme'; // NOTE: path apne project ke hisaab se badlo

/** Header ka dark/light mode button. Dark mein Sun dikhta hai (light par jao), light mein Moon. */
export default function ThemeToggle() {
  const { isDark, toggle } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      {isDark ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
    </button>
  );
}