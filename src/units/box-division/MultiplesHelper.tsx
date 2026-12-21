import { getLargestFittingFactor, getMultiplesTable } from '../../math/boxDivision.ts';

interface MultiplesHelperProps {
  divisor: number;
  mode: 'guided' | 'demo' | 'peek';
  workingValue?: number | null;
  spotlightFactor?: number | null;
  onSelectRow?: (factor: number, product: number) => void;
  onHide?: () => void;
}

export function MultiplesHelper({
  divisor,
  mode,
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
      className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-amber-900">Multiples of {divisor}</h3>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="min-h-[32px] rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-50 sm:min-h-0 sm:px-2 sm:py-0.5"
          >
            Hide
          </button>
        )}
      </div>

      {/* Compact 3×3 grid on phones/tablets, classic 1-column sidebar on desktop */}
      <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-1">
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
              className={`tabular-nums flex min-h-[42px] w-full flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs font-bold transition lg:min-h-0 lg:flex-row lg:justify-between lg:px-3 lg:text-sm ${
                isSpotlit
                  ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                  : isBestFit
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                    : isTooBig
                      ? 'border-slate-200/70 bg-slate-50/70 text-slate-400'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
              } ${clickable ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
            >
              <span className="text-[11px] lg:text-sm">
                <span className="lg:hidden">×{factor}</span>
                <span className="hidden lg:inline">{divisor} × {factor}</span>
              </span>
              <span className="font-black lg:font-extrabold">
                <span className="lg:hidden">{product}</span>
                <span className="hidden lg:inline">= {product}</span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[11px] leading-snug text-amber-900/80">
        {mode === 'guided'
          ? 'Green = largest fit. Tap a row to fill your answer!'
          : mode === 'demo'
            ? 'Tap any row to spotlight it while teaching.'
            : 'Quick reference chart while you sprint.'}
      </p>
    </aside>
  );
}
