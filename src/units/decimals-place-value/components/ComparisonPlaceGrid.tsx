import { DECIMAL_PLACES, type ComparisonResult, type DecimalPlaceKey } from '../../../math/decimalsPlaceValue.ts';

interface ComparisonPlaceGridProps {
  result: ComparisonResult;
  annexZeros: boolean;
  /** Which place index (0..5) is currently spotlighted, or null to show decidingPlace */
  activeColumnPlace?: DecimalPlaceKey | null;
  revealRelation?: boolean;
  onSelectPlace?: (place: DecimalPlaceKey) => void;
}

export function ComparisonPlaceGrid({
  result,
  annexZeros,
  activeColumnPlace,
  revealRelation = true,
  onSelectPlace,
}: ComparisonPlaceGridProps) {
  const highlighted = activeColumnPlace !== undefined ? activeColumnPlace : result.decidingPlace;

  return (
    <div className="space-y-3">
      {/* Top Relation Summary */}
      <div className="flex flex-wrap items-center justify-center gap-3 text-2xl font-black sm:text-3xl">
        <span className="role-slate tabular-nums rounded-2xl border-2 px-4 py-1.5">
          {result.aRaw}
        </span>
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-2xl font-black ${
            revealRelation
              ? 'role-emerald animate-step-pop'
              : 'border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-soft)]'
          }`}
        >
          {revealRelation ? result.relation : '?'}
        </span>
        <span className="role-slate tabular-nums rounded-2xl border-2 px-4 py-1.5">
          {result.bRaw}
        </span>
      </div>

      {/* Aligned Place-Value Table */}
      <div className="w-full overflow-x-auto pb-1">
        <div className="mx-auto min-w-[440px] max-w-[600px] rounded-2xl border-2 border-[var(--border-warm)] bg-white p-3">
          <div className="grid grid-cols-[64px_repeat(3,1fr)_18px_repeat(3,1fr)] items-center gap-1.5 text-center">
            {/* Header Row */}
            <div className="text-[10px] font-extrabold uppercase text-[var(--ink-soft)]">Place</div>
            {DECIMAL_PLACES.map((meta, idx) => {
              const isDecider = revealRelation && highlighted === meta.key;
              return (
                <div key={meta.key} className="contents">
                  {idx === 3 && <div className="text-lg font-black text-slate-900">.</div>}
                  <button
                    type="button"
                    disabled={!onSelectPlace}
                    onClick={() => onSelectPlace?.(meta.key)}
                    className={`rounded-lg px-1 py-1 text-[10px] font-extrabold uppercase tracking-tight transition ${
                      isDecider
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-[var(--ink-soft)] hover:bg-[var(--surface-strip)]'
                    } ${onSelectPlace ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    {meta.shortLabel}
                    <span className="hidden sm:inline"> ({meta.label.slice(0, 4)})</span>
                  </button>
                </div>
              );
            })}

            {/* Row A */}
            <div className="text-xs font-extrabold text-slate-600">Num A</div>
            {DECIMAL_PLACES.map((meta, idx) => {
              const cell = result.alignedA[meta.key];
              const isDecider = revealRelation && highlighted === meta.key;
              const showDigit = cell.digit !== '' && (!cell.isAnnexed || annexZeros);
              return (
                <div key={`a-${meta.key}`} className="contents">
                  {idx === 3 && <div className="text-xl font-black text-slate-900">.</div>}
                  <div
                    className={`tabular-nums flex h-11 items-center justify-center rounded-xl border-2 text-xl font-black transition ${
                      isDecider
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                        : cell.isAnnexed && annexZeros
                          ? 'border-dashed border-indigo-300 bg-indigo-50/50 text-indigo-600'
                          : 'border-slate-200 bg-slate-50 text-slate-900'
                    }`}
                  >
                    {showDigit ? cell.digit : ''}
                  </div>
                </div>
              );
            })}

            {/* Row B */}
            <div className="text-xs font-extrabold text-slate-600">Num B</div>
            {DECIMAL_PLACES.map((meta, idx) => {
              const cell = result.alignedB[meta.key];
              const isDecider = revealRelation && highlighted === meta.key;
              const showDigit = cell.digit !== '' && (!cell.isAnnexed || annexZeros);
              return (
                <div key={`b-${meta.key}`} className="contents">
                  {idx === 3 && <div className="text-xl font-black text-slate-900">.</div>}
                  <div
                    className={`tabular-nums flex h-11 items-center justify-center rounded-xl border-2 text-xl font-black transition ${
                      isDecider
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                        : cell.isAnnexed && annexZeros
                          ? 'border-dashed border-indigo-300 bg-indigo-50/50 text-indigo-600'
                          : 'border-slate-200 bg-slate-50 text-slate-900'
                    }`}
                  >
                    {showDigit ? cell.digit : ''}
                  </div>
                </div>
              );
            })}
          </div>

          {annexZeros && (
            <p className="mt-2 text-center text-[11px] font-semibold text-indigo-700">
              Dashed indigo <span className="font-black">0</span>s are annexed trailing zeros — they line up columns without changing value.
            </p>
          )}
        </div>
      </div>

      {/* Deciding place callout */}
      {revealRelation && (
        <div
          className={`rounded-2xl border px-3.5 py-2.5 text-center text-xs font-bold sm:text-sm ${
            result.isLengthTrap
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-teal-200 bg-teal-50/70 text-teal-950'
          }`}
        >
          {result.explanation}
        </div>
      )}
    </div>
  );
}
