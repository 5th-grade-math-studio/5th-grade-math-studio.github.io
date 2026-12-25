import type { Chart120Move } from '../../../math/g1NumbersTo99.ts';

export interface Chart120GridProps {
  selected: number;
  target?: number | null;
  hideTarget?: boolean;
  highlightMove?: {
    from: number;
    move: Chart120Move;
    revealTarget: boolean;
  } | null;
  patternMode?: 'none' | 'tens-column' | 'decade-end';
  interactive?: boolean;
  onSelectNumber?: (n: number) => void;
  ariaLabel?: string;
  className?: string;
}

export function Chart120Grid({
  selected,
  target = null,
  hideTarget = false,
  highlightMove = null,
  patternMode = 'none',
  interactive = false,
  onSelectNumber,
  ariaLabel,
  className = '',
}: Chart120GridProps) {
  const safeSelected = Math.max(1, Math.min(120, Math.round(selected)));
  const selectedOnes = safeSelected % 10;

  let moveDestination: number | null = null;
  if (highlightMove) {
    const delta =
      highlightMove.move === '+1'
        ? 1
        : highlightMove.move === '-1'
          ? -1
          : highlightMove.move === '+10'
            ? 10
            : -10;
    const next = highlightMove.from + delta;
    if (next >= 1 && next <= 120) {
      moveDestination = next;
    }
  }

  const computedAria =
    ariaLabel ??
    `120-chart from 1 to 120 with ${safeSelected} selected${
      target !== null && !hideTarget ? ` and ${target} highlighted` : ''
    }`;

  return (
    <div
      className={`min-w-0 w-full rounded-2xl border border-[var(--border-warm)] bg-white p-2.5 sm:p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          120-Chart (1–120)
        </span>
        {highlightMove && !highlightMove.revealTarget ? (
          <span
            aria-label="Unknown destination number"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            {highlightMove.from} ({highlightMove.move}) → ?
          </span>
        ) : target !== null && hideTarget ? (
          <span
            aria-label="Unknown target number"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Target: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-xs font-black tabular-nums text-sky-900">
            Selected: {safeSelected}
          </span>
        )}
      </div>

      <div className="min-w-0 w-full overflow-x-auto px-1 pb-1">
        <div className="mx-auto grid w-max min-w-full grid-cols-10 gap-1 sm:w-full">
          {Array.from({ length: 120 }, (_, idx) => {
            const n = idx + 1;
            const isSelected = n === safeSelected;
            const isMoveStart = highlightMove?.from === n;
            const isMoveDest = moveDestination === n;
            const isTarget = target === n;
            const hideThisCell =
              (isMoveDest && highlightMove && !highlightMove.revealTarget) ||
              (isTarget && hideTarget);

            const isColumnPattern =
              patternMode === 'tens-column' && n % 10 === selectedOnes && !isSelected;
            const isDecadePattern =
              patternMode === 'decade-end' && n % 10 === 0 && !isSelected;

            let cellCls =
              'border-[var(--border-warm)] bg-[var(--surface-strip)]/45 text-slate-800 hover:bg-sky-50';
            if (hideThisCell) {
              cellCls =
                'border-2 border-dashed border-emerald-500 bg-emerald-50 text-emerald-900';
            } else if ((isMoveDest && highlightMove?.revealTarget) || (isTarget && !hideTarget)) {
              cellCls =
                'border-2 border-emerald-600 bg-emerald-100 text-emerald-950 shadow-xs';
            } else if (isSelected || isMoveStart) {
              cellCls = 'border-2 border-sky-800 bg-sky-700 text-white shadow-xs';
            } else if (isColumnPattern) {
              cellCls = 'border-amber-400 bg-amber-50 text-amber-950';
            } else if (isDecadePattern) {
              cellCls = 'border-indigo-400 bg-indigo-50 text-indigo-950';
            }

            if (interactive && onSelectNumber) {
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onSelectNumber(n)}
                  aria-pressed={isSelected}
                  aria-label={hideThisCell ? 'Unknown cell' : `Number ${n}`}
                  className={`tabular-nums inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border text-xs font-extrabold transition sm:min-w-0 sm:text-sm ${cellCls}`}
                >
                  {hideThisCell ? '?' : n}
                </button>
              );
            }

            return (
              <div
                key={n}
                aria-label={hideThisCell ? 'Unknown cell' : `Number ${n}`}
                className={`tabular-nums inline-flex min-h-[36px] min-w-[40px] items-center justify-center rounded-lg border text-xs font-extrabold sm:min-w-0 sm:text-sm ${cellCls}`}
              >
                {hideThisCell ? '?' : n}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
