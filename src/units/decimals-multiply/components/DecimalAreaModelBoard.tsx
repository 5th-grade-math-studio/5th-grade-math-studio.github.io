import type { AreaModelMultiplySolution } from '../../../math/decimalsMultiply.ts';

interface DecimalAreaModelBoardProps {
  solution: AreaModelMultiplySolution;
  /** Set of revealed cell indices (rowIdx * colParts.length + colIdx) */
  revealedCells: Set<number>;
  activeCellIndex?: number | null;
  revealAll?: boolean;
  revealTotal?: boolean;
  onToggleCell?: (cellIndex: number) => void;
}

const DECIMAL_AREA_GRID_CLASS: Record<number, string> = {
  1: 'decimal-area-grid-1',
  2: 'decimal-area-grid-2',
  3: 'decimal-area-grid-3',
  4: 'decimal-area-grid-4',
  5: 'decimal-area-grid-5',
};

export function DecimalAreaModelBoard({
  solution,
  revealedCells,
  activeCellIndex = null,
  revealAll = false,
  revealTotal = false,
  onToggleCell,
}: DecimalAreaModelBoardProps) {
  const cols = solution.colParts.length;
  const clampedCols = Math.max(1, Math.min(5, cols));
  const gridClass = DECIMAL_AREA_GRID_CLASS[clampedCols];

  return (
    <div className="space-y-4">
      <div className="w-full overflow-x-auto px-1 pb-2">
        <div className="mx-auto w-fit">
          <div className={`grid items-stretch gap-2 ${gridClass}`}>
            {/* Top-left × symbol */}
            <div className="flex items-center justify-center rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-2xl font-black text-[var(--ink-soft)]">
              ×
            </div>

            {/* Column Part Headers (amber) */}
            {solution.colParts.map((cp, cIdx) => (
              <div
                key={`col-${cIdx}`}
                className="role-amber tabular-nums flex flex-col items-center justify-center rounded-2xl border-2 px-3 py-2.5 text-center shadow-xs"
              >
                <span className="text-[9px] font-extrabold uppercase tracking-wider opacity-80">Part</span>
                <span className="text-xl font-black sm:text-2xl">{cp.label}</span>
              </div>
            ))}

            {/* Rows */}
            {solution.rowParts.map((rp, rIdx) => (
              <div key={`row-${rIdx}`} className="contents">
                {/* Row Part Header (slate) */}
                <div className="role-slate tabular-nums flex flex-col items-center justify-center rounded-2xl border-2 px-3 py-3 text-center shadow-xs">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider opacity-75">Part</span>
                  <span className="text-xl font-black sm:text-2xl">{rp.label}</span>
                </div>

                {/* Interior Partial Product Cells */}
                {solution.colParts.map((cp, cIdx) => {
                  const cellIdx = rIdx * cols + cIdx;
                  const cell = solution.cells[cellIdx];
                  const shown = revealAll || revealedCells.has(cellIdx);
                  const isActive = activeCellIndex === cellIdx;

                  return (
                    <button
                      key={`cell-${cellIdx}`}
                      type="button"
                      disabled={!onToggleCell}
                      onClick={() => onToggleCell?.(cellIdx)}
                      aria-label={`${rp.label} times ${cp.label} equals ${shown ? cell.productStr : 'hidden'}`}
                      className={`flex min-h-[82px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-3 transition ${
                        isActive
                          ? 'border-teal-600 bg-teal-50/70 shadow-md ring-2 ring-teal-300/70'
                          : shown
                            ? 'role-emerald animate-step-pop shadow-xs'
                            : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
                      } ${onToggleCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                    >
                      <span className="tabular-nums text-[11px] font-bold opacity-75">
                        {rp.label} × {cp.label}
                      </span>
                      <span className="tabular-nums mt-0.5 text-xl font-black sm:text-2xl">
                        {shown ? cell.productStr : '?'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Partial Products Sum Strip + Whole-number shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-4 py-3 text-xs font-bold sm:text-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[var(--ink-soft)]">Sum:</span>
          {solution.cells.map((cell, i) => {
            const shown = revealAll || revealedCells.has(i);
            return (
              <span key={i} className="inline-flex items-center gap-1.5">
                {i > 0 && <span className="text-[var(--ink-soft)]">+</span>}
                <span
                  className={`tabular-nums rounded-lg border px-2 py-0.5 ${
                    shown ? 'role-emerald' : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
                  }`}
                >
                  {shown ? cell.productStr : '?'}
                </span>
              </span>
            );
          })}
          <span className="text-[var(--ink-soft)]">=</span>
          <span
            className={`tabular-nums rounded-lg border-2 px-2.5 py-0.5 font-black ${
              revealTotal
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
            }`}
          >
            {revealTotal ? solution.productCompact : '?'}
          </span>
        </div>

        {revealTotal && (
          <span className="role-indigo tabular-nums rounded-full border px-2.5 py-1 text-[11px] font-extrabold">
            Check: {solution.aInt} × {solution.bInt} = {solution.wholeShortcutProduct} ({solution.totalPlaces} dec. place{solution.totalPlaces === 1 ? '' : 's'} → {solution.productStr})
          </span>
        )}
      </div>
    </div>
  );
}
