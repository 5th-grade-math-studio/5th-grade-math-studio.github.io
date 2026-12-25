import { DECIMAL_PLACES, type ComparisonResult, type DecimalPlaceKey } from '../../../math/decimalsPlaceValue.ts';

interface ComparisonPlaceGridProps {
  result: ComparisonResult;
  annexZeros: boolean;
  /** Explicitly spotlighted place column (independent of revealRelation), or undefined to use decidingPlace when revealed */
  activeColumnPlace?: DecimalPlaceKey | null;
  revealRelation?: boolean;
  onSelectPlace?: (place: DecimalPlaceKey) => void;
}

const SHORT_LABEL_NAME: Record<DecimalPlaceKey, string> = {
  hundreds: 'Hund',
  tens: 'Tens',
  ones: 'Ones',
  tenths: 'Tenths',
  hundredths: 'Hundths',
  thousandths: 'Thous',
};

export function ComparisonPlaceGrid({
  result,
  annexZeros,
  activeColumnPlace,
  revealRelation = true,
  onSelectPlace,
}: ComparisonPlaceGridProps) {
  const highlighted = activeColumnPlace !== undefined ? activeColumnPlace : revealRelation ? result.decidingPlace : null;
  const hasAnnexedZeros = DECIMAL_PLACES.some(
    (meta) => result.alignedA[meta.key].isAnnexed || result.alignedB[meta.key].isAnnexed
  );

  return (
    <div className="space-y-3">
      {/* Top Relation Summary */}
      <div className="flex flex-wrap items-center justify-center gap-3 text-2xl font-black @min-[640px]:text-3xl">
        <span className="role-slate tabular-nums rounded-2xl border-2 px-4 py-1.5">
          {result.aRaw}
        </span>
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-2xl font-black ${
            revealRelation
              ? 'role-emerald animate-step-pop'
              : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
          }`}
        >
          {revealRelation ? result.relation : '?'}
        </span>
        <span className="role-slate tabular-nums rounded-2xl border-2 px-4 py-1.5">
          {result.bRaw}
        </span>
      </div>

      {/* Aligned Place-Value Table */}
      <div className="w-full">
        <div className="mx-auto max-w-[600px] rounded-2xl border-2 border-[var(--border-warm)] bg-white p-2 @min-[640px]:p-3">
          <div className="grid grid-cols-[24px_repeat(3,minmax(0,1fr))_10px_repeat(3,minmax(0,1fr))] items-center gap-1 text-center @min-[640px]:grid-cols-[64px_repeat(3,1fr)_18px_repeat(3,1fr)] @min-[640px]:gap-1.5">
            {/* Header Row */}
            <div className="text-[9px] font-extrabold uppercase text-[var(--ink-soft)] @min-[640px]:text-[10px]">
              <span className="hidden @min-[640px]:inline">Place</span>
            </div>
            {DECIMAL_PLACES.map((meta, idx) => {
              const isDecider = highlighted === meta.key;
              return (
                <div key={meta.key} className="contents">
                  {idx === 3 && <div className="text-base font-black text-slate-900 @min-[640px]:text-lg">.</div>}
                  <button
                    type="button"
                    disabled={!onSelectPlace}
                    onClick={() => onSelectPlace?.(meta.key)}
                    className={`min-h-[44px] rounded-lg px-0.5 py-1 text-[10px] font-extrabold tracking-tight transition @min-[640px]:px-1 ${
                      isDecider
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-[var(--ink-soft)] hover:bg-[var(--surface-strip)]'
                    } ${onSelectPlace ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    {meta.shortLabel}
                    <span className="hidden @min-[640px]:inline"> ({SHORT_LABEL_NAME[meta.key]})</span>
                  </button>
                </div>
              );
            })}

            {/* Row A */}
            <div className="text-xs font-extrabold text-slate-600">
              <span className="@min-[640px]:hidden">A</span>
              <span className="hidden @min-[640px]:inline">Num A</span>
            </div>
            {DECIMAL_PLACES.map((meta, idx) => {
              const cell = result.alignedA[meta.key];
              const isDecider = highlighted === meta.key;
              const showDigit = cell.digit !== '' && (!cell.isAnnexed || annexZeros);
              return (
                <div key={`a-${meta.key}`} className="contents">
                  {idx === 3 && <div className="text-lg font-black text-slate-900 @min-[640px]:text-xl">.</div>}
                  <div
                    className={`tabular-nums flex h-10 items-center justify-center rounded-lg border-2 text-lg font-black transition @min-[640px]:h-11 @min-[640px]:rounded-xl @min-[640px]:text-xl ${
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
            <div className="text-xs font-extrabold text-slate-600">
              <span className="@min-[640px]:hidden">B</span>
              <span className="hidden @min-[640px]:inline">Num B</span>
            </div>
            {DECIMAL_PLACES.map((meta, idx) => {
              const cell = result.alignedB[meta.key];
              const isDecider = highlighted === meta.key;
              const showDigit = cell.digit !== '' && (!cell.isAnnexed || annexZeros);
              return (
                <div key={`b-${meta.key}`} className="contents">
                  {idx === 3 && <div className="text-lg font-black text-slate-900 @min-[640px]:text-xl">.</div>}
                  <div
                    className={`tabular-nums flex h-10 items-center justify-center rounded-lg border-2 text-lg font-black transition @min-[640px]:h-11 @min-[640px]:rounded-xl @min-[640px]:text-xl ${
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

          {annexZeros && hasAnnexedZeros && (
            <p className="mt-2 text-center text-[11px] font-semibold text-indigo-700">
              Dashed indigo <span className="font-black">0</span>s are annexed trailing zeros — they line up columns without changing value.
            </p>
          )}
        </div>
      </div>

      {/* Deciding place callout */}
      {revealRelation && (
        <div
          className={`rounded-2xl border px-3.5 py-2.5 text-center text-xs font-bold @min-[640px]:text-sm ${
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
