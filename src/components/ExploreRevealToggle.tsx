import { Eye, EyeOff } from 'lucide-react';

export type ExploreRevealAccent = 'rose' | 'sky' | 'emerald' | 'amber' | 'indigo' | 'teal';

export interface ExploreRevealToggleProps {
  revealed: boolean;
  onToggle: () => void;
  unknownLabel?: string;
  revealText?: string;
  hideText?: string;
  accent?: ExploreRevealAccent;
  className?: string;
}

const ACCENT_CLASSES: Record<ExploreRevealAccent, { revealed: string; hidden: string }> = {
  rose: {
    revealed: 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800 focus-visible:ring-rose-600',
    hidden: 'border-rose-500 bg-rose-50 text-rose-950 hover:bg-rose-100 focus-visible:ring-rose-600',
  },
  sky: {
    revealed: 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800 focus-visible:ring-sky-600',
    hidden: 'border-sky-500 bg-sky-50 text-sky-950 hover:bg-sky-100 focus-visible:ring-sky-600',
  },
  emerald: {
    revealed:
      'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800 focus-visible:ring-emerald-600',
    hidden:
      'border-emerald-500 bg-emerald-50 text-emerald-950 hover:bg-emerald-100 focus-visible:ring-emerald-600',
  },
  amber: {
    revealed:
      'border-amber-700 bg-amber-700 text-white hover:bg-amber-800 focus-visible:ring-amber-600',
    hidden:
      'border-amber-500 bg-amber-50 text-amber-950 hover:bg-amber-100 focus-visible:ring-amber-600',
  },
  indigo: {
    revealed:
      'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:ring-indigo-600',
    hidden:
      'border-indigo-500 bg-indigo-50 text-indigo-950 hover:bg-indigo-100 focus-visible:ring-indigo-600',
  },
  teal: {
    revealed: 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800 focus-visible:ring-teal-600',
    hidden: 'border-teal-500 bg-teal-50 text-teal-950 hover:bg-teal-100 focus-visible:ring-teal-600',
  },
};

export function ExploreRevealToggle({
  revealed,
  onToggle,
  unknownLabel,
  revealText,
  hideText,
  accent = 'indigo',
  className = '',
}: ExploreRevealToggleProps) {
  const targetLabel = unknownLabel ?? 'Missing Part (?)';
  const label = revealed
    ? (hideText ?? `Hide ${targetLabel}`)
    : (revealText ?? `Reveal ${targetLabel}`);
  const toneClasses = revealed ? ACCENT_CLASSES[accent].revealed : ACCENT_CLASSES[accent].hidden;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={revealed}
      className={`no-print inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${toneClasses} ${className}`}
    >
      {revealed ? (
        <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
}
