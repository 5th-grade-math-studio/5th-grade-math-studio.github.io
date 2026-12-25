import { formatInt, type G4DivideSolution, type G4DivStepPhase } from '../../../math/g4MultiDigitOps.ts';

export interface G4DivColumnVisibility {
  showQuotient: boolean;
  showCarryIn: boolean;
  showProduct: boolean;
  showRemainder: boolean;
  showCarryOut: boolean;
}

interface G4BoxDivisionBoardProps {
  solution: G4DivideSolution;
  visibility?: G4DivColumnVisibility[];
  activeBoxIndex?: number | null;
  activePhase?: G4DivStepPhase | null;
  onToggleCell?: (boxIndex: number, cell: 'quotient' | 'carry' | 'product' | 'remainder') => void;
  showAnswerSummary?: boolean;
}

const GRID_COLS_CLASS: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
};

const PHASE_BADGE: Record<G4DivStepPhase, { label: string; cls: string }> = {
  divide: { label: 'DIV', cls: 'border-emerald-300 bg-emerald-100 text-emerald-900' },
  multiply: { label: 'MUL', cls: 'border-rose-300 bg-rose-100 text-rose-900' },
  subtract: { label: 'SUB', cls: 'border-indigo-300 bg-indigo-100 text-indigo-900' },
  bringUp: { label: 'CARRY', cls: 'border-indigo-400 bg-indigo-600 text-white' },
};

export function G4BoxDivisionBoard({
  solution,
  visibility,
  activeBoxIndex = null,
  activePhase = null,
  onToggleCell,
  showAnswerSummary = false,
}: G4BoxDivisionBoardProps) {
  const getVis = (idx: number): G4DivColumnVisibility =>
    visibility?.[idx] ?? {
      showQuotient: true,
      showCarryIn: true,
      showProduct: true,
      showRemainder: true,
      showCarryOut: true,
    };

  const gridClass = GRID_COLS_CLASS[solution.digits] ?? 'grid-cols-3';
  const interactive = Boolean(onToggleCell);

  return (
    <div className="min-w-0 space-y-3">
      {/* Mobile Divisor Pill */}
      <div className="flex justify-center @min-[640px]:hidden">
        <div className="role-amber inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-1 shadow-xs">
          <span className="text-xs font-extrabold uppercase tracking-wider">Divisor</span>
          <span className="tabular-nums text-lg font-black leading-none">{solution.divisor}</span>
        </div>
      </div>

      <div className="min-w-0 w-full overflow-x-auto px-1 pb-1">
        <div className="flex w-full items-start justify-start gap-2.5 @min-[640px]:justify-center @min-[640px]:gap-3">
          {/* Desktop Left Divisor Card */}
          <div className="hidden shrink-0 flex-col items-center pt-10 @min-[640px]:flex">
            <div className="role-amber flex min-w-[78px] flex-col items-center justify-center rounded-2xl border-2 px-3 py-4 shadow-xs">
              <span className="text-xs font-extrabold uppercase tracking-wider">Divisor</span>
              <span className="tabular-nums text-3xl font-black leading-tight">
                {solution.divisor}
              </span>
            </div>
          </div>

          {/* Place-Value Columns Grid */}
          <div className={`grid min-w-[290px] flex-1 max-w-[640px] gap-2.5 @min-[640px]:gap-5 ${gridClass}`}>
            {solution.boxes.map((box, idx) => {
              const vis = getVis(idx);
              const isActive = activeBoxIndex === idx;
              const showCarryIn = box.carriedIn > 0 && vis.showCarryIn;
              const phaseInfo = isActive && activePhase ? PHASE_BADGE[activePhase] : null;
              const showArrow =
                box.carriesOutToNext &&
                (vis.showCarryOut || (isActive && activePhase === 'bringUp'));

              return (
                <div key={box.place} className="relative flex min-w-0 flex-col items-center">
                  {/* Top Place Label + Quotient Box (role-emerald) */}
                  <span className="mb-1 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
                    {box.shortLabel}
                  </span>
                  <button
                    type="button"
                    disabled={!interactive}
                    onClick={() => onToggleCell?.(idx, 'quotient')}
                    aria-label={`${box.placeLabel} quotient ${vis.showQuotient ? box.quotientDigit : 'hidden'}`}
                    className={`tabular-nums mb-2 flex min-h-[44px] w-full items-center justify-center rounded-xl border-2 text-xl font-black transition @min-[640px]:min-h-[48px] @min-[640px]:text-2xl ${
                      vis.showQuotient
                        ? 'role-emerald animate-step-pop shadow-xs'
                        : isActive && activePhase === 'divide'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-400/70'
                          : 'border-dashed border-emerald-400 bg-emerald-50/45 text-emerald-800'
                    } ${interactive ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                  >
                    {vis.showQuotient ? box.quotientDigit : '?'}
                  </button>

                  {/* Place-Value Column Card */}
                  <div
                    className={`flex w-full flex-col rounded-2xl border-2 bg-white p-2 transition-all @min-[640px]:p-2.5 ${
                      isActive
                        ? 'border-indigo-600 shadow-[0_0_0_3px_rgba(79,70,229,0.16)]'
                        : 'border-[var(--border-warm)] shadow-xs'
                    }`}
                  >
                    {/* Header: properly spaced place name + phase/carry badge */}
                    <div className="mb-1.5 flex min-h-[24px] flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                        <span className="@min-[640px]:hidden">{box.shortLabel}</span>
                        <span className="hidden @min-[640px]:inline">{box.placeLabel}</span>
                      </span>
                      {phaseInfo ? (
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-xs font-extrabold uppercase leading-none ${phaseInfo.cls}`}
                        >
                          {phaseInfo.label}
                        </span>
                      ) : showCarryIn ? (
                        <span className="role-indigo tabular-nums rounded-full border px-1.5 py-0.5 text-xs font-extrabold leading-none">
                          ↗{box.carriedIn}
                        </span>
                      ) : null}
                    </div>

                    {/* Working Value (role-slate) */}
                    <button
                      type="button"
                      disabled={!interactive}
                      onClick={() => onToggleCell?.(idx, 'carry')}
                      aria-label={`${box.placeLabel} working value ${showCarryIn ? box.workingValue : box.originalDigit}`}
                      className={`role-slate tabular-nums flex min-h-[44px] w-full items-center justify-center rounded-xl border-2 text-lg font-black transition @min-[640px]:min-h-[48px] @min-[640px]:text-2xl ${
                        isActive && activePhase === 'divide' ? 'ring-2 ring-indigo-500/70' : ''
                      } ${interactive ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                    >
                      {showCarryIn && (
                        <span className="role-indigo animate-carry-in mr-0.5 rounded-md border px-1 text-base font-black @min-[640px]:text-xl">
                          {box.carriedIn}
                        </span>
                      )}
                      <span>{box.originalDigit}</span>
                    </button>

                    {/* Subtracted Product (role-rose) */}
                    <div className="mt-2 border-b-2 border-slate-300 pb-2">
                      <button
                        type="button"
                        disabled={!interactive}
                        onClick={() => onToggleCell?.(idx, 'product')}
                        aria-label={`${box.placeLabel} product ${vis.showProduct ? box.product : 'hidden'}`}
                        className={`tabular-nums flex min-h-[44px] w-full items-center justify-center rounded-lg border-2 text-sm font-extrabold transition @min-[640px]:text-lg ${
                          vis.showProduct
                            ? 'role-rose animate-step-pop'
                            : isActive && activePhase === 'multiply'
                              ? 'border-rose-400 bg-rose-50 text-rose-800 ring-2 ring-rose-300'
                              : 'border-dashed border-rose-300 bg-rose-50/45 text-rose-800'
                        } ${interactive ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                      >
                        {vis.showProduct ? `−${box.product}` : '− ?'}
                      </button>
                    </div>

                    {/* Remainder / Carry-Up (role-indigo with ↗) */}
                    <div className="mt-2">
                      <button
                        type="button"
                        disabled={!interactive}
                        onClick={() => onToggleCell?.(idx, 'remainder')}
                        aria-label={`${box.placeLabel} remainder ${vis.showRemainder ? box.remainder : 'hidden'}`}
                        className={`tabular-nums flex min-h-[44px] w-full items-center justify-center gap-1 rounded-lg border-2 text-sm font-black transition @min-[640px]:text-lg ${
                          vis.showRemainder
                            ? 'role-indigo animate-step-pop'
                            : isActive && activePhase === 'subtract'
                              ? 'border-indigo-400 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-300'
                              : 'border-dashed border-indigo-300 bg-indigo-50/45 text-indigo-800'
                        } ${
                          isActive && activePhase === 'bringUp' ? 'ring-2 ring-indigo-500' : ''
                        } ${interactive ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                      >
                        {vis.showRemainder ? (
                          <>
                            <span>{box.remainder}</span>
                            {box.carriesOutToNext && (vis.showCarryOut || (isActive && activePhase === 'bringUp')) && (
                              <span className="text-xs font-black" aria-hidden="true">
                                ↗
                              </span>
                            )}
                          </>
                        ) : (
                          '?'
                        )}
                      </button>
                    </div>

                    {/* Emerald r < d ✓ check badge derived from completed subtract step */}
                    {vis.showRemainder && (
                      <div
                        aria-label={`${box.placeLabel} check ${box.remainder} less than ${solution.divisor} verified`}
                        className="tabular-nums animate-step-pop mt-1.5 flex w-full items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 px-1.5 py-1 text-xs font-extrabold text-emerald-900"
                      >
                        <span className="@min-[640px]:hidden">{box.remainder}&lt;{solution.divisor} ✓</span>
                        <span className="hidden @min-[640px]:inline">{box.remainder} &lt; {solution.divisor} ✓</span>
                      </div>
                    )}

                    {idx === solution.boxes.length - 1 && vis.showRemainder && (
                      <div className="tabular-nums mt-1.5 text-center text-xs font-extrabold uppercase tracking-wide text-indigo-800">
                        {box.remainder === 0 ? 'Exact (R 0)' : `Remainder: R ${box.remainder}`}
                      </div>
                    )}
                  </div>

                  {/* Curved SVG Carry-Up Arrow linking remainder to next column's tens digit */}
                  {showArrow && (
                    <svg
                      viewBox="0 0 84 36"
                      className="pointer-events-none absolute -right-6 top-[120px] z-10 h-6 w-12 @min-[640px]:-right-9 @min-[640px]:top-[132px] @min-[640px]:h-8 @min-[640px]:w-[74px]"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 6 30 C 28 30, 44 6, 76 8"
                        stroke={isActive && activePhase === 'bringUp' ? '#4338CA' : '#6366F1'}
                        strokeWidth={isActive && activePhase === 'bringUp' ? '3.4' : '2.8'}
                        strokeDasharray={vis.showCarryOut ? undefined : '5 4'}
                        strokeLinecap="round"
                      />
                      <path
                        d="M 69 3 L 78 8 L 71 15"
                        stroke={isActive && activePhase === 'bringUp' ? '#4338CA' : '#6366F1'}
                        strokeWidth={isActive && activePhase === 'bringUp' ? '3.4' : '2.8'}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Answer & Multiplication Check Strip */}
      {showAnswerSummary && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 py-2.5 text-xs font-bold @min-[640px]:text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--ink-soft)]">Quotient:</span>
            <span className="role-emerald tabular-nums rounded-lg border px-2.5 py-0.5 font-black">
              {formatInt(solution.dividend)} ÷ {solution.divisor} = {solution.answerLabel}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[var(--ink-soft)]">Check:</span>
            <span className="role-indigo tabular-nums rounded-lg border px-2.5 py-0.5 font-extrabold">
              {solution.checkFormula}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
