import type { BoxDivisionSolution, DivisionStepPhase } from '../../math/boxDivision.ts';

export interface BoxColumnVisibility {
  showQuotient: boolean;
  showCarryIn: boolean;
  showProduct: boolean;
  showRemainder: boolean;
  showCarryOutArrow: boolean;
}

interface BoxAreaBoardProps {
  solution: BoxDivisionSolution;
  activeBoxIndex?: number | null;
  activePhase?: DivisionStepPhase | null;
  visibility?: BoxColumnVisibility[];
  /** Used in Sprint mode for inline typing inside the active box */
  inlineInput?: {
    boxIndex: number;
    phase: 'divide' | 'multiply' | 'subtract';
    value: string;
    onChange: (val: string) => void;
    onSubmit: () => void;
    isError?: boolean;
  };
  /** Used in Explore mode for clicking columns/cells to toggle visibility */
  onToggleCell?: (boxIndex: number, cell: 'quotient' | 'product' | 'remainder' | 'carry' | 'column') => void;
  spotlightBoxIndex?: number | null;
  onSelectSpotlight?: (boxIndex: number) => void;
  showHeaderPhasePill?: boolean;
}

const PHASE_LABELS: Record<DivisionStepPhase, string> = {
  divide: 'DIVIDE',
  multiply: 'MULTIPLY',
  subtract: 'SUBTRACT',
  bringUp: 'BRING UP',
};

const PHASE_PILL_STYLES: Record<DivisionStepPhase, string> = {
  divide: 'border-emerald-300 bg-emerald-100 text-emerald-900',
  multiply: 'border-rose-300 bg-rose-100 text-rose-900',
  subtract: 'border-indigo-300 bg-indigo-100 text-indigo-900',
  bringUp: 'border-indigo-400 bg-indigo-600 text-white',
};

export function BoxAreaBoard({
  solution,
  activeBoxIndex = null,
  activePhase = null,
  visibility,
  inlineInput,
  onToggleCell,
  spotlightBoxIndex = null,
  onSelectSpotlight,
  showHeaderPhasePill = true,
}: BoxAreaBoardProps) {
  const getVis = (idx: number): BoxColumnVisibility =>
    visibility?.[idx] ?? {
      showQuotient: true,
      showCarryIn: true,
      showProduct: true,
      showRemainder: true,
      showCarryOutArrow: true,
    };

  const is4Digit = solution.digits === 4;

  return (
    <div className="w-full overflow-x-auto px-1 pb-2">
      <div
        className={`mx-auto flex items-center justify-start gap-2 sm:justify-center sm:gap-3 ${
          is4Digit ? 'min-w-[540px] sm:min-w-0' : 'min-w-[400px] sm:min-w-0'
        }`}
      >
        {/* Divisor Card */}
        <div className="flex shrink-0 flex-col items-center justify-center pt-10">
          <div className="role-amber flex min-w-[78px] flex-col items-center justify-center rounded-2xl border-2 px-3 py-3 shadow-sm sm:min-w-[92px] sm:py-4">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800/90">
              Divisor
            </span>
            <span className="tabular-nums text-2xl font-black leading-tight sm:text-3xl">
              {solution.divisor}
            </span>
          </div>
        </div>

        {/* Place-Value Columns */}
        <div className="relative flex flex-1 items-start justify-center gap-3 sm:gap-5">
          {solution.boxes.map((box, idx) => {
            const vis = getVis(idx);
            const isActive = activeBoxIndex === idx;
            const isSpotlight = spotlightBoxIndex === idx;
            const isInlineHere = inlineInput && inlineInput.boxIndex === idx;
            const hasCarryIn = box.carriedIn > 0 && vis.showCarryIn;
            const isDimmed =
              (activeBoxIndex !== null && activeBoxIndex !== idx && !isActive && idx > activeBoxIndex) ||
              (spotlightBoxIndex !== null && spotlightBoxIndex !== idx);

            const interactiveCell = Boolean(onToggleCell);

            return (
              <div
                key={box.place}
                className={`relative flex min-w-[106px] max-w-[146px] flex-1 flex-col items-center transition-opacity duration-200 ${
                  isDimmed ? 'opacity-70' : 'opacity-100'
                }`}
              >
                {/* Top short label + Quotient cell */}
                <span className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
                  {box.shortLabel}
                </span>

                <div className="mb-2.5 w-full">
                  {isInlineHere && inlineInput.phase === 'divide' ? (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      value={inlineInput.value}
                      onChange={(e) => inlineInput.onChange(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          inlineInput.onSubmit();
                        }
                      }}
                      autoFocus
                      aria-label={`Quotient digit for ${box.placeLabel}`}
                      className={`tabular-nums h-12 w-full rounded-xl border-2 text-center text-2xl font-black outline-none transition ${
                        inlineInput.isError
                          ? 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-300'
                          : 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-300/70'
                      }`}
                    />
                  ) : (
                    <button
                      type="button"
                      disabled={!interactiveCell}
                      onClick={() => onToggleCell?.(idx, 'quotient')}
                      aria-label={`${box.placeLabel} quotient ${vis.showQuotient ? box.quotientDigit : 'hidden'}`}
                      className={`tabular-nums flex h-12 w-full items-center justify-center rounded-xl border-2 text-2xl font-black transition ${
                        vis.showQuotient
                          ? 'role-emerald animate-step-pop shadow-xs'
                          : isActive && activePhase === 'divide'
                            ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-2 ring-emerald-300/70'
                            : 'border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-soft)]'
                      } ${interactiveCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                    >
                      {vis.showQuotient ? box.quotientDigit : '?'}
                    </button>
                  )}
                </div>

                {/* Main Place-Value Box Card */}
                <div
                  onClick={() => onSelectSpotlight?.(idx)}
                  className={`relative flex w-full flex-col rounded-2xl border-2 bg-white p-2.5 transition-all sm:p-3 ${
                    isActive
                      ? 'border-teal-600 shadow-[0_0_0_3px_rgba(15,118,110,0.16)]'
                      : isSpotlight
                        ? 'border-amber-500 shadow-[0_0_0_3px_rgba(245,158,11,0.22)]'
                        : 'border-[var(--border-warm)] shadow-xs'
                  } ${onSelectSpotlight ? 'cursor-pointer' : ''}`}
                >
                  {/* Header: properly spaced place name + phase pill */}
                  <div className="mb-2 flex min-h-[20px] flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      {box.placeLabel}
                    </span>
                    {showHeaderPhasePill && isActive && activePhase && (
                      <span
                        className={`rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider leading-none ${PHASE_PILL_STYLES[activePhase]}`}
                      >
                        {PHASE_LABELS[activePhase]}
                      </span>
                    )}
                    {!isActive && box.carriedIn > 0 && vis.showCarryIn && (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-indigo-700">
                        +{box.carriedIn}
                      </span>
                    )}
                  </div>

                  {/* Working Value Row (Carried digit in indigo + Original digit in slate) */}
                  <button
                    type="button"
                    disabled={!interactiveCell}
                    onClick={(e) => {
                      if (interactiveCell) {
                        e.stopPropagation();
                        onToggleCell?.(idx, 'carry');
                      }
                    }}
                    className={`tabular-nums flex h-12 w-full items-center justify-center rounded-xl border-2 text-2xl font-black tracking-wide transition ${
                      isActive && activePhase === 'divide'
                        ? 'border-teal-600 bg-slate-50'
                        : 'role-slate'
                    } ${interactiveCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                    aria-label={`${box.placeLabel} working value ${hasCarryIn ? box.workingValue : box.originalDigit}`}
                  >
                    {hasCarryIn && (
                      <span className="animate-carry-in mr-0.5 rounded-md bg-indigo-100 px-1 text-indigo-800">
                        {box.carriedIn}
                      </span>
                    )}
                    <span className="text-slate-900">{box.originalDigit}</span>
                  </button>

                  {/* Subtraction / Product Row */}
                  <div className="mt-2.5 border-b-2 border-slate-300 pb-2">
                    {isInlineHere && inlineInput.phase === 'multiply' ? (
                      <div className="flex items-center gap-1">
                        <span className="text-lg font-black text-rose-700">−</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          value={inlineInput.value}
                          onChange={(e) => inlineInput.onChange(e.target.value.replace(/[^\d]/g, ''))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              inlineInput.onSubmit();
                            }
                          }}
                          autoFocus
                          aria-label={`Product to subtract in ${box.placeLabel}`}
                          className={`tabular-nums h-10 w-full rounded-lg border-2 text-center text-xl font-black outline-none ${
                            inlineInput.isError
                              ? 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-300'
                              : 'border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-200'
                          }`}
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!interactiveCell}
                        onClick={(e) => {
                          if (interactiveCell) {
                            e.stopPropagation();
                            onToggleCell?.(idx, 'product');
                          }
                        }}
                        aria-label={`${box.placeLabel} product ${vis.showProduct ? box.product : 'hidden'}`}
                        className={`tabular-nums flex h-10 w-full items-center justify-center rounded-lg border text-lg font-extrabold transition ${
                          vis.showProduct
                            ? 'role-rose animate-step-pop border-rose-300'
                            : isActive && activePhase === 'multiply'
                              ? 'border-2 border-rose-400 bg-rose-50/70 text-rose-700 ring-2 ring-rose-200'
                              : 'border-transparent bg-transparent text-slate-400'
                        } ${interactiveCell ? 'cursor-pointer hover:bg-rose-50/60' : 'cursor-default'}`}
                      >
                        {vis.showProduct ? `− ${box.product}` : '− ?'}
                      </button>
                    )}
                  </div>

                  {/* Remainder Row */}
                  <div className="mt-2">
                    {isInlineHere && inlineInput.phase === 'subtract' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={inlineInput.value}
                        onChange={(e) => inlineInput.onChange(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            inlineInput.onSubmit();
                          }
                        }}
                        autoFocus
                        aria-label={`Remainder for ${box.placeLabel}`}
                        className={`tabular-nums h-10 w-full rounded-lg border-2 text-center text-xl font-black outline-none ${
                          inlineInput.isError
                            ? 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-300'
                            : 'border-indigo-500 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-200'
                        }`}
                      />
                    ) : (
                      <button
                        type="button"
                        disabled={!interactiveCell}
                        onClick={(e) => {
                          if (interactiveCell) {
                            e.stopPropagation();
                            onToggleCell?.(idx, 'remainder');
                          }
                        }}
                        aria-label={`${box.placeLabel} remainder ${vis.showRemainder ? box.remainder : 'hidden'}`}
                        className={`tabular-nums flex h-10 w-full items-center justify-center rounded-lg border-2 text-lg font-black transition ${
                          vis.showRemainder
                            ? 'role-indigo animate-step-pop'
                            : isActive && activePhase === 'subtract'
                              ? 'border-indigo-400 bg-indigo-50/70 text-indigo-700 ring-2 ring-indigo-200'
                              : 'border-dashed border-slate-200 bg-slate-50 text-slate-400'
                        } ${interactiveCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                      >
                        {vis.showRemainder ? box.remainder : '?'}
                      </button>
                    )}
                  </div>

                  {/* Label final remainder badge under Ones box */}
                  {idx === solution.boxes.length - 1 && vis.showRemainder && (
                    <span className="mt-1.5 text-center text-[10px] font-bold uppercase tracking-wide text-indigo-700">
                      {box.remainder === 0 ? 'Exact' : `Final R = ${box.remainder}`}
                    </span>
                  )}
                </div>

                {/* Curved SVG Carry Arrow to the next box */}
                {box.carriesOutToNext && (vis.showCarryOutArrow || (isActive && activePhase === 'bringUp')) && (
                  <svg
                    viewBox="0 0 36 128"
                    className={`pointer-events-none absolute -right-[22px] top-[118px] z-10 h-[126px] w-[30px] sm:-right-[26px] ${
                      isActive && activePhase === 'bringUp' ? 'opacity-100' : 'opacity-85'
                    }`}
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 4 114 C 18 114, 14 22, 30 16"
                      stroke={isActive && activePhase === 'bringUp' ? '#4F46E5' : '#6366F1'}
                      strokeWidth={isActive && activePhase === 'bringUp' ? '3.2' : '2.4'}
                      strokeDasharray={vis.showCarryOutArrow ? undefined : '4 4'}
                      strokeLinecap="round"
                    />
                    <path
                      d="M 23 11 L 31 16 L 24 23"
                      stroke={isActive && activePhase === 'bringUp' ? '#4F46E5' : '#6366F1'}
                      strokeWidth={isActive && activePhase === 'bringUp' ? '3.2' : '2.4'}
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
  );
}
