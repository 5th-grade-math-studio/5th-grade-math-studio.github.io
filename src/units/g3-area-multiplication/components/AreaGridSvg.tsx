import type { CompositeCutMode, CompositeLShapeSolution } from '../../../math/g3AreaMultiplication.ts';

export type AreaGridSvgProps =
  | {
      variant: 'tiling';
      rows: number;
      cols: number;
      interactive?: boolean;
      tiledCells?: Set<string>;
      highlightedRows?: number;
      showAllFilled?: boolean;
      showAreaLabel?: boolean;
      onToggleCell?: (row: number, col: number) => void;
    }
  | {
      variant: 'distributive';
      rows: number;
      cols: number;
      splitCol: number;
      highlightPart?: 'none' | 'left' | 'right' | 'both';
      showPartAreas?: boolean;
      showSplitSlider?: boolean;
      onSplitChange?: (nextSplit: number) => void;
    }
  | {
      variant: 'composite';
      solution: CompositeLShapeSolution;
      cutMode: CompositeCutMode;
      showCutLine?: boolean;
      showPartAreas?: boolean;
      showCutToggle?: boolean;
      onCutModeChange?: (next: CompositeCutMode) => void;
    };

export function AreaGridSvg(props: AreaGridSvgProps) {
  if (props.variant === 'tiling') {
    const {
      rows,
      cols,
      interactive = false,
      tiledCells,
      highlightedRows = 0,
      showAllFilled = false,
      showAreaLabel = false,
      onToggleCell,
    } = props;

    const cell = 38;
    const baseLeftPad = 56;
    const topPad = 46;
    const rightPad = 24;
    const bottomPad = 26;
    const gridW = cols * cell;
    const gridH = rows * cell;
    const rawW = baseLeftPad + gridW + rightPad;
    const vbW = Math.max(rawW, 240);
    const leftPad = baseLeftPad + Math.max(0, (vbW - rawW) / 2);
    const vbH = topPad + gridH + bottomPad;

    const tiledCount = tiledCells ? tiledCells.size : showAllFilled ? rows * cols : highlightedRows * cols;

    return (
      <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
            Unit-Square Grid ({rows} × {cols})
          </span>
          <span className="tabular-nums rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
            {interactive
              ? `${tiledCount} of ${rows * cols} tiled`
              : showAreaLabel
                ? `Area = ${rows * cols} ${rows * cols === 1 ? 'sq unit' : 'sq units'}`
                : `${rows} ${rows === 1 ? 'row' : 'rows'} × ${cols} ${cols === 1 ? 'col' : 'cols'}`}
          </span>
        </div>

        <div className="flex justify-start overflow-x-auto rounded-xl border border-[var(--border-warm)] bg-white px-1 py-2 sm:justify-center">
          <svg
            viewBox={`0 0 ${vbW} ${vbH}`}
            width={vbW}
            height={vbH}
            className="h-auto max-w-full shrink-0 select-none"
            role={interactive && onToggleCell ? 'group' : 'img'}
            aria-label={`Rectangle grid with ${rows} rows and ${cols} columns`}
          >
            {/* Top column bracket */}
            <line x1={leftPad} y1={26} x2={leftPad + gridW} y2={26} stroke="#334155" strokeWidth="2" />
            <line x1={leftPad} y1={21} x2={leftPad} y2={31} stroke="#334155" strokeWidth="2" />
            <line
              x1={leftPad + gridW}
              y1={21}
              x2={leftPad + gridW}
              y2={31}
              stroke="#334155"
              strokeWidth="2"
            />
            <text
              x={leftPad + gridW / 2}
              y={17}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill="#1e293b"
            >
              {cols} units
            </text>

            {/* Left row bracket */}
            <line x1={leftPad - 18} y1={topPad} x2={leftPad - 18} y2={topPad + gridH} stroke="#b45309" strokeWidth="2" />
            <line x1={leftPad - 23} y1={topPad} x2={leftPad - 13} y2={topPad} stroke="#b45309" strokeWidth="2" />
            <line
              x1={leftPad - 23}
              y1={topPad + gridH}
              x2={leftPad - 13}
              y2={topPad + gridH}
              stroke="#b45309"
              strokeWidth="2"
            />
            <text
              x={leftPad - 37}
              y={topPad + gridH / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="13"
              fontWeight="800"
              fill="#92400e"
              transform={`rotate(-90 ${leftPad - 37} ${topPad + gridH / 2})`}
            >
              {rows} units
            </text>

            {/* Unit squares */}
            {Array.from({ length: rows }, (_, r) =>
              Array.from({ length: cols }, (_, c) => {
                const key = `${r}-${c}`;
                const isFilled = tiledCells
                  ? tiledCells.has(key)
                  : showAllFilled || r < highlightedRows;
                const x = leftPad + c * cell;
                const y = topPad + r * cell;
                const clickable = Boolean(interactive && onToggleCell);
                return (
                  <rect
                    key={key}
                    x={x}
                    y={y}
                    width={cell}
                    height={cell}
                    fill={isFilled ? '#fef3c7' : '#ffffff'}
                    stroke={isFilled ? '#d97706' : '#cbd5e1'}
                    strokeWidth={isFilled ? '1.4' : '1'}
                    role={clickable ? 'button' : undefined}
                    tabIndex={clickable ? 0 : undefined}
                    aria-label={
                      clickable
                        ? `Row ${r + 1}, column ${c + 1}, ${isFilled ? 'tiled' : 'empty'}`
                        : undefined
                    }
                    aria-pressed={clickable ? isFilled : undefined}
                    className={clickable ? 'cursor-pointer transition-colors hover:fill-amber-100' : undefined}
                    onClick={clickable ? () => onToggleCell?.(r, c) : undefined}
                    onKeyDown={
                      clickable
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onToggleCell?.(r, c);
                            }
                          }
                        : undefined
                    }
                  />
                );
              })
            )}

            {/* Outer rectangle border */}
            <rect
              x={leftPad}
              y={topPad}
              width={gridW}
              height={gridH}
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.4"
              className="pointer-events-none"
            />

            {/* Bottom summary caption */}
            <text
              x={vbW / 2}
              y={vbH - 7}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="#475569"
            >
              {showAreaLabel
                ? `${rows} × ${cols} = ${rows * cols} ${rows * cols === 1 ? 'square unit' : 'square units'}`
                : `${rows} ${rows === 1 ? 'row' : 'rows'} of ${cols} ${cols === 1 ? 'unit square' : 'unit squares'}`}
            </text>
          </svg>
        </div>
      </div>
    );
  }

  if (props.variant === 'distributive') {
    const {
      rows,
      cols,
      splitCol,
      highlightPart = 'both',
      showPartAreas = false,
      showSplitSlider = false,
      onSplitChange,
    } = props;
    const leftCols = Math.max(1, Math.min(cols - 1, splitCol));
    const rightCols = cols - leftCols;

    const cell = 38;
    const baseLeftPad = 56;
    const topPad = 52;
    const rightPad = 24;
    const bottomPad = 28;
    const gridW = cols * cell;
    const gridH = rows * cell;
    const rawW = baseLeftPad + gridW + rightPad;
    const vbW = Math.max(rawW, 240);
    const leftPad = baseLeftPad + Math.max(0, (vbW - rawW) / 2);
    const cutX = leftPad + leftCols * cell;
    const vbH = topPad + gridH + bottomPad;

    const dimLeft = highlightPart === 'right' || highlightPart === 'none';
    const dimRight = highlightPart === 'left' || highlightPart === 'none';

    return (
      <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
            Distributive Split: {rows} × ({leftCols} + {rightCols})
          </span>
          {showSplitSlider && onSplitChange && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1">
              <label htmlFor="distributive-split-slider" className="text-[11px] font-extrabold text-[var(--ink-muted)]">
                Cut at {leftCols} | {rightCols}
              </label>
              <input
                id="distributive-split-slider"
                type="range"
                min={1}
                max={cols - 1}
                value={leftCols}
                onChange={(e) => onSplitChange(Number(e.target.value))}
                className="w-24 accent-amber-700 sm:w-28"
              />
            </div>
          )}
        </div>

        <div className="flex justify-start overflow-x-auto rounded-xl border border-[var(--border-warm)] bg-white px-1 py-2 sm:justify-center">
          <svg
            viewBox={`0 0 ${vbW} ${vbH}`}
            width={vbW}
            height={vbH}
            className="h-auto max-w-full shrink-0 select-none"
            role="img"
            aria-label={`${rows} by ${cols} rectangle split into ${rows} by ${leftCols} and ${rows} by ${rightCols}`}
          >
            {/* Left part top bracket */}
            <line x1={leftPad} y1={32} x2={cutX - 2} y2={32} stroke="#b45309" strokeWidth="2" />
            <line x1={leftPad} y1={27} x2={leftPad} y2={37} stroke="#b45309" strokeWidth="2" />
            <line x1={cutX - 2} y1={27} x2={cutX - 2} y2={37} stroke="#b45309" strokeWidth="2" />
            <text
              x={leftPad + (leftCols * cell) / 2}
              y={21}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill="#92400e"
            >
              {leftCols}
            </text>

            {/* Right part top bracket */}
            <line x1={cutX + 2} y1={32} x2={leftPad + gridW} y2={32} stroke="#4338ca" strokeWidth="2" />
            <line x1={cutX + 2} y1={27} x2={cutX + 2} y2={37} stroke="#4338ca" strokeWidth="2" />
            <line
              x1={leftPad + gridW}
              y1={27}
              x2={leftPad + gridW}
              y2={37}
              stroke="#4338ca"
              strokeWidth="2"
            />
            <text
              x={cutX + (rightCols * cell) / 2}
              y={21}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill="#3730a3"
            >
              {rightCols}
            </text>

            {/* Left row bracket */}
            <line x1={leftPad - 18} y1={topPad} x2={leftPad - 18} y2={topPad + gridH} stroke="#334155" strokeWidth="2" />
            <line x1={leftPad - 23} y1={topPad} x2={leftPad - 13} y2={topPad} stroke="#334155" strokeWidth="2" />
            <line
              x1={leftPad - 23}
              y1={topPad + gridH}
              x2={leftPad - 13}
              y2={topPad + gridH}
              stroke="#334155"
              strokeWidth="2"
            />
            <text
              x={leftPad - 37}
              y={topPad + gridH / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="13"
              fontWeight="800"
              fill="#1e293b"
              transform={`rotate(-90 ${leftPad - 37} ${topPad + gridH / 2})`}
            >
              {rows} units
            </text>

            {/* Grid squares */}
            {Array.from({ length: rows }, (_, r) =>
              Array.from({ length: cols }, (_, c) => {
                const isLeft = c < leftCols;
                const dimmed = isLeft ? dimLeft : dimRight;
                const fill = dimmed ? '#f8fafc' : isLeft ? '#fef3c7' : '#e0e7ff';
                const stroke = dimmed ? '#cbd5e1' : isLeft ? '#d97706' : '#4f46e5';
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={leftPad + c * cell}
                    y={topPad + r * cell}
                    width={cell}
                    height={cell}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="1.2"
                  />
                );
              })
            )}

            {/* Outer rectangle border */}
            <rect
              x={leftPad}
              y={topPad}
              width={gridW}
              height={gridH}
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
            />

            {/* Dashed cut line */}
            <line
              x1={cutX}
              y1={topPad - 6}
              x2={cutX}
              y2={topPad + gridH + 6}
              stroke="#0f172a"
              strokeWidth="3"
              strokeDasharray="6 4"
            />

            {/* Optional part area badges inside each half */}
            {showPartAreas && (
              <>
                <rect
                  x={leftPad + (leftCols * cell) / 2 - 22}
                  y={topPad + gridH / 2 - 14}
                  width="44"
                  height="28"
                  rx="8"
                  fill="#ffffff"
                  fillOpacity="0.92"
                  stroke="#d97706"
                  strokeWidth="1.5"
                />
                <text
                  x={leftPad + (leftCols * cell) / 2}
                  y={topPad + gridH / 2 + 5}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="900"
                  fill="#92400e"
                >
                  {rows * leftCols}
                </text>

                <rect
                  x={cutX + (rightCols * cell) / 2 - 22}
                  y={topPad + gridH / 2 - 14}
                  width="44"
                  height="28"
                  rx="8"
                  fill="#ffffff"
                  fillOpacity="0.92"
                  stroke="#4f46e5"
                  strokeWidth="1.5"
                />
                <text
                  x={cutX + (rightCols * cell) / 2}
                  y={topPad + gridH / 2 + 5}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="900"
                  fill="#3730a3"
                >
                  {rows * rightCols}
                </text>
              </>
            )}

            <text
              x={vbW / 2}
              y={vbH - 7}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="#475569"
            >
              Total width: {cols} = {leftCols} + {rightCols}
            </text>
          </svg>
        </div>
      </div>
    );
  }

  // variant === 'composite'
  const {
    solution,
    cutMode,
    showCutLine = true,
    showPartAreas = false,
    showCutToggle = false,
    onCutModeChange,
  } = props;

  const { outerRows, outerCols, cutRows, cutCols } = solution;
  const topWidth = outerCols - cutCols;
  const bottomHeight = outerRows - cutRows;
  const activeSplit = cutMode === 'horizontal' ? solution.horizontal : solution.vertical;

  const cell = 38;
  const leftPad = 56;
  const topPad = 44;
  const rightPad = 54;
  const bottomPad = 40;
  const gridW = outerCols * cell;
  const gridH = outerRows * cell;
  const vbW = leftPad + gridW + rightPad;
  const vbH = topPad + gridH + bottomPad;

  const cutX = leftPad + topWidth * cell;
  const cutY = topPad + cutRows * cell;
  const rightX = leftPad + gridW;
  const botY = topPad + gridH;

  const lShapePoints = `${leftPad},${topPad} ${cutX},${topPad} ${cutX},${cutY} ${rightX},${cutY} ${rightX},${botY} ${leftPad},${botY}`;

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
          Composite L-Shape ({cutMode === 'horizontal' ? 'Horizontal Cut' : 'Vertical Cut'})
        </span>
        {showCutToggle && onCutModeChange && (
          <div
            role="group"
            aria-label="L-shape cut direction"
            className="inline-flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5"
          >
            <button
              type="button"
              aria-pressed={cutMode === 'horizontal'}
              onClick={() => onCutModeChange('horizontal')}
              className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                cutMode === 'horizontal'
                  ? 'bg-amber-700 text-white shadow-2xs'
                  : 'text-[var(--ink-muted)] hover:bg-amber-50'
              }`}
            >
              Horizontal Cut
            </button>
            <button
              type="button"
              aria-pressed={cutMode === 'vertical'}
              onClick={() => onCutModeChange('vertical')}
              className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                cutMode === 'vertical'
                  ? 'bg-amber-700 text-white shadow-2xs'
                  : 'text-[var(--ink-muted)] hover:bg-amber-50'
              }`}
            >
              Vertical Cut
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-start overflow-x-auto rounded-xl border border-[var(--border-warm)] bg-white px-1 py-2 sm:justify-center">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          width={vbW}
          height={vbH}
          className="h-auto max-w-full shrink-0 select-none"
          role="img"
          aria-label={`L-shaped figure made from ${outerRows} by ${outerCols} rectangle with ${cutRows} by ${cutCols} corner removed`}
        >
          {/* Ghost cutout reference */}
          <rect
            x={cutX}
            y={topPad}
            width={cutCols * cell}
            height={cutRows * cell}
            fill="#f8fafc"
            stroke="#cbd5e1"
            strokeWidth="1"
            strokeDasharray="4 3"
          />

          {/* Unit squares inside the L-shape */}
          {Array.from({ length: outerRows }, (_, r) =>
            Array.from({ length: outerCols }, (_, c) => {
              if (r < cutRows && c >= topWidth) return null;
              const inRectA =
                !showCutLine
                  ? true
                  : cutMode === 'horizontal'
                    ? r < cutRows
                    : c < topWidth;
              const fill = !showCutLine ? '#f8fafc' : inRectA ? '#fef3c7' : '#e0e7ff';
              const stroke = !showCutLine ? '#94a3b8' : inRectA ? '#d97706' : '#4f46e5';

              return (
                <rect
                  key={`${r}-${c}`}
                  x={leftPad + c * cell}
                  y={topPad + r * cell}
                  width={cell}
                  height={cell}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1.1"
                />
              );
            })
          )}

          {/* Outer L-shape outline */}
          <polygon
            points={lShapePoints}
            fill="none"
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Cut line */}
          {showCutLine &&
            (cutMode === 'horizontal' ? (
              <line
                x1={leftPad - 4}
                y1={cutY}
                x2={cutX + 6}
                y2={cutY}
                stroke="#0f172a"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            ) : (
              <line
                x1={cutX}
                y1={cutY - 6}
                x2={cutX}
                y2={botY + 4}
                stroke="#0f172a"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            ))}

          {/* Exterior side dimension labels */}
          <text
            x={leftPad + (topWidth * cell) / 2}
            y={topPad - 12}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="#1e293b"
          >
            {topWidth}
          </text>
          <text
            x={leftPad - 14}
            y={topPad + gridH / 2 + 4}
            textAnchor="end"
            fontSize="13"
            fontWeight="800"
            fill="#1e293b"
          >
            {outerRows}
          </text>
          <text
            x={leftPad + gridW / 2}
            y={botY + 22}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="#1e293b"
          >
            {outerCols}
          </text>
          <text
            x={rightX + 14}
            y={cutY + (bottomHeight * cell) / 2 + 4}
            textAnchor="start"
            fontSize="13"
            fontWeight="800"
            fill="#1e293b"
          >
            {bottomHeight}
          </text>
          <text
            x={cutX + 12}
            y={topPad + (cutRows * cell) / 2 + 4}
            textAnchor="start"
            fontSize="12"
            fontWeight="700"
            fill="#64748b"
          >
            {cutRows}
          </text>
          <text
            x={cutX + (cutCols * cell) / 2}
            y={cutY - 8}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#64748b"
          >
            {cutCols}
          </text>

          {/* Optional area badges on Rect A & Rect B */}
          {showPartAreas && showCutLine && (
            <>
              <rect
                x={leftPad + activeSplit.rectA.colOffset * cell + (activeSplit.rectA.cols * cell) / 2 - 22}
                y={topPad + activeSplit.rectA.rowOffset * cell + (activeSplit.rectA.rows * cell) / 2 - 14}
                width="44"
                height="28"
                rx="8"
                fill="#ffffff"
                fillOpacity="0.92"
                stroke="#d97706"
                strokeWidth="1.5"
              />
              <text
                x={leftPad + activeSplit.rectA.colOffset * cell + (activeSplit.rectA.cols * cell) / 2}
                y={topPad + activeSplit.rectA.rowOffset * cell + (activeSplit.rectA.rows * cell) / 2 + 5}
                textAnchor="middle"
                fontSize="14"
                fontWeight="900"
                fill="#92400e"
              >
                {activeSplit.rectA.area}
              </text>

              <rect
                x={leftPad + activeSplit.rectB.colOffset * cell + (activeSplit.rectB.cols * cell) / 2 - 22}
                y={topPad + activeSplit.rectB.rowOffset * cell + (activeSplit.rectB.rows * cell) / 2 - 14}
                width="44"
                height="28"
                rx="8"
                fill="#ffffff"
                fillOpacity="0.92"
                stroke="#4f46e5"
                strokeWidth="1.5"
              />
              <text
                x={leftPad + activeSplit.rectB.colOffset * cell + (activeSplit.rectB.cols * cell) / 2}
                y={topPad + activeSplit.rectB.rowOffset * cell + (activeSplit.rectB.rows * cell) / 2 + 5}
                textAnchor="middle"
                fontSize="14"
                fontWeight="900"
                fill="#3730a3"
              >
                {activeSplit.rectB.area}
              </text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
