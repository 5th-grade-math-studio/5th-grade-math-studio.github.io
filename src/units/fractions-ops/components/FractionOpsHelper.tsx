import { gcd } from '../../../math/fractions.ts';
import type {
  AreaFracSolution,
  AreaOpsStepPhase,
  ScalingSolution,
  ScalingStepPhase,
  UnitDivStepPhase,
  UnitFractionDivSolution,
} from '../../../math/fractionsOps.ts';

export interface FractionOpsHelperProps {
  tab: 'area' | 'scaling' | 'unit-div';
  areaSol: AreaFracSolution;
  scaleSol: ScalingSolution;
  divSol: UnitFractionDivSolution;
  mode: 'demo' | 'guided' | 'peek';
  activeAreaPhase?: AreaOpsStepPhase | null;
  activeScalePhase?: ScalingStepPhase | null;
  activeDivPhase?: UnitDivStepPhase | null;
  spotlightKey?: string | null;
  onSelectValue?: (key: string, value: string) => void;
  onHide?: () => void;
}

export function FractionOpsHelper({
  tab,
  areaSol,
  scaleSol,
  divSol,
  mode,
  activeAreaPhase = null,
  activeScalePhase = null,
  activeDivPhase = null,
  spotlightKey = null,
  onSelectValue,
  onHide,
}: FractionOpsHelperProps) {
  const title =
    tab === 'area' ? 'Area Helper' : tab === 'scaling' ? 'Scaling Helper' : 'Division Helper';
  const clickable = Boolean(onSelectValue) && mode !== 'peek';

  return (
    <aside
      aria-label={title}
      className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold text-amber-950">{title}</h2>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="min-h-[44px] rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-950 hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
          >
            Hide
          </button>
        )}
      </div>

      {/* TAB: AREA */}
      {tab === 'area' && (
        <div className="grid grid-cols-2 gap-1.5 @min-[1024px]:grid-cols-1">
          <button
            type="button"
            disabled={!clickable}
            onClick={() => onSelectValue?.('cols', areaSol.aLabel)}
            className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
              spotlightKey === 'cols'
                ? 'border-indigo-500 bg-indigo-100 text-indigo-950 ring-2 ring-indigo-300'
                : 'border-indigo-200 bg-indigo-50/70 text-indigo-950'
            } ${clickable ? 'cursor-pointer hover:border-teal-500' : 'cursor-default'}`}
          >
            <span>Cols (A)</span>
            <span className="font-black">{areaSol.aLabel}</span>
          </button>

          <button
            type="button"
            disabled={!clickable}
            onClick={() => onSelectValue?.('rows', areaSol.bLabel)}
            className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
              spotlightKey === 'rows'
                ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                : 'border-amber-200 bg-amber-50/70 text-amber-950'
            } ${clickable ? 'cursor-pointer hover:border-teal-500' : 'cursor-default'}`}
          >
            <span>Rows (B)</span>
            <span className="font-black">{areaSol.bLabel}</span>
          </button>

          <button
            type="button"
            disabled={!clickable || (mode === 'guided' && activeAreaPhase !== 'overlapNum')}
            onClick={() => onSelectValue?.('overlap', String(areaSol.overlapSquares))}
            className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
              spotlightKey === 'overlap'
                ? 'border-emerald-500 bg-emerald-200/80 text-emerald-950 ring-2 ring-emerald-300'
                : mode === 'guided' && activeAreaPhase === 'overlapNum'
                  ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
            } ${
              clickable && (mode !== 'guided' || activeAreaPhase === 'overlapNum')
                ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60'
                : 'cursor-default'
            }`}
          >
            <span>
              Overlap ({areaSol.a.num}×{areaSol.b.num})
            </span>
            <span className="font-black">
              {mode === 'demo'
                ? `= ${areaSol.overlapSquares}`
                : mode === 'peek'
                  ? 'Top × Top'
                  : activeAreaPhase === 'overlapNum'
                    ? 'Tap'
                    : `= ${areaSol.overlapSquares}`}
            </span>
          </button>

          <button
            type="button"
            disabled={!clickable || (mode === 'guided' && activeAreaPhase !== 'wholeDen')}
            onClick={() => onSelectValue?.('whole', String(areaSol.squaresPerWhole))}
            className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
              spotlightKey === 'whole'
                ? 'border-teal-600 bg-teal-100 text-teal-950 ring-2 ring-teal-300'
                : mode === 'guided' && activeAreaPhase === 'wholeDen'
                  ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
            } ${
              clickable && (mode !== 'guided' || activeAreaPhase === 'wholeDen')
                ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60'
                : 'cursor-default'
            }`}
          >
            <span>
              1 Whole ({areaSol.a.den}×{areaSol.b.den})
            </span>
            <span className="font-black">
              {mode === 'demo'
                ? `= ${areaSol.squaresPerWhole}`
                : mode === 'peek'
                  ? 'Bot × Bot'
                  : activeAreaPhase === 'overlapNum'
                    ? '?'
                    : activeAreaPhase === 'wholeDen'
                      ? 'Tap'
                      : `= ${areaSol.squaresPerWhole}`}
            </span>
          </button>

          {mode === 'demo' && (
            <div className="tabular-nums col-span-2 flex min-h-[44px] items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-extrabold text-emerald-950 @min-[1024px]:col-span-1">
              <span>Product</span>
              <span>
                {areaSol.overlapSquares}/{areaSol.squaresPerWhole}
                {areaSol.mixedLabel !== `${areaSol.overlapSquares}/${areaSol.squaresPerWhole}`
                  ? ` = ${areaSol.mixedLabel}`
                  : ''}
              </span>
            </div>
          )}

          {mode === 'guided' && activeAreaPhase === 'simplify' && (
            <div className="tabular-nums col-span-2 flex min-h-[44px] items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-950 @min-[1024px]:col-span-1">
              <span>
                Simplify {areaSol.overlapSquares}/{areaSol.squaresPerWhole}
              </span>
              <span className="font-black">
                {gcd(areaSol.overlapSquares, areaSol.squaresPerWhole) > 1
                  ? `÷ ${gcd(areaSol.overlapSquares, areaSol.squaresPerWhole)}`
                  : 'Mixed #'}
              </span>
            </div>
          )}

          {mode === 'peek' && (
            <div className="col-span-2 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-2 text-[11px] font-bold text-[var(--ink-muted)] @min-[1024px]:col-span-1">
              Multiply straight across — never add numerators or denominators!
            </div>
          )}
        </div>
      )}

      {/* TAB: SCALING */}
      {tab === 'scaling' && (
        <div className="grid grid-cols-1 gap-1.5">
          {(
            [
              {
                id: 'less',
                badge: '< 1',
                desc: 'Shrinks (< Start)',
                tone: 'border-rose-200 bg-rose-50/70 text-rose-950',
              },
              {
                id: 'equal',
                badge: '= 1',
                desc: 'Stays Same (= Start)',
                tone: 'border-indigo-200 bg-indigo-50/70 text-indigo-950',
              },
              {
                id: 'greater',
                badge: '> 1',
                desc: 'Grows (> Start)',
                tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
              },
            ] as const
          ).map((item) => {
            const isSpotlit = spotlightKey === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!clickable}
                onClick={() => onSelectValue?.('scale', item.id)}
                className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                  isSpotlit ? `${item.tone} ring-2 ring-amber-400` : item.tone
                } ${clickable ? 'cursor-pointer hover:border-teal-600' : 'cursor-default'}`}
              >
                <span className="font-black">{item.badge}</span>
                <span>{item.desc}</span>
              </button>
            );
          })}
          {mode !== 'peek' && (
            <div className="tabular-nums rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[var(--ink-muted)]">
              Factor: {scaleSol.factorLabel} (top {scaleSol.factor.num}, bottom {scaleSol.factor.den})
            </div>
          )}
        </div>
      )}

      {/* TAB: UNIT FRACTION DIVISION */}
      {tab === 'unit-div' && (
        <div className={mode === 'peek' ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 gap-1.5 @min-[1024px]:grid-cols-1'}>
          {mode === 'peek' ? (
            <>
              <div className="tabular-nums rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-2 text-xs font-bold text-indigo-950">
                <div className="font-black">Whole ÷ (1/d) = Whole × d</div>
                <div className="mt-0.5 text-[11px] font-medium text-indigo-900">
                  Total slices inside all wholes (big whole number)
                </div>
              </div>
              <div className="tabular-nums rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 text-xs font-bold text-emerald-950">
                <div className="font-black">(1/d) ÷ Whole = 1 / (d × Whole)</div>
                <div className="mt-0.5 text-[11px] font-medium text-emerald-900">
                  Each share is a smaller unit fraction
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-2 text-[11px] font-bold text-[var(--ink-muted)]">
                Slices stay whole numbers; sharing a fraction makes smaller pieces.
              </div>
            </>
          ) : mode === 'guided' && activeDivPhase === 'sliceCount'
            ? [2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onSelectValue?.('sliceCount', String(n))}
                  className="tabular-nums flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--ink)] transition hover:border-teal-500 hover:bg-teal-50/60"
                >
                  <span>{divSol.kind === 'whole-by-unit' ? `1/${n} pieces` : `${n} shares`}</span>
                  <span className="font-black">{n}</span>
                </button>
              ))
            : Array.from({
                length: mode === 'demo' ? divSol.whole : Math.max(divSol.whole, 6),
              }).map((_, idx) => {
                const k = idx + 1;
                const valueStr =
                  divSol.kind === 'whole-by-unit'
                    ? String(k * divSol.unitDen)
                    : k === 1
                      ? `1/${divSol.unitDen}`
                      : `1/${k * divSol.unitDen}`;
                const leftLabel =
                  divSol.kind === 'whole-by-unit'
                    ? `${k} ${k === 1 ? 'whole' : 'wholes'}`
                    : `1/${divSol.unitDen} ÷ ${k}`;
                const rightLabel =
                  divSol.kind === 'whole-by-unit' ? `= ${k * divSol.unitDen} pcs` : `= ${valueStr}`;
                const isSpotlit = spotlightKey === `row-${k}`;

                return (
                  <button
                    key={k}
                    type="button"
                    disabled={!clickable}
                    onClick={() => onSelectValue?.(`row-${k}`, valueStr)}
                    className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                      isSpotlit
                        ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                    } ${clickable ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
                  >
                    <span>{leftLabel}</span>
                    <span className="font-black">{rightLabel}</span>
                  </button>
                );
              })}
        </div>
      )}

      <p className="mt-2 text-[11px] font-medium leading-snug text-amber-950/90">
        {mode === 'guided'
          ? tab === 'scaling'
            ? activeScalePhase === 'compareOne'
              ? 'Tap a rule to select < 1, = 1, or > 1!'
              : 'Tap a rule to predict Less, Equal, or Greater!'
            : 'Tap the highlighted row (or a table row) to fill your step!'
          : mode === 'demo'
            ? 'Tap any row to spotlight that piece of the model.'
            : 'Quick reference chart while you sprint.'}
      </p>
    </aside>
  );
}
