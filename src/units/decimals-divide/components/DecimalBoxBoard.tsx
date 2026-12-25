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

const PHASE_SHORT: Record<Exclude<DecimalDivPhase, 'shift'>, string> = {
  divide: 'DIV',
  multiply: 'MUL',
  subtract: 'SUB',
  bringUp: '↑',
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
    <div className="w-full overflow-x-auto pb-1">
      {/* Mobile compact Divisor pill above columns */}
      <div className="mb-2.5 flex justify-center @min-[640px]:hidden">
        <div className="role-amber inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-1 shadow-xs">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800/90">
            Divisor
          </span>
          <span className="tabular-nums text-lg font-black leading-none">
            {solution.shiftedDivisor}
          </span>
        </div>
      </div>

      <div className="mx-auto flex w-full items-start justify-center gap-2 @min-[640px]:gap-3">
        {/* Desktop left-side Divisor tile */}
        <div className="hidden shrink-0 flex-col items-center justify-center pt-10 @min-[640px]:flex">
          <div className="role-amber flex min-w-[86px] flex-col items-center justify-center rounded-2xl border-2 px-3 py-4 shadow-sm">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800/90">
              Divisor
            </span>
            <span className="tabular-nums text-3xl font-black leading-tight">
              {solution.shiftedDivisor}
            </span>
          </div>
        </div>

        {/* Decimal Place-Value Boxes with anchored decimal point */}
        <div className="relative flex w-full flex-1 items-start justify-center gap-1.5 @min-[640px]:gap-3.5">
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
              <div key={box.index} className="flex min-w-0 flex-1 items-start gap-1.5 @min-[640px]:max-w-[164px] @min-[640px]:gap-3.5">
                <div className="relative flex min-w-0 flex-1 flex-col items-center">
                  <span className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)] @min-[640px]:text-[11px]">
                    {box.shortLabel}
                  </span>

                  {/* Quotient digit box */}
                  <button
                    type="button"
                    disabled={!interactive}
                    onClick={() => onToggleCell?.(idx, 'quotient')}
                    aria-label={`${box.placeLabel} quotient ${vis.showQuotient ? box.quotientDigit : 'hidden'}`}
                    className={`tabular-nums mb-2 flex h-11 w-full items-center justify-center rounded-xl border-2 text-xl font-black transition @min-[640px]:mb-2.5 @min-[640px]:h-12 @min-[640px]:text-2xl ${
                      vis.showQuotient
                        ? 'role-emerald animate-step-pop shadow-xs'
                        : isActive && activePhase === 'divide'
                          ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-2 ring-emerald-300/70'
                          : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
                    } ${interactive ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                  >
                    {vis.showQuotient ? box.quotientDigit : '?'}
                  </button>

                  {/* Box Card */}
                  <div
                    className={`relative flex w-full flex-col rounded-2xl border-2 bg-white p-1.5 transition @min-[640px]:p-3 ${
                      isActive
                        ? 'border-teal-600 shadow-[0_0_0_3px_rgba(15,118,110,0.16)]'
                        : box.isAnnexedZero
                          ? 'border-dashed border-indigo-400 bg-indigo-50/20'
                          : 'border-[var(--border-warm)] shadow-xs'
                    }`}
                  >
                    <div className="mb-1.5 flex min-h-[18px] flex-wrap items-center justify-between gap-x-1 gap-y-0.5 @min-[640px]:mb-2 @min-[640px]:min-h-[20px] @min-[640px]:gap-x-2">
                      <span className="text-[9px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)] @min-[640px]:text-[10px]">
                        <span className="@min-[640px]:hidden">{box.shortLabel}</span>
                        <span className="hidden @min-[640px]:inline">{box.placeLabel}</span>
                      </span>
                      {isActive && activePhase && activePhase !== 'shift' && (
                        <span
                          className={`rounded-full border px-1 py-0.5 text-[8px] font-extrabold uppercase leading-none tracking-wider @min-[640px]:px-1.5 @min-[640px]:text-[9px] ${PHASE_PILL[activePhase]}`}
                        >
                          <span className="@min-[640px]:hidden">{PHASE_SHORT[activePhase]}</span>
                          <span className="hidden @min-[640px]:inline">{PHASE_LABELS[activePhase]}</span>
                        </span>
                      )}
                      {!isActive && box.isAnnexedZero && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-1 py-0.5 text-[8px] font-bold text-indigo-700 @min-[640px]:px-1.5 @min-[640px]:text-[9px]">
                          +0
                        </span>
                      )}
                    </div>

                    {/* Working value */}
                    <button
                      type="button"
                      disabled={!interactive}
                      onClick={() => onToggleCell?.(idx, 'carry')}
                      className={`tabular-nums flex min-h-[44px] w-full items-center justify-center rounded-xl border-2 text-lg font-black transition @min-[640px]:h-12 @min-[640px]:text-2xl ${
                        isActive && activePhase === 'divide'
                          ? 'border-teal-600 bg-slate-50'
                          : box.isAnnexedZero
                            ? 'border-dashed border-indigo-300 bg-indigo-50/50 text-indigo-900'
                            : 'role-slate'
                      }`}
                    >
                      {hasCarryIn && (
                        <span className="animate-carry-in mr-0.5 rounded bg-indigo-100 px-0.5 text-indigo-800 @min-[640px]:rounded-md @min-[640px]:px-1">
                          {box.carriedIn}
                        </span>
                      )}
                      <span>{box.originalDigit}</span>
                    </button>

                    {/* Subtraction row */}
                    <div className="mt-1.5 border-b-2 border-slate-300 pb-1.5 @min-[640px]:mt-2.5 @min-[640px]:pb-2">
                      <button
                        type="button"
                        disabled={!interactive}
                        onClick={() => onToggleCell?.(idx, 'product')}
                        className={`tabular-nums flex min-h-[44px] w-full items-center justify-center rounded-lg border-2 text-sm font-extrabold transition @min-[640px]:text-lg ${
                          vis.showProduct
                            ? 'role-rose animate-step-pop border-rose-300'
                            : isActive && activePhase === 'multiply'
                              ? 'border-rose-400 bg-rose-50/70 text-rose-700 ring-2 ring-rose-200'
                              : 'border-dashed border-rose-300/80 bg-rose-50/35 text-rose-700/80'
                        }`}
                      >
                        {vis.showProduct ? `−${box.product}` : '− ?'}
                      </button>
                    </div>

                    {/* Remainder row */}
                    <button
                      type="button"
                      disabled={!interactive}
                      onClick={() => onToggleCell?.(idx, 'remainder')}
                      className={`tabular-nums mt-1.5 flex min-h-[44px] w-full items-center justify-center rounded-lg border-2 text-sm font-black transition @min-[640px]:mt-2 @min-[640px]:text-lg ${
                        vis.showRemainder
                          ? 'role-indigo animate-step-pop'
                          : isActive && activePhase === 'subtract'
                            ? 'border-indigo-400 bg-indigo-50/70 text-indigo-700 ring-2 ring-indigo-200'
                            : 'border-dashed border-indigo-300/80 bg-indigo-50/35 text-indigo-700/80'
                      }`}
                    >
                      {vis.showRemainder ? box.remainder : '?'}
                    </button>

                    {idx === solution.boxes.length - 1 && vis.showRemainder && (
                      <span className="mt-1 text-center text-[9px] font-bold uppercase tracking-wide text-emerald-700 @min-[640px]:mt-1.5 @min-[640px]:text-[10px]">
                        Exact!
                      </span>
                    )}
                  </div>

                  {/* Curved SVG Carry Arrow */}
                  {box.carriesOutToNext && box.remainder > 0 && (vis.showCarryOutArrow || (isActive && activePhase === 'bringUp')) && (
                    <svg
                      viewBox="0 0 36 128"
                      className="pointer-events-none absolute -right-[12px] top-[98px] z-10 h-[108px] w-[18px] @min-[640px]:-right-[22px] @min-[640px]:top-[116px] @min-[640px]:h-[126px] @min-[640px]:w-[28px]"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 4 114 C 18 114, 14 22, 30 16"
                        stroke="#4F46E5"
                        strokeWidth={isActive && activePhase === 'bringUp' ? '3.4' : '2.6'}
                        strokeDasharray={vis.showCarryOutArrow ? undefined : '4 4'}
                        strokeLinecap="round"
                      />
                      <path
                        d="M 23 11 L 31 16 L 24 23"
                        stroke="#4F46E5"
                        strokeWidth={isActive && activePhase === 'bringUp' ? '3.4' : '2.6'}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>

                {/* Floating Decimal Point column connecting dividend straight up to quotient */}
                {showDecimalAfter && (
                  <div className="flex w-4 shrink-0 flex-col items-center pt-5 @min-[640px]:w-8" aria-label="Decimal point aligned straight up">
                    <span className="h-3.5 w-3.5 rounded-full bg-emerald-600 shadow-sm ring-2 ring-emerald-200 @min-[640px]:h-4 @min-[640px]:w-4 @min-[640px]:ring-4" />
                    <div className="my-2 h-20 w-[2px] border-l-2 border-dashed border-emerald-400 @min-[640px]:h-24" />
                    <span className="h-3 w-3 rounded-full bg-slate-900 shadow-sm ring-2 ring-slate-200 @min-[640px]:h-3.5 @min-[640px]:w-3.5 @min-[640px]:ring-4" />
                    <span className="mt-1 whitespace-nowrap text-[8px] font-extrabold uppercase tracking-tight text-emerald-800 @min-[640px]:mt-1.5 @min-[640px]:text-[9px]">
                      <span className="@min-[640px]:hidden">↑</span>
                      <span className="hidden @min-[640px]:inline">Float ↑</span>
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
