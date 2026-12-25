import { BookOpen } from 'lucide-react';

export type EarlyReaderAccent = 'rose' | 'sky' | 'emerald' | 'teal';

interface EarlyReaderToggleProps {
  enabled: boolean;
  onToggle: () => void;
  accent?: EarlyReaderAccent;
  className?: string;
}

const ACCENT_CLASSES: Record<EarlyReaderAccent, { active: string; inactive: string }> = {
  rose: {
    active: 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800 focus-visible:ring-rose-500',
    inactive:
      'border-[var(--border-warm)] bg-white text-[var(--ink-soft)] hover:border-rose-400 hover:bg-rose-50 hover:text-rose-900 focus-visible:ring-rose-500',
  },
  sky: {
    active: 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800 focus-visible:ring-sky-500',
    inactive:
      'border-[var(--border-warm)] bg-white text-[var(--ink-soft)] hover:border-sky-400 hover:bg-sky-50 hover:text-sky-900 focus-visible:ring-sky-500',
  },
  emerald: {
    active:
      'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800 focus-visible:ring-emerald-500',
    inactive:
      'border-[var(--border-warm)] bg-white text-[var(--ink-soft)] hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 focus-visible:ring-emerald-500',
  },
  teal: {
    active: 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800 focus-visible:ring-teal-500',
    inactive:
      'border-[var(--border-warm)] bg-white text-[var(--ink-soft)] hover:border-teal-500 hover:bg-teal-50 hover:text-teal-900 focus-visible:ring-teal-500',
  },
};

export function EarlyReaderToggle({
  enabled,
  onToggle,
  accent = 'teal',
  className = '',
}: EarlyReaderToggleProps) {
  const toneClasses = enabled ? ACCENT_CLASSES[accent].active : ACCENT_CLASSES[accent].inactive;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={
        enabled
          ? 'Early Reader mode on — switch to standard reading view'
          : 'Early Reader mode off — switch to larger, simpler reading prompts'
      }
      className={`no-print inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full border-[1.5px] px-3.5 py-2 text-xs font-extrabold shadow-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${toneClasses} ${className}`}
    >
      <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{enabled ? 'Early Reader: On' : 'Early Reader: Off'}</span>
    </button>
  );
}
