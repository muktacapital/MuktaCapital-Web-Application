// src/components/layout/ThemeToggle.tsx
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme'; // NOTE: path apne project ke hisaab se badlo
import { Button } from '../ui/primitives';

/** Header ka dark/light mode button. Dark mein Sun dikhta hai (light par jao), light mein Moon. */
export default function ThemeToggle() {
  const { isDark, toggle } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <Button
      id="btnThemeToggle"
      variant="ghost"
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="size-10 px-0 text-slate-600 dark:text-slate-300"
    >
      {isDark ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
    </Button>
  );
}
