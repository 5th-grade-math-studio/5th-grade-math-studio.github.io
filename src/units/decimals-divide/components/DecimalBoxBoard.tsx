import type { DecimalDivisionSolution, DecimalDivPhase } from '../../../math/decimalsDivide.ts';

export interface DecBoxVis {
  showQuotient: boolean;
  showCarryIn: boolean;
  showProduct: boolean;
  showRemainder: boolean;
  showCarryOutArrow: boolean;
}

interface DecimalBoxBoardProps {
  solution: DecimalDivisionSolution;
  visibility: DecBoxVis[];
  activeBoxIndex?: number | null;
  activePhase?: DecimalDivPhase | null;
  onToggleCell?: (boxIndex: number, cell: 'quotient' | 'product' | 'remainder' | 'carry') => void;
}

const PHASE_LABELS: Record<Exclude<DecimalDivPhase, 'shift'>, string> = {
  divide: 'DIVIDE',
  multiply: 'MULTIPLY',
  subtract: 'SUBTRACT',
  bringUp: 'BRING UP',
};

const PHASE_PILL: Record<Exclude<DecimalDivPhase, 'shift'>, string> = {
  divide: 'border-emerald-300 bg-emerald-100 text-emerald-900',
  multiply: 'border-rose-300 bg-rose-100 text-rose-900',
  subtract: 'border-indigo-300 bg-indigo-100 text-indigo-900',
  bringUp: 'border-indigo-400 bg-indigo-600 text-white',
};

export function DecimalBoxBoard({
  solution,
  visibility,
  activeBoxIndex = null,
  activePhase = null,
  onToggleCell,
}: DecimalBoxBoardProps) {
  const interactive = Boolean(onToggleCell);

  return (
    <div className="w-full overflow-x-auto px-1 pb-2">
      <div
        className={`mx-auto flex items-center justify-start gap-2 sm:justify-center sm:gap-3 ${
          solution.boxes.length >= 4 ? 'min-w-[520px] sm:min-w-0' : 'min-w-[390px] sm:min-w-0'
        }`}
      >
        {/* Divisor tile */}
        <div className="flex shrink-0 flex-col items-center justify-center pt-10">
          <div className="role-amber flex min-w-[74px] flex-col items-center justify-center rounded-2xl border-2 px-3 py-3 shadow-sm sm:min-w-[86px] sm:py-4">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800/90">
              Divisor
            </span>
            <span className="tabular-nums text-2xl font-black leading-tight sm:text-3xl">
              {solution.shiftedDivisor}
            </span>
          </div>
        </div>

        {/* Decimal Place-Value Boxes with anchored decimal point */}
        <div className="relative flex flex-1 items-start justify-start gap-2.5 sm:justify-center sm:gap-4">
          {solution.boxes.map((box, idx) => {
            const vis = visibility[idx] ?? {
              showQuotient: true,
              showCarryIn: true,
              showProduct: true,
              showRemainder: true,
              showCarryOutArrow: true,
            };
            const isActive = activeBoxIndex === idx;
            const hasCarryIn = box.carriedIn > 0 && vis.showCarryIn;
            const showDecimalAfter = solution.decimalAfterBoxIndex === idx;

            return (
              <div key={box.index} className="flex items-start gap-2.5 sm:gap-4">
                <div className="relative flex min-w-[100px] max-w-[138px] flex-1 flex-col items-center">
                  <span className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                    {box.shortLabel}
                  </span>

                  {/* Quotient digit box */}
                  <button
                    type="button"
                    disabled={!interactive}
                    onClick={() => onToggleCell?.(idx, 'quotient')}
                    aria-label={`${box.placeLabel} quotient ${vis.showQuotient ? box.quotientDigit : 'hidden'}`}
                    className={`tabular-nums mb-2.5 flex h-12 w-full items-center justify-center rounded-xl border-2 text-2xl font-black transition ${
                      vis.showQuotient
                        ? 'role-emerald animate-step-pop shadow-xs'
                        : isActive && activePhase === 'divide'
                          ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-2 ring-emerald-300/70'
                          : 'border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-soft)]'
                    } ${interactive ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                  >
                    {vis.showQuotient ? box.quotientDigit : '?'}
                  </button>

                  {/* Box Card */}
                  <div
                    className={`relative flex w-full flex-col rounded-2xl border-2 bg-white p-2.5 transition sm:p-3 ${
                      isActive
                        ? 'border-teal-600 shadow-[0_0_0_3px_rgba(15,118,110,0.16)]'
                        : box.isAnnexedZero
                          ? 'border-dashed border-indigo-400 bg-indigo-50/20'
                          : 'border-[var(--border-warm)] shadow-xs'
                    }`}
                  >
                    <div className="mb-2 flex min-h-[20px] flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                        {box.placeLabel}
                      </span>
                      {isActive && activePhase && activePhase !== 'shift' && (
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold uppercase leading-none tracking-wider ${PHASE_PILL[activePhase]}`}
                        >
                          {PHASE_LABELS[activePhase]}
                        </span>
                      )}
                      {!isActive && box.isAnnexedZero && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700">
                          Annex 0
                        </span>
                      )}
                    </div>

                    {/* Working value */}
                    <button
                      type="button"
                      disabled={!interactive}
                      onClick={() => onToggleCell?.(idx, 'carry')}
                      className={`tabular-nums flex h-12 w-full items-center justify-center rounded-xl border-2 text-2xl font-black transition ${
                        isActive && activePhase === 'divide'
                          ? 'border-teal-600 bg-slate-50'
                          : box.isAnnexedZero
                            ? 'border-dashed border-indigo-300 bg-indigo-50/50 text-indigo-900'
                            : 'role-slate'
                      }`}
                    >
                      {hasCarryIn && (
                        <span className="animate-carry-in mr-0.5 rounded-md bg-indigo-100 px-1 text-indigo-800">
                          {box.carriedIn}
                        </span>
                      )}
                      <span>{box.originalDigit}</span>
                    </button>

                    {/* Subtraction row */}
                    <div className="mt-2.5 border-b-2 border-slate-300 pb-2">
                      <button
                        type="button"
                        disabled={!interactive}
                        onClick={() => onToggleCell?.(idx, 'product')}
                        className={`tabular-nums flex h-10 w-full items-center justify-center rounded-lg border text-lg font-extrabold transition ${
                          vis.showProduct
                            ? 'role-rose animate-step-pop border-rose-300'
                            : isActive && activePhase === 'multiply'
                              ? 'border-2 border-rose-400 bg-rose-50/70 text-rose-700 ring-2 ring-rose-200'
                              : 'border-transparent text-slate-400'
                        }`}
                      >
                        {vis.showProduct ? `− ${box.product}` : '− ?'}
                      </button>
                    </div>

                    {/* Remainder row */}
                    <button
                      type="button"
                      disabled={!interactive}
                      onClick={() => onToggleCell?.(idx, 'remainder')}
                      className={`tabular-nums mt-2 flex h-10 w-full items-center justify-center rounded-lg border-2 text-lg font-black transition ${
                        vis.showRemainder
                          ? 'role-indigo animate-step-pop'
                          : isActive && activePhase === 'subtract'
                            ? 'border-indigo-400 bg-indigo-50/70 text-indigo-700 ring-2 ring-indigo-200'
                            : 'border-dashed border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                    >
                      {vis.showRemainder ? box.remainder : '?'}
                    </button>

                    {idx === solution.boxes.length - 1 && vis.showRemainder && (
                      <span className="mt-1.5 text-center text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                        Exact! (R = 0)
                      </span>
                    )}
                  </div>

                  {/* Curved SVG Carry Arrow */}
                  {box.carriesOutToNext && (vis.showCarryOutArrow || (isActive && activePhase === 'bringUp')) && (
                    <svg
                      viewBox="0 0 36 128"
                      className="pointer-events-none absolute -right-[22px] top-[116px] z-10 h-[126px] w-[30px]"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 4 114 C 18 114, 14 22, 30 16"
                        stroke="#4F46E5"
                        strokeWidth={isActive && activePhase === 'bringUp' ? '3.2' : '2.4'}
                        strokeDasharray={vis.showCarryOutArrow ? undefined : '4 4'}
                        strokeLinecap="round"
                      />
                      <path
                        d="M 23 11 L 31 16 L 24 23"
                        stroke="#4F46E5"
                        strokeWidth={isActive && activePhase === 'bringUp' ? '3.2' : '2.4'}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>

                {/* Floating Decimal Point column connecting dividend straight up to quotient */}
                {showDecimalAfter && (
                  <div className="flex flex-col items-center pt-5" aria-label="Decimal point aligned straight up">
                    <span className="h-4 w-4 rounded-full bg-emerald-600 shadow-sm ring-4 ring-emerald-200" />
                    <div className="my-2 h-24 w-[2px] border-l-2 border-dashed border-emerald-400" />
                    <span className="h-3.5 w-3.5 rounded-full bg-slate-900 shadow-sm ring-4 ring-slate-200" />
                    <span className="mt-1.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Float ↑
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
