import { getLargestFittingFactor, getMultiplesTable, type DivisionStepPhase } from '../../math/boxDivision.ts';

interface MultiplesHelperProps {
  divisor: number;
  mode: 'guided' | 'demo' | 'peek';
  activePhase?: DivisionStepPhase | null;
  workingValue?: number | null;
  spotlightFactor?: number | null;
  onSelectRow?: (factor: number, product: number) => void;
  onHide?: () => void;
}

export function MultiplesHelper({
  divisor,
  mode,
  activePhase = null,
  workingValue = null,
  spotlightFactor = null,
  onSelectRow,
  onHide,
}: MultiplesHelperProps) {
  const rows = getMultiplesTable(divisor);
  const largestFit =
    mode === 'guided' && workingValue !== null ? getLargestFittingFactor(workingValue, divisor) : null;

  return (
    <aside
      aria-label={`Multiples of ${divisor}`}
      className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs @min-[640px]:p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-amber-950">Multiples of {divisor}</h3>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="min-h-[44px] rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-950 hover:bg-amber-50"
          >
            Hide
          </button>
        )}
      </div>

      {/* Compact 3×3 grid when narrow, classic 1-column sidebar when container is wide */}
      <div className="grid grid-cols-3 gap-1.5 @min-[1024px]:grid-cols-1">
        {rows.map(({ factor, product }) => {
          const isBestFit = mode === 'guided' && largestFit !== null && largestFit === factor;
          const isTooBig =
            mode === 'guided' && workingValue !== null && workingValue > 0 && product > workingValue;
          const isSpotlit = spotlightFactor === factor;
          const clickable = Boolean(onSelectRow) && mode !== 'peek';

          return (
            <button
              key={factor}
              type="button"
              disabled={!clickable}
              onClick={() => onSelectRow?.(factor, product)}
              className={`tabular-nums flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs font-bold transition @min-[1024px]:min-h-0 @min-[1024px]:flex-row @min-[1024px]:justify-between @min-[1024px]:px-3 @min-[1024px]:text-sm ${
                isSpotlit
                  ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                  : isBestFit
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                    : isTooBig
                      ? 'border-slate-300/80 bg-slate-50 text-slate-500'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
              } ${clickable ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
            >
              <span className="text-[11px] @min-[1024px]:text-sm">
                <span className="@min-[1024px]:hidden">×{factor}</span>
                <span className="hidden @min-[1024px]:inline">{divisor} × {factor}</span>
              </span>
              <span className="font-black @min-[1024px]:font-extrabold">
                <span className="@min-[1024px]:hidden">{product}</span>
                <span className="hidden @min-[1024px]:inline">= {product}</span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[11px] font-medium leading-snug text-amber-950/90">
        {mode === 'guided'
          ? activePhase === 'divide' || activePhase === 'multiply'
            ? 'Green = largest fit. Tap a row to fill your answer!'
            : 'Green = largest fit. Tap any row to spotlight it.'
          : mode === 'demo'
            ? 'Tap any row to spotlight it while teaching.'
            : 'Quick reference chart while you sprint.'}
      </p>
    </aside>
  );
}
