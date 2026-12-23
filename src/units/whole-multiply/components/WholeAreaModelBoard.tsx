import type { WholeMultiplySolution } from '../../../math/wholeMultiply.ts';

interface WholeAreaModelBoardProps {
  solution: WholeMultiplySolution;
  revealedCells: Set<number>;
  revealAll?: boolean;
  activeRowIdx?: number | null;
  onToggleCell?: (idx: number) => void;
}

const WHOLE_AREA_GRID_CLASS: Record<number, string> = {
  1: 'whole-area-grid-1',
  2: 'whole-area-grid-2',
  3: 'whole-area-grid-3',
  4: 'whole-area-grid-4',
  5: 'whole-area-grid-5',
};

export function WholeAreaModelBoard({
  solution,
  revealedCells,
  revealAll = false,
  activeRowIdx = null,
  onToggleCell,
}: WholeAreaModelBoardProps) {
  const cols = solution.colParts.length;
  const clampedCols = Math.max(1, Math.min(5, cols));
  const gridClass = WHOLE_AREA_GRID_CLASS[clampedCols];

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto pb-1">
        <div className="mx-auto w-fit">
          <div className={`grid items-stretch gap-1.5 sm:gap-2 ${gridClass}`}>
            <div className="flex items-center justify-center rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-xl font-black text-[var(--ink-soft)]">
              ×
            </div>
            {solution.colParts.map((cp) => (
              <div key={cp.value} className="role-slate tabular-nums flex items-center justify-center rounded-xl border-2 px-2 py-2 text-lg font-black sm:text-xl">
                {cp.label}
              </div>
            ))}

            {solution.rowParts.map((rp, rIdx) => (
              <div key={rp.value} className="contents">
                <div className="role-amber tabular-nums flex items-center justify-center rounded-xl border-2 px-2 py-3 text-lg font-black sm:text-xl">
                  {rp.label}
                </div>
                {solution.colParts.map((cp, cIdx) => {
                  const idx = rIdx * cols + cIdx;
                  const cell = solution.cells[idx];
                  const shown = revealAll || revealedCells.has(idx);
                  const isRowActive = activeRowIdx !== null && rIdx === activeRowIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!onToggleCell}
                      onClick={() => onToggleCell?.(idx)}
                      className={`flex min-h-[68px] flex-col items-center justify-center rounded-xl border-2 px-1.5 py-2 transition sm:min-h-[76px] ${
                        shown
                          ? 'role-emerald animate-step-pop shadow-xs'
                          : isRowActive
                            ? 'border-dashed border-teal-600 bg-emerald-50/50 text-emerald-900'
                            : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
                      } ${isRowActive ? 'ring-2 ring-teal-500/70 border-teal-600' : ''} ${onToggleCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                    >
                      <span className="tabular-nums text-[10px] font-bold opacity-75">
                        {rp.value}×{cp.value}
                      </span>
                      <span className="tabular-nums text-base font-black sm:text-xl">
                        {shown ? cell.product.toLocaleString('en-US') : '?'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-bold">
        {solution.cells.map((c, i) => (
          <span key={i} className="inline-flex items-center gap-1">
            {i > 0 && <span className="text-[var(--ink-soft)]">+</span>}
            <span className={`tabular-nums rounded-md border px-1.5 py-0.5 ${revealAll || revealedCells.has(i) ? 'role-emerald' : 'border-dashed border-emerald-300 bg-emerald-50/40 text-emerald-800/80'}`}>
              {revealAll || revealedCells.has(i) ? c.product.toLocaleString('en-US') : '?'}
            </span>
          </span>
        ))}
        <span className="text-[var(--ink-soft)]">=</span>
        <span className={`tabular-nums rounded-md border-2 px-2 py-0.5 font-black ${revealAll ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-dashed border-emerald-300 bg-emerald-50/40 text-emerald-800/80'}`}>
          {revealAll ? solution.product.toLocaleString('en-US') : '?'}
        </span>
      </div>
    </div>
  );
}
