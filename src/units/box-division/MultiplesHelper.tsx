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
      className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-3 shadow-xs"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-amber-900">Multiples of {divisor}</h3>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="rounded-lg border border-amber-200 bg-white px-2 py-0.5 text-[11px] font-bold text-amber-800 hover:bg-amber-50"
          >
            Hide
          </button>
        )}
      </div>

      <div className="space-y-1.5">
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
              className={`tabular-nums flex w-full items-center justify-between rounded-xl border px-3 py-1.5 text-sm font-bold transition ${
                isSpotlit
                  ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                  : isBestFit
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                    : isTooBig
                      ? 'border-slate-200/70 bg-slate-50/70 text-slate-400'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
              } ${clickable ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
            >
              <span>
                {divisor} × {factor}
              </span>
              <span className="font-extrabold">= {product}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-[11px] leading-snug text-amber-900/80">
        {mode === 'guided'
          ? 'Green highlights the largest multiple that fits. Click any row to fill your answer!'
          : mode === 'demo'
            ? 'Click any row to spotlight it while teaching.'
            : 'Quick reference chart while you sprint.'}
      </p>
    </aside>
  );
}
