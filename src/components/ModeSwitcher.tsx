import { Compass, Presentation, Puzzle, Zap } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { WorksheetActionButtons } from './worksheet/PrintWorksheetButton.tsx';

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
  onPrintWorksheet?: () => void;
  onDownloadPdf?: () => void;
  pdfLoading?: boolean;
  pdfNotice?: string | null;
}

const DEFAULT_MODES: Array<{ id: StudioMode; label: string; shortLabel: string; icon: typeof Compass }> = [
  { id: 'explore', label: 'Sandbox / Explore', shortLabel: 'Sandbox', icon: Compass },
  { id: 'demo', label: 'Step-Through Demo', shortLabel: 'Demo', icon: Presentation },
  { id: 'guided', label: 'Guided Builder', shortLabel: 'Guided', icon: Puzzle },
  { id: 'sprint', label: 'Sprint', shortLabel: 'Sprint', icon: Zap },
];

export function ModeSwitcher({
  mode,
  onChange,
  colorKey,
  labels,
  onPrintWorksheet,
  onDownloadPdf,
  pdfLoading = false,
  pdfNotice = null,
}: ModeSwitcherProps) {
  const { playSound } = useClassroom();

  return (
    <>
      <div className="mb-3 flex min-w-0 flex-col gap-2 @min-[640px]:mb-4 @min-[640px]:gap-2.5 @min-[1024px]:flex-row @min-[1024px]:items-center @min-[1024px]:justify-between">
        <div
          role="tablist"
          aria-label="Studio learning modes"
          className="grid w-full min-w-0 shrink-0 grid-cols-4 gap-1 rounded-2xl border-[1.5px] border-[var(--border-warm)] bg-white p-1 shadow-xs @min-[640px]:flex @min-[640px]:w-auto @min-[1024px]:flex-nowrap"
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
                className={`inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[11px] font-bold transition @min-[640px]:flex-row @min-[640px]:gap-1.5 @min-[640px]:px-3.5 @min-[640px]:py-1.5 @min-[640px]:text-sm ${
                  isActive
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="@min-[640px]:hidden">{m.shortLabel}</span>
                <span className="hidden @min-[640px]:inline">{labels?.[m.id] ?? m.label}</span>
              </button>
            );
          })}
        </div>

        {(colorKey.length > 0 || onPrintWorksheet) && (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 @min-[1024px]:justify-end">
            {colorKey.length > 0 && (
              <div
                aria-label="Color key"
                className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-[11px] font-semibold text-[var(--ink-soft)] @min-[640px]:text-xs"
              >
                {colorKey.map((item) => (
                  <span key={item.label} className="inline-flex shrink-0 items-center gap-1.5">
                    <span className={`h-3 w-3 rounded-[4px] border ${item.swatchClass}`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            )}

            {onPrintWorksheet && (
              <WorksheetActionButtons
                onPrint={onPrintWorksheet}
                onDownloadPdf={onDownloadPdf}
                pdfLoading={pdfLoading}
                pdfNotice={pdfNotice}
                hideNotice={true}
              />
            )}
          </div>
        )}
      </div>

      {pdfNotice && (
        <div
          role="status"
          className="no-print mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950"
        >
          {pdfNotice}
        </div>
      )}
    </>
  );
}
