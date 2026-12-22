import type { AddSubPlaceKey, DecimalAddSubSolution } from '../../../math/decimalsAddSub.ts';

interface AlignedColumnGridProps {
  solution: DecimalAddSubSolution;
  annexZeros: boolean;
  showRegrouping: boolean;
  /** Which column places have their result digit revealed (right-to-left) */
  revealedPlaces: Set<AddSubPlaceKey>;
  /** Which column is actively spotlighted */
  activePlace?: AddSubPlaceKey | null;
  /** Used in Sprint or Explore */
  revealAllResult?: boolean;
  /** Which subtraction donor columns have revealed their crossed-out borrowed digit */
  revealedBorrows?: Set<AddSubPlaceKey>;
  /** Which addition columns show carryIn badge */
  revealedCarries?: Set<AddSubPlaceKey>;
  /** Optional snapshot of regrouped top digits for chained subtraction steps */
  overrideTops?: Partial<Record<AddSubPlaceKey, number>>;
}

export function AlignedColumnGrid({
  solution,
  annexZeros,
  showRegrouping,
  revealedPlaces,
  activePlace = null,
  revealAllResult = false,
  revealedBorrows,
  revealedCarries,
  overrideTops,
}: AlignedColumnGridProps) {
  const { columns, op } = solution;
  const decimalAfterIdx = columns.findIndex((c) => c.place === 'ones');
  const hasDecimal = solution.fracPlaces > 0 && decimalAfterIdx >= 0;

  const wholeCols = Math.max(1, Math.min(4, hasDecimal ? decimalAfterIdx + 1 : columns.length));
  const fracCols = Math.max(0, Math.min(3, hasDecimal ? columns.length - decimalAfterIdx - 1 : 0));
  const gridClass = `aligned-grid-w${wholeCols}-f${fracCols}`;

  return (
    <div className="w-full overflow-x-auto px-1 pb-2">
      <div className="mx-auto w-fit rounded-2xl border-2 border-[var(--border-warm)] bg-white p-3 sm:p-4">
        <div className={`grid items-center gap-x-1.5 gap-y-1.5 text-center ${gridClass}`}>
          {/* Row 1: Place headers */}
          <div />
          {columns.map((col, idx) => (
            <div key={`hdr-${col.place}`} className="contents">
              {hasDecimal && idx === decimalAfterIdx + 1 && <div />}
              <div
                className={`rounded-lg py-0.5 text-[10px] font-extrabold tracking-tight ${
                  activePlace === col.place
                    ? 'bg-teal-700 text-white'
                    : 'text-[var(--ink-soft)]'
                }`}
              >
                {col.shortLabel}
              </div>
            </div>
          ))}

          {/* Row 2: Regroup / Carry Row */}
          <div className="text-[9px] font-bold uppercase text-indigo-600">
            {showRegrouping ? (op === 'add' ? 'Carry' : 'Regroup') : ''}
          </div>
          {columns.map((col, idx) => {
            const showCarry =
              op === 'add' &&
              showRegrouping &&
              col.carryIn > 0 &&
              (revealAllResult || revealedCarries?.has(col.place));
            const hasOverrideTop = overrideTops !== undefined && col.place in overrideTops;
            const displayedTop = hasOverrideTop ? overrideTops[col.place] : col.effectiveTop;
            const isModifiedByOverride = hasOverrideTop && overrideTops[col.place] !== col.originalTop;
            const showBorrow =
              op === 'sub' &&
              showRegrouping &&
              (overrideTops !== undefined
                ? isModifiedByOverride
                : revealAllResult
                  ? col.effectiveTop !== col.originalTop
                  : col.effectiveTop !== col.originalTop && Boolean(revealedBorrows?.has(col.place)));

            return (
              <div key={`reg-${col.place}`} className="contents">
                {hasDecimal && idx === decimalAfterIdx + 1 && <div />}
                <div className="flex h-7 items-center justify-center">
                  {showCarry && (
                    <span className="animate-step-pop role-indigo tabular-nums rounded-full border px-1.5 py-0.5 text-[11px] font-black leading-none">
                      +{col.carryIn}
                    </span>
                  )}
                  {showBorrow && (
                    <span className="animate-step-pop role-indigo tabular-nums rounded-lg border px-1.5 py-0.5 text-xs font-black leading-none">
                      {displayedTop}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Row 3: Number A */}
          <div />
          {columns.map((col, idx) => {
            const hasOverrideTop = overrideTops !== undefined && col.place in overrideTops;
            const isModifiedByOverride = hasOverrideTop && overrideTops[col.place] !== col.originalTop;
            const isCrossed =
              op === 'sub' &&
              showRegrouping &&
              (overrideTops !== undefined
                ? isModifiedByOverride
                : revealAllResult
                  ? col.effectiveTop !== col.originalTop
                  : col.effectiveTop !== col.originalTop && Boolean(revealedBorrows?.has(col.place)));
            const hideAnnex = col.aAnnexed && !annexZeros;
            return (
              <div key={`a-${col.place}`} className="contents">
                {hasDecimal && idx === decimalAfterIdx + 1 && (
                  <div className="text-2xl font-black text-slate-900">.</div>
                )}
                <div
                  className={`tabular-nums flex h-11 items-center justify-center rounded-xl border-2 text-xl font-black transition sm:h-12 sm:text-2xl ${
                    col.aLeadingBlank
                      ? 'border-transparent bg-transparent'
                      : activePlace === col.place
                        ? 'border-teal-500 bg-teal-50/70'
                        : col.aAnnexed && annexZeros
                          ? 'border-dashed border-indigo-300 bg-indigo-50/60 text-indigo-600'
                          : 'border-slate-200 bg-slate-50 text-slate-900'
                  } ${isCrossed ? 'line-through decoration-rose-500 decoration-2 opacity-60' : ''}`}
                >
                  {hideAnnex || col.aLeadingBlank ? '' : col.aDigit}
                </div>
              </div>
            );
          })}

          {/* Row 4: Operator + Number B */}
          <div className="flex items-center justify-center text-2xl font-black text-amber-700">
            {op === 'add' ? '+' : '−'}
          </div>
          {columns.map((col, idx) => {
            const hideAnnex = col.bAnnexed && !annexZeros;
            return (
              <div key={`b-${col.place}`} className="contents">
                {hasDecimal && idx === decimalAfterIdx + 1 && (
                  <div className="text-2xl font-black text-slate-900">.</div>
                )}
                <div
                  className={`tabular-nums flex h-11 items-center justify-center rounded-xl border-2 text-xl font-black transition sm:h-12 sm:text-2xl ${
                    col.bLeadingBlank
                      ? 'border-transparent bg-transparent'
                      : activePlace === col.place
                        ? 'border-amber-500 bg-amber-50/80'
                        : col.bAnnexed && annexZeros
                          ? 'border-dashed border-indigo-300 bg-indigo-50/60 text-indigo-600'
                          : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  {hideAnnex || col.bLeadingBlank ? '' : col.bDigit}
                </div>
              </div>
            );
          })}

          {/* Divider Line */}
          <div className="col-span-full my-0.5 h-[3px] rounded-full bg-slate-800" />

          {/* Row 5: Result Row */}
          <div className="text-xl font-black text-emerald-700">=</div>
          {columns.map((col, idx) => {
            const shown = revealAllResult || revealedPlaces.has(col.place);
            const hasStepForPlace = solution.steps.some((s) => s.place === col.place);
            const renderBlankResult = col.resultLeadingBlank && (shown || !hasStepForPlace);
            return (
              <div key={`r-${col.place}`} className="contents">
                {hasDecimal && idx === decimalAfterIdx + 1 && (
                  <div className="text-2xl font-black text-emerald-800">.</div>
                )}
                <div
                  className={`tabular-nums flex h-11 items-center justify-center rounded-xl border-2 text-xl font-black transition sm:h-12 sm:text-2xl ${
                    renderBlankResult
                      ? 'border-transparent bg-transparent'
                      : shown
                        ? 'border-emerald-600 bg-emerald-200 text-emerald-950 animate-step-pop'
                        : activePlace === col.place
                          ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-2 ring-emerald-200'
                          : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
                  }`}
                >
                  {renderBlankResult ? '' : shown ? col.resultDigit : '?'}
                </div>
              </div>
            );
          })}
        </div>

        {annexZeros && solution.isRagged && (
          <p className="mt-2.5 text-center text-[11px] font-semibold text-indigo-700">
            Dashed indigo <span className="font-black">0</span>s align decimal places without changing value.
          </p>
        )}
      </div>
    </div>
  );
}
