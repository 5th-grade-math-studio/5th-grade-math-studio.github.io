import {
  formatPair,
  type CoordPoint,
  type CoordStepPhase,
  type PatternPreset,
  type ShapePreset,
} from '../../../math/coordinatePlane.ts';

export interface OrderedPairHelperProps {
  tab: 'plot' | 'shapes' | 'patterns';
  mode: 'demo' | 'guided' | 'peek';
  activeShape?: ShapePreset;
  activePattern?: PatternPreset;
  plotted?: CoordPoint[];
  revealedIndices?: Set<number>;
  solved?: boolean;
  activePhase?: CoordStepPhase | null;
  spotlightX?: number | null;
  spotlightY?: number | null;
  spotlightPoint?: CoordPoint | null;
  onSelectX?: (x: number) => void;
  onSelectY?: (y: number) => void;
  onSelectRow?: (pt: CoordPoint, idx: number) => void;
  onHide?: () => void;
}

const AXIS_NUMS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function OrderedPairHelper({
  tab,
  mode,
  activeShape,
  activePattern,
  plotted = [],
  revealedIndices,
  solved = false,
  activePhase = null,
  spotlightX = null,
  spotlightY = null,
  spotlightPoint = null,
  onSelectX,
  onSelectY,
  onSelectRow,
  onHide,
}: OrderedPairHelperProps) {
  const clickable = mode !== 'peek';
  const xActive = mode === 'guided' && activePhase === 'x';
  const yActive = mode === 'guided' && activePhase === 'y';

  return (
    <aside
      aria-label="Ordered pair helper"
      className="flex min-w-0 flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold text-amber-950">Ordered Pairs (x, y)</h2>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="min-h-[44px] rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-950 hover:bg-amber-50"
          >
            Hide
          </button>
        )}
      </div>

      {/* x-axis (across ->) 0..10 */}
      <div
        className={`rounded-xl border p-2 ${
          xActive ? 'border-emerald-500 bg-emerald-50/70' : 'border-amber-200 bg-amber-50/40'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold text-amber-950">
          <span>x (across →)</span>
          {xActive && (
            <span className="rounded-md bg-emerald-700 px-1.5 py-0.5 text-[10px] text-white">
              Step 1
            </span>
          )}
        </div>
        <div className="grid grid-cols-6 gap-1">
          {AXIS_NUMS.map((num) => {
            const isSpot = spotlightX === num;
            return (
              <button
                key={`x-${num}`}
                type="button"
                disabled={!clickable || !onSelectX}
                onClick={() => onSelectX?.(num)}
                aria-label={`Select x coordinate ${num}`}
                className={`tabular-nums flex min-h-[44px] items-center justify-center rounded-lg border text-xs font-extrabold transition ${
                  isSpot
                    ? 'border-amber-600 bg-amber-300 text-amber-950 ring-2 ring-amber-400/60'
                    : xActive
                      ? 'border-emerald-400 bg-white text-emerald-950 hover:bg-emerald-100'
                      : 'border-amber-300 bg-white text-amber-950'
                } ${clickable && onSelectX ? 'cursor-pointer hover:border-amber-500' : 'cursor-default opacity-85'}`}
              >
                {num}
              </button>
            );
          })}
        </div>
      </div>

      {/* y-axis (up ↑) 0..10 */}
      <div
        className={`mt-2 rounded-xl border p-2 ${
          yActive ? 'border-emerald-500 bg-emerald-50/70' : 'border-indigo-200 bg-indigo-50/40'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold text-indigo-950">
          <span>y (up ↑)</span>
          {yActive && (
            <span className="rounded-md bg-emerald-700 px-1.5 py-0.5 text-[10px] text-white">
              Step 2
            </span>
          )}
        </div>
        <div className="grid grid-cols-6 gap-1">
          {AXIS_NUMS.map((num) => {
            const isSpot = spotlightY === num;
            return (
              <button
                key={`y-${num}`}
                type="button"
                disabled={!clickable || !onSelectY}
                onClick={() => onSelectY?.(num)}
                aria-label={`Select y coordinate ${num}`}
                className={`tabular-nums flex min-h-[44px] items-center justify-center rounded-lg border text-xs font-extrabold transition ${
                  isSpot
                    ? 'border-indigo-600 bg-indigo-300 text-indigo-950 ring-2 ring-indigo-400/60'
                    : yActive
                      ? 'border-emerald-400 bg-white text-emerald-950 hover:bg-emerald-100'
                      : 'border-indigo-300 bg-white text-indigo-950'
                } ${clickable && onSelectY ? 'cursor-pointer hover:border-indigo-500' : 'cursor-default opacity-85'}`}
              >
                {num}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contextual pair rows */}
      {tab === 'plot' && plotted.length > 0 && (
        <div className="mt-2.5 space-y-1">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
            Plotted Pairs
          </div>
          <div className="grid grid-cols-2 gap-1 @min-[1024px]:grid-cols-1">
            {plotted.map((pt, idx) => {
              const revealed = revealedIndices ? revealedIndices.has(idx) : true;
              const isSpot =
                spotlightPoint !== null &&
                spotlightPoint.x === pt.x &&
                spotlightPoint.y === pt.y;
              return (
                <button
                  key={`${pt.x}-${pt.y}-${idx}`}
                  type="button"
                  disabled={!clickable || !onSelectRow}
                  onClick={() => onSelectRow?.(pt, idx)}
                  className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1 text-xs font-extrabold transition ${
                    isSpot
                      ? 'border-amber-500 bg-amber-200/80 text-amber-950'
                      : revealed
                        ? 'border-[var(--border-warm)] bg-white text-emerald-900'
                        : 'border-dashed border-teal-400 bg-teal-50/70 text-teal-900'
                  } ${clickable && onSelectRow ? 'cursor-pointer hover:border-teal-500' : 'cursor-default'}`}
                >
                  <span>{pt.label ?? `P${idx + 1}`}</span>
                  <span>{revealed ? formatPair(pt) : '(?, ?)'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'shapes' && activeShape && (
        <div className="mt-2.5 space-y-1">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
            {activeShape.name} Vertices
          </div>
          <div className="grid grid-cols-2 gap-1 @min-[1024px]:grid-cols-1">
            {activeShape.vertices.map((v, idx) => {
              const isMissingInChallenge =
                (mode === 'guided' || mode === 'peek') && !solved && idx === activeShape.missingIndex;
              const isRevealed = isMissingInChallenge
                ? false
                : revealedIndices
                  ? revealedIndices.has(idx)
                  : true;
              const isSpot =
                spotlightPoint !== null &&
                spotlightPoint.x === v.x &&
                spotlightPoint.y === v.y;
              const rowClickable = clickable && Boolean(onSelectRow) && !isMissingInChallenge;
              return (
                <button
                  key={v.label ?? idx}
                  type="button"
                  disabled={!rowClickable}
                  onClick={() => onSelectRow?.(v, idx)}
                  className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1 text-xs font-extrabold transition ${
                    isSpot
                      ? 'border-amber-500 bg-amber-200/80 text-amber-950'
                      : isRevealed
                        ? 'border-[var(--border-warm)] bg-white text-emerald-900'
                        : 'border-dashed border-teal-400 bg-teal-50/70 text-teal-900'
                  } ${rowClickable ? 'cursor-pointer hover:border-teal-500' : 'cursor-default'}`}
                >
                  <span>Vertex {v.label}</span>
                  <span>{isRevealed ? formatPair(v) : '(?, ?)'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'patterns' && activePattern && (
        <div className="mt-2.5 space-y-1">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
            Pattern Pairs
          </div>
          <div className="grid grid-cols-2 gap-1 @min-[1024px]:grid-cols-1">
            {activePattern.points.map((pt, idx) => {
              const isTargetInChallenge =
                (mode === 'guided' || mode === 'peek') &&
                !solved &&
                idx === activePattern.points.length - 1;
              const isRevealed = isTargetInChallenge
                ? false
                : revealedIndices
                  ? revealedIndices.has(idx)
                  : true;
              const isSpot =
                spotlightPoint !== null &&
                spotlightPoint.x === pt.x &&
                spotlightPoint.y === pt.y;
              const rowClickable = clickable && Boolean(onSelectRow) && !isTargetInChallenge;
              return (
                <button
                  key={`${pt.x}-${pt.y}-${idx}`}
                  type="button"
                  disabled={!rowClickable}
                  onClick={() => onSelectRow?.(pt, idx)}
                  className={`tabular-nums flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-1 text-xs font-extrabold transition ${
                    isSpot
                      ? 'border-amber-500 bg-amber-200/80 text-amber-950'
                      : isRevealed
                        ? 'border-[var(--border-warm)] bg-white text-emerald-900'
                        : 'border-dashed border-teal-400 bg-teal-50/70 text-teal-900'
                  } ${rowClickable ? 'cursor-pointer hover:border-teal-500' : 'cursor-default'}`}
                >
                  <span>#{idx + 1}</span>
                  <span>{isRevealed ? formatPair(pt) : '(?, ?)'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className="mt-2 text-[11px] font-medium leading-snug text-amber-950/90">
        {mode === 'guided'
          ? activePhase === 'x'
            ? 'Tap an x chip (or type) to set how far RIGHT.'
            : activePhase === 'y'
              ? 'Tap a y chip (or type) to set how far UP.'
              : 'Tap the intersection on the grid to plot the point!'
          : mode === 'demo'
            ? 'Tap any x, y, or pair row to spotlight it on the grid.'
            : 'Quick axis & pair reference while you sprint.'}
      </p>
    </aside>
  );
}
