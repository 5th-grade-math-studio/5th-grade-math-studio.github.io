import type { BoxDivisionSolution, DivisionStepPhase } from '../../math/boxDivision.ts';

export interface BoxColumnVisibility {
  showQuotient: boolean;
  showCarryIn: boolean;
  showProduct: boolean;
  showRemainder: boolean;
  showCheckBadge: boolean;
  showCarryOutArrow: boolean;
  showFractionBadge?: boolean;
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
  onToggleCell?: (boxIndex: number, cell: 'quotient' | 'product' | 'remainder' | 'check' | 'carry' | 'column') => void;
  spotlightBoxIndex?: number | null;
  onSelectSpotlight?: (boxIndex: number) => void;
  showHeaderPhasePill?: boolean;
}

const PHASE_LABELS: Record<DivisionStepPhase, string> = {
  divide: 'DIVIDE',
  multiply: 'MULTIPLY',
  subtract: 'SUBTRACT',
  check: 'CHECK',
  bringUp: 'BRING UP',
  fractionRemainder: 'FRACTION',
};

const PHASE_SHORT: Record<DivisionStepPhase, string> = {
  divide: 'DIV',
  multiply: 'MUL',
  subtract: 'SUB',
  check: 'CHK',
  bringUp: '↑',
  fractionRemainder: 'r/d',
};

const PHASE_PILL_STYLES: Record<DivisionStepPhase, string> = {
  divide: 'border-emerald-300 bg-emerald-100 text-emerald-900',
  multiply: 'border-rose-300 bg-rose-100 text-rose-900',
  subtract: 'border-indigo-300 bg-indigo-100 text-indigo-900',
  check: 'border-amber-400 bg-amber-100 text-amber-950',
  bringUp: 'border-indigo-400 bg-indigo-600 text-white',
  fractionRemainder: 'border-indigo-400 bg-indigo-100 text-indigo-950',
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
      showCheckBadge: true,
      showCarryOutArrow: true,
      showFractionBadge: true,
    };

  const is4Digit = solution.digits === 4;

  return (
    <div className="w-full overflow-x-auto pb-1">
      {/* Mobile compact Divisor pill above columns so all 3–4 boxes fit on screen */}
      <div className="mb-2.5 flex justify-center @min-[640px]:hidden">
        <div
          className={`role-amber inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-1 transition ${
            activePhase === 'check' || activePhase === 'fractionRemainder' ? 'ring-2 ring-amber-400 shadow-md' : 'shadow-xs'
          }`}
        >
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800/90">
            Divisor
          </span>
          <span className="tabular-nums text-lg font-black leading-none">
            {solution.divisor}
          </span>
        </div>
      </div>

      <div className="mx-auto flex w-full items-start justify-center gap-2 @min-[640px]:gap-3">
        {/* Desktop/Tablet left-side Divisor Card */}
        <div className="hidden shrink-0 flex-col items-center justify-center pt-10 @min-[640px]:flex">
          <div
            className={`role-amber flex min-w-[92px] flex-col items-center justify-center rounded-2xl border-2 px-3 py-4 transition ${
              activePhase === 'check' || activePhase === 'fractionRemainder' ? 'ring-2 ring-amber-400 shadow-md' : 'shadow-sm'
            }`}
          >
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800/90">
              Divisor
            </span>
            <span className="tabular-nums text-3xl font-black leading-tight">
              {solution.divisor}
            </span>
          </div>
        </div>

        {/* Place-Value Columns */}
        <div
          className={`relative flex w-full flex-1 items-start justify-center ${
            is4Digit ? 'gap-1.5 @min-[640px]:gap-4' : 'gap-2.5 @min-[640px]:gap-5'
          }`}
        >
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
                className={`relative flex min-w-0 flex-1 max-w-[146px] flex-col items-center transition-opacity duration-200 ${
                  isDimmed ? 'opacity-90' : 'opacity-100'
                }`}
              >
                {/* Top short label + Quotient cell */}
                <span className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)] @min-[640px]:text-[11px]">
                  {box.shortLabel}
                </span>

                <div className="mb-2 w-full @min-[640px]:mb-2.5">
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
                      className={`tabular-nums h-11 w-full rounded-xl border-2 text-center text-xl font-black focus-visible:ring-3 focus-visible:ring-teal-700/45 transition @min-[640px]:h-12 @min-[640px]:text-2xl ${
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
                      className={`tabular-nums flex h-11 w-full items-center justify-center rounded-xl border-2 text-xl font-black transition @min-[640px]:h-12 @min-[640px]:text-2xl ${
                        vis.showQuotient
                          ? 'role-emerald animate-step-pop shadow-xs'
                          : isActive && activePhase === 'divide'
                            ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-2 ring-emerald-300/70'
                            : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
                      } ${interactiveCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                    >
                      {vis.showQuotient ? box.quotientDigit : '?'}
                    </button>
                  )}
                </div>

                {/* Main Place-Value Box Card */}
                <div
                  onClick={() => onSelectSpotlight?.(idx)}
                  className={`relative flex w-full flex-col rounded-2xl border-2 bg-white p-1.5 transition-all @min-[640px]:p-3 ${
                    isActive
                      ? 'border-teal-600 shadow-[0_0_0_3px_rgba(15,118,110,0.16)]'
                      : isSpotlight
                        ? 'border-amber-500 shadow-[0_0_0_3px_rgba(245,158,11,0.22)]'
                        : 'border-[var(--border-warm)] shadow-xs'
                  } ${onSelectSpotlight ? 'cursor-pointer' : ''}`}
                >
                  {/* Header: properly spaced place name + phase pill */}
                  <div className="mb-1.5 flex min-h-[18px] flex-wrap items-center justify-between gap-x-1 gap-y-0.5 @min-[640px]:mb-2 @min-[640px]:min-h-[20px] @min-[640px]:gap-x-2">
                    <span className="text-[9px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)] @min-[640px]:text-[10px]">
                      <span className="@min-[640px]:hidden">{box.shortLabel}</span>
                      <span className="hidden @min-[640px]:inline">{box.placeLabel}</span>
                    </span>
                    {showHeaderPhasePill && isActive && activePhase && (
                      <span
                        className={`rounded-full border px-1 py-0.5 text-[8px] font-extrabold uppercase leading-none tracking-wider @min-[640px]:px-1.5 @min-[640px]:text-[9px] ${PHASE_PILL_STYLES[activePhase]}`}
                      >
                        <span className="@min-[640px]:hidden">{PHASE_SHORT[activePhase]}</span>
                        <span className="hidden @min-[640px]:inline">{PHASE_LABELS[activePhase]}</span>
                      </span>
                    )}
                    {!isActive && box.carriedIn > 0 && vis.showCarryIn && (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-1 py-0.5 text-[8px] font-bold uppercase text-indigo-700 @min-[640px]:px-1.5 @min-[640px]:text-[9px]">
                        ↗{box.carriedIn}
                      </span>
                    )}
                  </div>

                  {/* Working Value Row */}
                  <button
                    type="button"
                    disabled={!interactiveCell}
                    onClick={(e) => {
                      if (interactiveCell) {
                        e.stopPropagation();
                        onToggleCell?.(idx, 'carry');
                      }
                    }}
                    className={`tabular-nums flex min-h-[44px] w-full items-center justify-center rounded-xl border-2 text-lg font-black tracking-wide transition @min-[640px]:h-12 @min-[640px]:text-2xl ${
                      isActive && activePhase === 'divide'
                        ? 'border-teal-600 bg-slate-50'
                        : 'role-slate'
                    } ${interactiveCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                    aria-label={`${box.placeLabel} working value ${hasCarryIn ? box.workingValue : box.originalDigit}`}
                  >
                    {hasCarryIn && (
                      <span className="animate-carry-in mr-0.5 rounded bg-indigo-100 px-0.5 text-indigo-800 @min-[640px]:rounded-md @min-[640px]:px-1">
                        {box.carriedIn}
                      </span>
                    )}
                    <span className="text-slate-900">{box.originalDigit}</span>
                  </button>

                  {/* Subtraction / Product Row */}
                  <div className="mt-1.5 border-b-2 border-slate-300 pb-1.5 @min-[640px]:mt-2.5 @min-[640px]:pb-2">
                    {isInlineHere && inlineInput.phase === 'multiply' ? (
                      <div className="flex items-center gap-0.5 @min-[640px]:gap-1">
                        <span className="text-sm font-black text-rose-700 @min-[640px]:text-lg">−</span>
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
                          className={`tabular-nums h-9 w-full rounded-lg border-2 text-center text-base font-black focus-visible:ring-3 focus-visible:ring-teal-700/45 @min-[640px]:h-10 @min-[640px]:text-xl ${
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
                        className={`tabular-nums flex min-h-[44px] w-full items-center justify-center rounded-lg border-2 text-sm font-extrabold transition @min-[640px]:text-lg ${
                          vis.showProduct
                            ? 'role-rose animate-step-pop border-rose-300'
                            : isActive && activePhase === 'multiply'
                              ? 'border-rose-400 bg-rose-50/70 text-rose-700 ring-2 ring-rose-200'
                              : 'border-dashed border-rose-300/80 bg-rose-50/35 text-rose-700/80'
                        } ${interactiveCell ? 'cursor-pointer hover:bg-rose-50/60' : 'cursor-default'}`}
                      >
                        {vis.showProduct ? `−${box.product}` : '− ?'}
                      </button>
                    )}
                  </div>

                  {/* Remainder Row */}
                  <div className="mt-1.5 @min-[640px]:mt-2">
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
                        className={`tabular-nums h-9 w-full rounded-lg border-2 text-center text-base font-black focus-visible:ring-3 focus-visible:ring-teal-700/45 @min-[640px]:h-10 @min-[640px]:text-xl ${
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
                        className={`tabular-nums flex min-h-[44px] w-full items-center justify-center rounded-lg border-2 text-sm font-black transition @min-[640px]:text-lg ${
                          vis.showRemainder
                            ? `role-indigo animate-step-pop ${isActive && activePhase === 'check' ? 'ring-2 ring-amber-400' : ''}`
                            : isActive && activePhase === 'subtract'
                              ? 'border-indigo-400 bg-indigo-50/70 text-indigo-700 ring-2 ring-indigo-200'
                              : 'border-dashed border-indigo-300/80 bg-indigo-50/35 text-indigo-700/80'
                        } ${interactiveCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                      >
                        {vis.showRemainder ? box.remainder : '?'}
                      </button>
                    )}
                  </div>

                  {/* Check Difference < Divisor Pill */}
                  {(vis.showCheckBadge || (isActive && activePhase === 'check') || interactiveCell) && (
                    vis.showCheckBadge ? (
                      interactiveCell ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCell?.(idx, 'check');
                          }}
                          aria-label={`${box.placeLabel} check ${box.remainder} less than ${solution.divisor} verified`}
                          className="tabular-nums animate-step-pop mt-1.5 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 px-1 py-0.5 text-[9px] font-extrabold text-emerald-900 hover:brightness-97 @min-[640px]:text-[11px]"
                        >
                          <span className="@min-[640px]:hidden">✓ &lt;{solution.divisor}</span>
                          <span className="hidden @min-[640px]:inline">✓ {box.remainder} &lt; {solution.divisor}</span>
                        </button>
                      ) : (
                        <span className="tabular-nums animate-step-pop mt-1.5 flex w-full items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 px-1 py-0.5 text-[9px] font-extrabold text-emerald-900 @min-[640px]:text-[11px]">
                          <span className="@min-[640px]:hidden">✓ &lt;{solution.divisor}</span>
                          <span className="hidden @min-[640px]:inline">✓ {box.remainder} &lt; {solution.divisor}</span>
                        </span>
                      )
                    ) : isActive && activePhase === 'check' ? (
                      <span className="tabular-nums mt-1.5 flex w-full items-center justify-center rounded-lg border-2 border-amber-400 bg-amber-50 px-1 py-0.5 text-[9px] font-extrabold text-amber-950 ring-2 ring-amber-200 @min-[640px]:text-[11px]">
                        <span className="@min-[640px]:hidden">&lt;{solution.divisor}?</span>
                        <span className="hidden @min-[640px]:inline">{box.remainder} &lt; {solution.divisor}?</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCell?.(idx, 'check');
                        }}
                        aria-label={`Reveal ${box.placeLabel} check less than ${solution.divisor}`}
                        className="tabular-nums mt-1.5 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-lg border border-dashed border-amber-300 bg-amber-50/40 px-1 py-0.5 text-[9px] font-bold text-amber-800/80 hover:bg-amber-100 @min-[640px]:text-[11px]"
                      >
                        <span className="@min-[640px]:hidden">&lt;{solution.divisor}?</span>
                        <span className="hidden @min-[640px]:inline">Check &lt; {solution.divisor}</span>
                      </button>
                    )
                  )}

                  {idx === solution.boxes.length - 1 && vis.showRemainder && (
                    box.remainder === 0 ? (
                      <span className="mt-1 text-center text-[9px] font-bold uppercase tracking-wide text-indigo-700 @min-[640px]:mt-1.5 @min-[640px]:text-[10px]">
                        Exact
                      </span>
                    ) : vis.showFractionBadge ? (
                      <span className="tabular-nums animate-step-pop mt-1.5 inline-flex w-full items-center justify-center rounded-lg border border-indigo-300 bg-indigo-50 px-1 py-0.5 text-[9px] font-extrabold text-indigo-900 @min-[640px]:text-[11px]">
                        R {box.remainder} → {box.remainder}/{solution.divisor}
                      </span>
                    ) : isActive && activePhase === 'fractionRemainder' ? (
                      <span className="tabular-nums mt-1.5 inline-flex w-full items-center justify-center rounded-lg border-2 border-indigo-500 bg-indigo-50 px-1 py-0.5 text-[9px] font-extrabold text-indigo-950 ring-2 ring-indigo-200 @min-[640px]:text-[11px]">
                        R {box.remainder} → ?/?
                      </span>
                    ) : (
                      <span className="mt-1 text-center text-[9px] font-bold uppercase tracking-wide text-indigo-700 @min-[640px]:mt-1.5 @min-[640px]:text-[10px]">
                        R = {box.remainder}
                      </span>
                    )
                  )}
                </div>

                {/* Curved SVG Carry Arrow to the next box */}
                {box.carriesOutToNext && (vis.showCarryOutArrow || (isActive && activePhase === 'bringUp')) && (
                  <svg
                    viewBox="0 0 36 128"
                    className={`pointer-events-none absolute -right-[13px] top-[98px] z-10 h-[108px] w-[18px] @min-[640px]:-right-[26px] @min-[640px]:top-[118px] @min-[640px]:h-[126px] @min-[640px]:w-[30px] ${
                      isActive && activePhase === 'bringUp' ? 'opacity-100' : 'opacity-85'
                    }`}
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 4 114 C 18 114, 14 22, 30 16"
                      stroke={isActive && activePhase === 'bringUp' ? '#4F46E5' : '#6366F1'}
                      strokeWidth={isActive && activePhase === 'bringUp' ? '3.4' : '2.6'}
                      strokeDasharray={vis.showCarryOutArrow ? undefined : '4 4'}
                      strokeLinecap="round"
                    />
                    <path
                      d="M 23 11 L 31 16 L 24 23"
                      stroke={isActive && activePhase === 'bringUp' ? '#4F46E5' : '#6366F1'}
                      strokeWidth={isActive && activePhase === 'bringUp' ? '3.4' : '2.6'}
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
