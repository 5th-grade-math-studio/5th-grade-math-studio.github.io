import { formatInt, type G4MultiplySolution } from '../../../math/g4MultiDigitOps.ts';

interface G4AreaModelBoardProps {
  solution: G4MultiplySolution;
  revealedCells: Set<number>;
  revealTotal: boolean;
  activeRowIdx?: number | null;
  activeCellIndex?: number | null;
  onToggleCell?: (idx: number) => void;
}

const AREA_GRID_CLASS: Record<number, string> = {
  1: 'whole-area-grid-1',
  2: 'whole-area-grid-2',
  3: 'whole-area-grid-3',
  4: 'whole-area-grid-4',
};

export function G4AreaModelBoard({
  solution,
  revealedCells,
  revealTotal,
  activeRowIdx = null,
  activeCellIndex = null,
  onToggleCell,
}: G4AreaModelBoardProps) {
  const cols = Math.max(1, Math.min(4, solution.colParts.length));
  const gridClass = AREA_GRID_CLASS[cols] ?? 'whole-area-grid-2';
  const allCellsRevealed = solution.cells.every((c) => revealedCells.has(c.index));

  return (
    <div className="min-w-0 space-y-3">
      <div className="min-w-0 w-full overflow-x-auto px-1 pb-1">
        <div className="flex w-full justify-start sm:justify-center">
          <div className={`grid w-fit items-stretch gap-1.5 sm:gap-2 ${gridClass}`}>
            <div className="flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-xl font-black text-[var(--ink-soft)]">
              ×
            </div>
            {solution.colParts.map((cp) => (
              <div
                key={cp.value}
                className="role-slate tabular-nums flex min-h-[48px] flex-col items-center justify-center rounded-xl border-2 px-2 py-1.5 text-center"
              >
                <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  {cp.placeName}
                </span>
                <span className="text-lg font-black leading-tight sm:text-xl">{cp.label}</span>
              </div>
            ))}

            {solution.rowParts.map((rp, rIdx) => (
              <div key={rp.value} className="contents">
                <div className="role-amber tabular-nums flex min-h-[70px] flex-col items-center justify-center rounded-xl border-2 px-2 py-2 text-center">
                  <span className="text-xs font-bold uppercase tracking-wide text-amber-900">
                    {rp.placeName}
                  </span>
                  <span className="text-lg font-black leading-tight sm:text-xl">{rp.label}</span>
                </div>
                {solution.colParts.map((cp) => {
                  const cell = solution.cells.find(
                    (c) => c.rowVal === rp.value && c.colVal === cp.value
                  );
                  if (!cell) return null;
                  const shown = revealTotal || revealedCells.has(cell.index);
                  const isCellActive = activeCellIndex !== null && activeCellIndex === cell.index;
                  const isRowActive = activeRowIdx !== null && rIdx === activeRowIdx;
                  const isHighlightedRowOnly = isRowActive && activeCellIndex === null;
                  const isSiblingInActiveRow = isRowActive && !isCellActive && activeCellIndex !== null;

                  return (
                    <button
                      key={cell.index}
                      type="button"
                      disabled={!onToggleCell}
                      onClick={() => onToggleCell?.(cell.index)}
                      aria-label={`${formatInt(rp.value)} × ${formatInt(cp.value)} ${shown ? `${formatInt(cell.product)} — ${rp.label} times ${cp.label} box equals ${formatInt(cell.product)}` : '? — hidden'}`}
                      className={`flex min-h-[70px] flex-col items-center justify-center rounded-xl border-2 px-1.5 py-2 transition sm:min-h-[78px] ${
                        shown
                          ? 'role-emerald animate-step-pop shadow-xs'
                          : isCellActive || isHighlightedRowOnly
                            ? 'border-dashed border-indigo-600 bg-emerald-50/70 text-emerald-950'
                            : isSiblingInActiveRow
                              ? 'border-dashed border-indigo-400 bg-emerald-50/50 text-emerald-900'
                              : 'border-dashed border-emerald-400 bg-emerald-50/40 text-emerald-800'
                      } ${
                        isCellActive
                          ? 'border-indigo-700 ring-2 ring-indigo-600'
                          : isHighlightedRowOnly
                            ? 'border-indigo-600 ring-2 ring-indigo-500/70'
                            : isSiblingInActiveRow
                              ? 'ring-1 ring-indigo-400/60'
                              : ''
                      } ${onToggleCell ? 'cursor-pointer hover:brightness-97' : 'cursor-default'}`}
                    >
                      <span
                        className={`tabular-nums text-xs font-bold ${shown ? 'text-emerald-900' : 'text-emerald-800'}`}
                      >
                        {formatInt(rp.value)} × {formatInt(cp.value)}
                      </span>{' '}
                      <span className="tabular-nums text-base font-black sm:text-xl">
                        {shown ? formatInt(cell.product) : '?'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Partial Products Sum Strip */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2.5 text-xs font-bold sm:text-sm">
        {solution.cells.map((c, idx) => {
          const shown = revealTotal || revealedCells.has(c.index);
          return (
            <span key={c.index} className="inline-flex items-center gap-1">
              {idx > 0 && <span className="text-[var(--ink-soft)]">+</span>}
              <span
                className={`tabular-nums rounded-lg border px-2 py-0.5 ${
                  shown
                    ? 'role-emerald font-extrabold'
                    : 'border-dashed border-emerald-400 bg-emerald-50/45 text-emerald-800'
                }`}
              >
                {shown ? formatInt(c.product) : '?'}
              </span>
            </span>
          );
        })}
        <span className="text-[var(--ink-soft)]">=</span>
        <span
          className={`tabular-nums rounded-lg border-2 px-2.5 py-0.5 font-black ${
            revealTotal || (allCellsRevealed && !onToggleCell)
              ? 'border-emerald-700 bg-emerald-700 text-white'
              : 'border-dashed border-emerald-400 bg-emerald-50/45 text-emerald-800'
          }`}
        >
          {revealTotal ? formatInt(solution.product) : '?'}
        </span>
      </div>
    </div>
  );
}
