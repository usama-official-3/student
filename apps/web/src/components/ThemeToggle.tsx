import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from './ui/Button';
import { useTheme } from '../theme/ThemeProvider';

const LABELS = {
  light: 'Light theme',
  dark: 'Dark theme',
  system: 'System theme',
} as const;

export function ThemeToggle() {
  const { mode, cycleMode } = useTheme();
  const Icon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="top-icon-btn theme-toggle-btn"
      aria-label={`${LABELS[mode]}. Click to cycle theme.`}
      title={LABELS[mode]}
      onClick={cycleMode}
    >
      <Icon size={18} strokeWidth={2.2} aria-hidden />
    </Button>
  );
}
