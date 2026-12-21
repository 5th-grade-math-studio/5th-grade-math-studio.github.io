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
}: AlignedColumnGridProps) {
  const { columns, op } = solution;
  const decimalAfterIdx = columns.findIndex((c) => c.place === 'ones');
  const hasDecimal = solution.fracPlaces > 0 && decimalAfterIdx >= 0;

  const colTemplate = hasDecimal
    ? `46px repeat(${decimalAfterIdx + 1}, minmax(44px, 60px)) 18px repeat(${columns.length - decimalAfterIdx - 1}, minmax(44px, 60px))`
    : `46px repeat(${columns.length}, minmax(44px, 60px))`;

  return (
    <div className="w-full overflow-x-auto px-1 pb-2">
      <div className="mx-auto w-fit rounded-2xl border-2 border-[var(--border-warm)] bg-white p-3 sm:p-4">
        <div
          className="grid items-center gap-x-1.5 gap-y-1.5 text-center"
          style={{ gridTemplateColumns: colTemplate }}
        >
          {/* Row 1: Place headers */}
          <div />
          {columns.map((col, idx) => (
            <div key={`hdr-${col.place}`} className="contents">
              {hasDecimal && idx === decimalAfterIdx + 1 && <div />}
              <div
                className={`rounded-lg py-0.5 text-[10px] font-extrabold uppercase tracking-tight ${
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
            const showBorrow =
              op === 'sub' &&
              showRegrouping &&
              col.effectiveTop !== col.originalTop &&
              (revealAllResult || revealedBorrows?.has(col.place));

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
                      {col.effectiveTop}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Row 3: Number A */}
          <div />
          {columns.map((col, idx) => {
            const isCrossed =
              op === 'sub' &&
              showRegrouping &&
              col.effectiveTop !== col.originalTop &&
              (revealAllResult || revealedBorrows?.has(col.place));
            const hideAnnex = col.aAnnexed && !annexZeros;
            return (
              <div key={`a-${col.place}`} className="contents">
                {hasDecimal && idx === decimalAfterIdx + 1 && (
                  <div className="text-2xl font-black text-slate-900">.</div>
                )}
                <div
                  className={`tabular-nums flex h-11 items-center justify-center rounded-xl border-2 text-xl font-black transition sm:h-12 sm:text-2xl ${
                    activePlace === col.place
                      ? 'border-teal-500 bg-teal-50/70'
                      : col.aAnnexed && annexZeros
                        ? 'border-dashed border-indigo-300 bg-indigo-50/60 text-indigo-600'
                        : 'border-slate-200 bg-slate-50 text-slate-900'
                  } ${isCrossed ? 'line-through decoration-rose-500 decoration-2 opacity-60' : ''}`}
                >
                  {hideAnnex ? '' : col.aDigit}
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
                    activePlace === col.place
                      ? 'border-amber-500 bg-amber-50/80'
                      : col.bAnnexed && annexZeros
                        ? 'border-dashed border-indigo-300 bg-indigo-50/60 text-indigo-600'
                        : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  {hideAnnex ? '' : col.bDigit}
                </div>
              </div>
            );
          })}

          {/* Divider Line */}
          <div className="col-span-full my-0.5 h-[3px] rounded-full bg-slate-800" />

          {/* Row 5: Result Row */}
          <div className="text-sm font-black text-emerald-700">=</div>
          {columns.map((col, idx) => {
            const shown = revealAllResult || revealedPlaces.has(col.place);
            return (
              <div key={`r-${col.place}`} className="contents">
                {hasDecimal && idx === decimalAfterIdx + 1 && (
                  <div className="text-2xl font-black text-emerald-800">.</div>
                )}
                <div
                  className={`tabular-nums flex h-11 items-center justify-center rounded-xl border-2 text-xl font-black transition sm:h-12 sm:text-2xl ${
                    shown
                      ? 'border-emerald-600 bg-emerald-200 text-emerald-950 animate-step-pop'
                      : activePlace === col.place
                        ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-2 ring-emerald-200'
                        : 'border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-soft)]'
                  }`}
                >
                  {shown ? col.resultDigit : '?'}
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
