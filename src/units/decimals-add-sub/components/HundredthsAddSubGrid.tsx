import type { DecimalAddSubSolution } from '../../../math/decimalsAddSub.ts';

interface HundredthsAddSubGridProps {
  solution: DecimalAddSubSolution;
  revealAnswer?: boolean;
}

export function HundredthsAddSubGrid({ solution, revealAnswer = true }: HundredthsAddSubGridProps) {
  if (!solution.hundredthsGridEligible) return null;

  const { op, aHundredths, bHundredths, resultHundredths } = solution;
  const maxUnits = Math.max(aHundredths, resultHundredths, 1);
  const flatCount = maxUnits > 100 ? 2 : 1;

  const renderFlat = (flatIdx: number) => {
    const startCell = flatIdx * 100;
    return (
      <div key={flatIdx} className="flex flex-col items-center gap-1">
        <svg
          viewBox="0 0 180 180"
          className="h-[154px] w-[154px] rounded-xl border-2 border-slate-300 bg-white shadow-xs sm:h-[176px] sm:w-[176px]"
          role="img"
          aria-label={`Hundredths grid flat ${flatIdx + 1}`}
        >
          {Array.from({ length: 100 }).map((_, idx) => {
            const globalIdx = startCell + idx;
            const col = Math.floor(idx / 10);
            const row = idx % 10;
            const x = col * 18;
            const y = row * 18;

            let fill = '#ffffff';
            let crossed = false;

            if (op === 'add') {
              if (globalIdx < aHundredths) {
                fill = '#fde68a'; // amber A
              } else if (globalIdx < aHundredths + bHundredths) {
                fill = '#6ee7b7'; // emerald B
              }
            } else {
              if (globalIdx < aHundredths) {
                if (globalIdx >= aHundredths - bHundredths) {
                  fill = '#fecdd3'; // rose removed
                  crossed = true;
                } else {
                  fill = '#6ee7b7'; // emerald remaining
                }
              }
            }

            return (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width="18"
                  height="18"
                  fill={fill}
                  stroke="#cbd5e1"
                  strokeWidth="0.7"
                />
                {crossed && (
                  <line
                    x1={x + 3}
                    y1={y + 3}
                    x2={x + 15}
                    y2={y + 15}
                    stroke="#be123c"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
        </svg>
        <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--ink-soft)]">
          Flat {flatIdx + 1} (1 whole)
        </span>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
          10×10 Hundredths Grid Model
        </span>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          {op === 'add' ? (
            <>
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded border border-amber-500 bg-amber-200" />
                {solution.aRaw} ({aHundredths} h)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded border border-emerald-600 bg-emerald-300" />
                + {solution.bRaw} ({bHundredths} h)
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded border border-emerald-600 bg-emerald-300" />
                Left: {revealAnswer ? `${solution.resultStr} (${resultHundredths} h)` : '?'}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded border border-rose-500 bg-rose-200" />
                Crossed out: {solution.bRaw} ({bHundredths} h)
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        {Array.from({ length: flatCount }).map((_, i) => renderFlat(i))}
      </div>
    </div>
  );
}
