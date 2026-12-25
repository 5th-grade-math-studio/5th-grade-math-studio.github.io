import type {
  FairSharePhase,
  FairShareSolution,
  WholeFracPhase,
  WholeTimesFractionSolution,
} from '../../../math/fractionsDivision.ts';

interface FractionShareHelperProps {
  tab: 'fair-share' | 'whole-frac';
  fairShare: FairShareSolution;
  wholeFrac: WholeTimesFractionSolution;
  mode: 'demo' | 'guided' | 'peek';
  activeStepPhase?: FairSharePhase | WholeFracPhase | null;
  spotlightIndex?: number | null;
  onSelectRow?: (index: number, fillValue: number) => void;
  onHide?: () => void;
}

export function FractionShareHelper({
  tab,
  fairShare,
  wholeFrac,
  mode,
  activeStepPhase = null,
  spotlightIndex = null,
  onSelectRow,
  onHide,
}: FractionShareHelperProps) {
  const clickable = Boolean(onSelectRow) && mode !== 'peek';

  if (mode === 'peek') {
    if (tab === 'fair-share') {
      const fairRules = [
        { title: 'a ÷ b = a/b', detail: 'Dividend goes on top, divisor on bottom' },
        { title: 'Unit Share', detail: 'Each whole splits into 1/b equal parts' },
        { title: 'Improper (a > b)', detail: 'Regroup b/b wholes into a mixed number' },
        { title: 'Simplify', detail: 'Divide top and bottom by a common factor' },
      ];
      return (
        <aside
          aria-label="Fair share reference guide"
          className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-amber-950">Share Guide</h3>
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
          <div className="grid grid-cols-1 gap-1.5">
            {fairRules.map((rule) => (
              <div
                key={rule.title}
                className="rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-2 text-xs"
              >
                <div className="font-extrabold text-amber-950">{rule.title}</div>
                <div className="mt-0.5 font-medium text-[var(--ink-muted)]">{rule.detail}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] font-medium leading-snug text-amber-950/90">
            Quick structural reference while you sprint.
          </p>
        </aside>
      );
    }

    const wholeFracRules = [
      { title: 'w × (n/d)', detail: '= (w × n) / d' },
      { title: 'Numerator (top)', detail: 'Whole × top = total shaded pieces' },
      { title: 'Denominator (bottom)', detail: 'Piece size (d) stays the same' },
      { title: 'Mixed / Simplify', detail: 'Regroup d/d wholes or divide by GCF' },
    ];
    return (
      <aside
        aria-label="Whole times fraction reference guide"
        className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-amber-950">Equal Copies Guide</h3>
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
        <div className="grid grid-cols-1 gap-1.5">
          {wholeFracRules.map((rule) => (
            <div
              key={rule.title}
              className="rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-2 text-xs"
            >
              <div className="font-extrabold text-amber-950">{rule.title}</div>
              <div className="mt-0.5 font-medium text-[var(--ink-muted)]">{rule.detail}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] font-medium leading-snug text-amber-950/90">
          Quick structural reference while you sprint.
        </p>
      </aside>
    );
  }

  if (tab === 'fair-share') {
    const { sandwiches, people } = fairShare;
    const isSliceStep = mode === 'guided' && activeStepPhase === 'slice';
    const isBarsStep = mode === 'guided' && activeStepPhase === 'bars';
    const rowCount = isSliceStep ? people : sandwiches;

    return (
      <aside
        aria-label={isSliceStep ? `Equal shares per bar (${people})` : `Share bars helper (${sandwiches} bars)`}
        className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-amber-950">
            {isSliceStep ? 'Equal Parts' : 'Share Bars'}
          </h3>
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

        <div className="grid grid-cols-2 gap-1.5 @min-[1024px]:grid-cols-1">
          {Array.from({ length: rowCount }).map((_, idx) => {
            const count = idx + 1;
            const isTargetRow =
              (isBarsStep && count === sandwiches) || (isSliceStep && count === people);
            const isSpotlit = !isSliceStep && spotlightIndex === idx;

            const leftLabel = isSliceStep
              ? `Share ${count}`
              : `Bar ${count}: ${isBarsStep ? '1/?' : `1/${people}`}`;
            const rightLabel = isSliceStep
              ? `${count} part${count === 1 ? '' : 's'}`
              : isBarsStep
                ? `${count} whole${count === 1 ? '' : 's'}`
                : `= ${count}/${people}`;

            return (
              <button
                key={idx}
                type="button"
                disabled={!clickable}
                onClick={() => onSelectRow?.(idx, count)}
                className={`tabular-nums flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 @min-[1024px]:flex-row @min-[1024px]:justify-between @min-[1024px]:px-3 @min-[1024px]:text-sm ${
                  isSpotlit
                    ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                    : isTargetRow
                      ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                } ${clickable ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
              >
                <span className="text-[11px] @min-[1024px]:text-xs">{leftLabel}</span>
                <span className="font-black @min-[1024px]:font-extrabold">{rightLabel}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-[11px] font-medium leading-snug text-amber-950/90">
          {mode === 'guided'
            ? isBarsStep
              ? 'Green = total bars shared. Tap a row to fill the numerator!'
              : isSliceStep
                ? 'Green = total equal parts per bar. Tap a row to fill the denominator!'
                : 'Tap any bar row to spotlight it while you simplify.'
            : mode === 'demo'
              ? 'Tap any bar row to spotlight it on the model.'
              : 'Quick share reference while you sprint.'}
        </p>
      </aside>
    );
  }

  // whole-frac tab
  const { whole, frac } = wholeFrac;
  const isPiecesStep = mode === 'guided' && activeStepPhase === 'pieces';
  const isDenStep = mode === 'guided' && activeStepPhase === 'denominator';

  return (
    <aside
      aria-label={`Copies of ${frac.num}/${frac.den}`}
      className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-amber-950">Equal Copies</h3>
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

      <div className="grid grid-cols-2 gap-1.5 @min-[1024px]:grid-cols-1">
        {Array.from({ length: whole }).map((_, idx) => {
          const k = idx + 1;
          const totalNum = k * frac.num;
          const isTargetRow = (isPiecesStep || isDenStep) && k === whole;
          const isSpotlit = !isPiecesStep && !isDenStep && spotlightIndex === idx;
          const fillVal = isPiecesStep ? totalNum : isDenStep ? frac.den : k;

          const leftLabel = `${k} × ${frac.num}/${frac.den}`;
          const rightLabel = isPiecesStep
            ? `= ?/${frac.den}`
            : isDenStep
              ? `= ${totalNum}/?`
              : `= ${totalNum}/${frac.den}`;

          return (
            <button
              key={idx}
              type="button"
              disabled={!clickable}
              onClick={() => onSelectRow?.(idx, fillVal)}
              className={`tabular-nums flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 @min-[1024px]:flex-row @min-[1024px]:justify-between @min-[1024px]:px-3 @min-[1024px]:text-sm ${
                isSpotlit
                  ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                  : isTargetRow
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
              } ${clickable ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
            >
              <span className="text-[11px] @min-[1024px]:text-xs">{leftLabel}</span>
              <span className="font-black @min-[1024px]:font-extrabold">{rightLabel}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[11px] font-medium leading-snug text-amber-950/90">
        {mode === 'guided'
          ? isPiecesStep
            ? 'Green = all copies. Tap a row to fill the numerator!'
            : isDenStep
              ? 'Tap any row to fill the unchanged denominator!'
              : 'Tap any copy row to spotlight it while you rewrite.'
          : mode === 'demo'
            ? 'Tap any copy row to spotlight it on the bars.'
            : 'Quick copies reference while you sprint.'}
      </p>
    </aside>
  );
}
