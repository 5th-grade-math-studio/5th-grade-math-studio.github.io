import { Compass, Presentation, Puzzle, Zap } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';

export type StudioMode = 'explore' | 'demo' | 'guided' | 'sprint';

export interface ColorKeyItem {
  label: string;
  swatchClass: string;
}

interface ModeSwitcherProps {
  mode: StudioMode;
  onChange: (mode: StudioMode) => void;
  colorKey: ColorKeyItem[];
  labels?: Partial<Record<StudioMode, string>>;
}

const DEFAULT_MODES: Array<{ id: StudioMode; label: string; shortLabel: string; icon: typeof Compass }> = [
  { id: 'explore', label: 'Sandbox / Explore', shortLabel: 'Sandbox', icon: Compass },
  { id: 'demo', label: 'Step-Through Demo', shortLabel: 'Demo', icon: Presentation },
  { id: 'guided', label: 'Guided Builder', shortLabel: 'Guided', icon: Puzzle },
  { id: 'sprint', label: 'Sprint', shortLabel: 'Sprint', icon: Zap },
];

export function ModeSwitcher({ mode, onChange, colorKey, labels }: ModeSwitcherProps) {
  const { playSound } = useClassroom();

  return (
    <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      <div
        role="tablist"
        aria-label="Studio learning modes"
        className="flex shrink-0 flex-wrap items-center gap-1 rounded-2xl border-[1.5px] border-[var(--border-warm)] bg-white p-1 shadow-xs lg:flex-nowrap"
      >
        {DEFAULT_MODES.map((m) => {
          const Icon = m.icon;
          const isActive = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                playSound('click');
                onChange(m.id);
              }}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition sm:flex-none sm:px-3.5 sm:text-sm ${
                isActive
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="sm:hidden">{m.shortLabel}</span>
              <span className="hidden sm:inline">{labels?.[m.id] ?? m.label}</span>
            </button>
          );
        })}
      </div>

      {colorKey.length > 0 && (
        <div
          aria-label="Color key"
          className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-xs font-semibold text-[var(--ink-soft)]"
        >
          {colorKey.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded-[4px] border ${item.swatchClass}`} aria-hidden="true" />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
