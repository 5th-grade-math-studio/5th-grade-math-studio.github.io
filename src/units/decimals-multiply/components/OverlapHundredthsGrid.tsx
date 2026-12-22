import { solveOverlapMultiply } from '../../../math/decimalsMultiply.ts';

interface OverlapHundredthsGridProps {
  aTenths: number;
  bTenths: number;
  showRows?: boolean;
  showCols?: boolean;
  showOverlapCount?: boolean;
  showEquation?: boolean;
}

export function OverlapHundredthsGrid({
  aTenths,
  bTenths,
  showRows = true,
  showCols = true,
  showOverlapCount = true,
  showEquation = true,
}: OverlapHundredthsGridProps) {
  const sol = solveOverlapMultiply(aTenths, bTenths);
  const cell = 24;
  const gridSize = cell * 10;
  const padLeft = 44;
  const padTop = 38;
  const svgW = padLeft + gridSize + 24;
  const svgH = padTop + gridSize + 22;

  return (
    <div className="space-y-3">
      {showEquation && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-lg font-black sm:text-2xl">
          <span className="role-amber tabular-nums rounded-xl border-2 px-3 py-1">{sol.aStr}</span>
          <span className="text-[var(--ink-soft)]">×</span>
          <span className="role-indigo tabular-nums rounded-xl border-2 px-3 py-1">{sol.bStr}</span>
          <span className="text-[var(--ink-soft)]">=</span>
          <span
            className={`tabular-nums rounded-xl border-2 px-3 py-1 ${
              showOverlapCount
                ? 'role-emerald animate-step-pop'
                : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
            }`}
          >
            {showOverlapCount ? sol.productStr : '?'}
          </span>
        </div>
      )}

      <div className="w-full overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="mx-auto w-full max-w-[340px] select-none rounded-2xl border-2 border-[var(--border-warm)] bg-white p-1.5 shadow-xs"
          role="img"
          aria-label={`10 by 10 overlap grid showing ${sol.aStr} times ${sol.bStr}`}
        >
          {/* Top label bracket for B columns */}
          {showCols && (
            <g>
              <line
                x1={padLeft}
                y1={24}
                x2={padLeft + sol.bTenths * cell}
                y2={24}
                stroke="#4f46e5"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text
                x={padLeft + (sol.bTenths * cell) / 2}
                y={16}
                textAnchor="middle"
                className="tabular-nums fill-indigo-800 text-[12px] font-black"
              >
                {sol.bStr} ({sol.bTenths} {sol.bTenths === 1 ? 'tenth' : 'tenths'})
              </text>
            </g>
          )}

          {/* Left label bracket for A rows */}
          {showRows && (
            <g>
              <line
                x1={28}
                y1={padTop}
                x2={28}
                y2={padTop + sol.aTenths * cell}
                stroke="#d97706"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text
                x={14}
                y={padTop + (sol.aTenths * cell) / 2}
                textAnchor="middle"
                transform={`rotate(-90 14 ${padTop + (sol.aTenths * cell) / 2})`}
                className="tabular-nums fill-amber-800 text-[12px] font-black"
              >
                {sol.aStr}
              </text>
            </g>
          )}

          {/* 100 cells */}
          {Array.from({ length: 100 }).map((_, idx) => {
            const r = Math.floor(idx / 10);
            const c = idx % 10;
            const inRow = showRows && r < sol.aTenths;
            const inCol = showCols && c < sol.bTenths;
            let fill = '#ffffff';
            if (inRow && inCol) fill = '#34d399'; // emerald overlap
            else if (inRow) fill = '#fde68a'; // amber rows
            else if (inCol) fill = '#c7d2fe'; // indigo cols

            return (
              <rect
                key={idx}
                x={padLeft + c * cell}
                y={padTop + r * cell}
                width={cell}
                height={cell}
                fill={fill}
                stroke="#cbd5e1"
                strokeWidth="0.9"
              />
            );
          })}

          {/* Outer border */}
          <rect
            x={padLeft}
            y={padTop}
            width={gridSize}
            height={gridSize}
            fill="none"
            stroke="#334155"
            strokeWidth="2"
          />

          {/* Bold outline on overlap rectangle */}
          {showRows && showCols && (
            <rect
              x={padLeft}
              y={padTop}
              width={sol.bTenths * cell}
              height={sol.aTenths * cell}
              fill="none"
              stroke="#047857"
              strokeWidth="2.5"
            />
          )}

          {/* Overlap count label inside or just below */}
          {showOverlapCount && showRows && showCols && (
            <text
              x={padLeft + (sol.bTenths * cell) / 2}
              y={padTop + (sol.aTenths * cell) / 2 + 5}
              textAnchor="middle"
              className={`tabular-nums text-[14px] font-black ${
                sol.aTenths >= 2 && sol.bTenths >= 2 ? 'fill-emerald-950' : 'fill-emerald-950'
              }`}
            >
              {sol.overlapSquares}
            </text>
          )}

          <text
            x={padLeft + gridSize / 2}
            y={padTop + gridSize + 15}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-bold"
          >
            1 whole flat = 100 hundredths
          </text>
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-amber-500 bg-amber-200" />
          Rows: {sol.aStr}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-indigo-500 bg-indigo-200" />
          Columns: {sol.bStr}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-emerald-700 bg-emerald-400" />
          Overlap: {showOverlapCount ? `${sol.overlapSquares} ${sol.overlapSquares === 1 ? 'hundredth' : 'hundredths'} (${sol.productStr})` : '?'}
        </span>
      </div>
    </div>
  );
}
