import { formatDenomName, type UnlikeFractionSolution } from '../../../math/fractionsUnlike.ts';

export interface FractionSplitterBarsSvgProps {
  solution: UnlikeFractionSolution;
  splitA?: number;
  splitB?: number;
  showConversion?: boolean;
  showBorrow?: boolean;
  showResult?: boolean;
  interactive?: boolean;
  onSplitAChange?: (next: number) => void;
  onSplitBChange?: (next: number) => void;
  onSnapToLcd?: () => void;
}

function renderWholeBadges(
  count: number,
  xStart: number,
  y: number,
  fill: string,
  stroke: string,
  highlightLastIndigo = false
) {
  if (count <= 0) return null;
  const boxW = 18;
  const boxH = 14;
  const gap = 4;

  if (count > 4) {
    if (highlightLastIndigo) {
      return (
        <g>
          <rect
            x={xStart}
            y={y}
            width={boxW}
            height={boxH}
            rx="3"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <text
            x={xStart + boxW / 2}
            y={y + 10.5}
            textAnchor="middle"
            className="fill-slate-800 text-[10px] font-black"
          >
            1
          </text>
          <text
            x={xStart + boxW + 3}
            y={y + 10.5}
            className="fill-slate-600 text-[10px] font-extrabold tabular-nums"
          >
            ×{count - 1}
          </text>
          <rect
            x={xStart + boxW + 24}
            y={y}
            width={boxW}
            height={boxH}
            rx="3"
            fill="#e0e7ff"
            stroke="#6366f1"
            strokeWidth="1.8"
            strokeDasharray="3 2"
          />
          <text
            x={xStart + boxW + 24 + boxW / 2}
            y={y + 10.5}
            textAnchor="middle"
            className="fill-indigo-800 text-[10px] font-black"
          >
            1
          </text>
        </g>
      );
    }
    return (
      <g>
        <rect
          x={xStart}
          y={y}
          width={boxW}
          height={boxH}
          rx="3"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <text
          x={xStart + boxW / 2}
          y={y + 10.5}
          textAnchor="middle"
          className="fill-slate-800 text-[10px] font-black"
        >
          1
        </text>
        <text
          x={xStart + boxW + 4}
          y={y + 10.5}
          className="fill-slate-600 text-[10px] font-extrabold tabular-nums"
        >
          ×{count}
        </text>
      </g>
    );
  }

  return (
    <g>
      {Array.from({ length: count }).map((_, idx) => {
        const isBorrowedLast = highlightLastIndigo && idx === count - 1;
        return (
          <g key={idx}>
            <rect
              x={xStart + idx * (boxW + gap)}
              y={y}
              width={boxW}
              height={boxH}
              rx="3"
              fill={isBorrowedLast ? '#e0e7ff' : fill}
              stroke={isBorrowedLast ? '#6366f1' : stroke}
              strokeWidth={isBorrowedLast ? '1.8' : '1.2'}
              strokeDasharray={isBorrowedLast ? '3 2' : undefined}
            />
            <text
              x={xStart + idx * (boxW + gap) + boxW / 2}
              y={y + 10.5}
              textAnchor="middle"
              className={`text-[10px] font-black ${isBorrowedLast ? 'fill-indigo-800' : 'fill-slate-800'}`}
            >
              1
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function FractionSplitterBarsSvg({
  solution,
  splitA,
  splitB,
  showConversion = true,
  showBorrow = true,
  showResult = true,
  interactive = false,
  onSplitAChange,
  onSplitBChange,
  onSnapToLcd,
}: FractionSplitterBarsSvgProps) {
  const { a, b, lcd, aScale, bScale, aEquivNum, bEquivNum, op, needsBorrow, needsCarry } = solution;

  const effSplitA = Math.max(1, splitA ?? (showConversion ? aScale : 1));
  const effSplitB = Math.max(1, splitB ?? (showConversion ? bScale : 1));

  const partsA = a.den * effSplitA;
  const partsB = b.den * effSplitB;
  const shadedA = a.num * effSplitA;
  const shadedB = b.num * effSplitB;
  const barsAligned = partsA === partsB;

  const svgW = 408;
  const startX = 24;
  const barW = 360;
  const barH = 28;

  // Compute vertical layout dynamically so nothing overlaps or clips
  const rowAY = 32;
  const showBorrowRow = needsBorrow && showBorrow;
  const borrowRowY = rowAY + barH + 26;
  const alignBannerY = (showBorrowRow ? borrowRowY + barH : rowAY + barH) + 22;
  const rowBY = alignBannerY + 30;

  const hasCarrySecondBar =
    showResult && op === 'add' && needsCarry && solution.rawFracNumResult > lcd;
  const hasSubBorrowSecondBar = showResult && op === 'sub' && needsBorrow;
  const resultHeaderY = rowBY + barH + 34;
  const resultBar1Y = resultHeaderY + 8;
  const resultBar2Y = resultBar1Y + barH + 8;
  const resultBottomY = showResult
    ? (hasCarrySecondBar || hasSubBorrowSecondBar ? resultBar2Y : resultBar1Y) + barH
    : rowBY + barH;

  const svgH = resultBottomY + 34;

  const maxSplitA = Math.max(6, Math.min(12, aScale));
  const maxSplitB = Math.max(6, Math.min(12, bScale));

  return (
    <div className="min-w-0 space-y-3">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="mx-auto block w-full max-w-[460px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1.5"
        role="img"
        aria-label={`Equivalent fraction bar model for ${solution.equationLabel}`}
      >
        {/* Alignment vertical dashed guides split per bar so they never cross text headers or pills */}
        {barsAligned && (
          <g opacity="0.55">
            {Array.from({ length: partsA + 1 }).map((_, idx) => {
              const x = startX + (idx * barW) / partsA;
              const isEdge = idx === 0 || idx === partsA;
              return (
                <g key={`guide-${idx}`}>
                  <line
                    x1={x}
                    y1={rowAY}
                    x2={x}
                    y2={rowAY + barH + 5}
                    stroke="#10b981"
                    strokeWidth={isEdge ? '1.4' : '0.9'}
                    strokeDasharray="3 3"
                  />
                  {showBorrowRow && (
                    <line
                      x1={x}
                      y1={borrowRowY}
                      x2={x}
                      y2={borrowRowY + barH + 5}
                      stroke="#10b981"
                      strokeWidth={isEdge ? '1.4' : '0.9'}
                      strokeDasharray="3 3"
                    />
                  )}
                  <line
                    x1={x}
                    y1={rowBY}
                    x2={x}
                    y2={rowBY + barH + 5}
                    stroke="#10b981"
                    strokeWidth={isEdge ? '1.4' : '0.9'}
                    strokeDasharray="3 3"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* BAR A */}
        <g>
          <text x={startX} y={rowAY - 10} className="fill-slate-800 text-[12px] font-black">
            1st: {solution.aLabel}
          </text>
          {a.whole > 0 && renderWholeBadges(a.whole, startX + 94, rowAY - 21, '#eef2f6', '#64748b', showBorrowRow)}
          <text
            x={startX + barW}
            y={rowAY - 10}
            textAnchor="end"
            className="fill-indigo-700 text-[11px] font-extrabold tabular-nums"
          >
            {effSplitA > 1 ? `${a.num}/${a.den} = ${shadedA}/${partsA} (×${effSplitA})` : `${a.num}/${a.den}`}
          </text>

          <rect
            x={startX}
            y={rowAY}
            width={barW}
            height={barH}
            rx="5"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="1.6"
          />

          {/* Subdivided pieces for Bar A */}
          {Array.from({ length: partsA }).map((_, idx) => {
            const cellW = barW / partsA;
            const isFilled = idx < shadedA;
            const isOriginalBoundary = idx > 0 && idx % effSplitA === 0;
            return (
              <g key={`a-${idx}`}>
                <rect
                  x={startX + idx * cellW}
                  y={rowAY}
                  width={cellW}
                  height={barH}
                  fill={isFilled ? '#c7d2fe' : 'transparent'}
                  stroke={isOriginalBoundary ? '#334155' : '#6366f1'}
                  strokeWidth={isOriginalBoundary ? '1.6' : '0.75'}
                  strokeOpacity={isOriginalBoundary ? 0.9 : 0.45}
                />
              </g>
            );
          })}
          {/* Crisp outer border for Bar A */}
          <rect
            x={startX}
            y={rowAY}
            width={barW}
            height={barH}
            rx="5"
            fill="none"
            stroke="#1e293b"
            strokeWidth="1.8"
          />
        </g>

        {/* Optional Borrowed Whole Row for Bar A */}
        {showBorrowRow && (
          <g>
            <text x={startX} y={borrowRowY - 6} className="fill-indigo-800 text-[10.5px] font-extrabold">
              Borrowed 1 whole = {lcd}/{lcd} (now {solution.aAfterBorrowWhole} {solution.aAfterBorrowNum}/{lcd})
            </text>
            <rect
              x={startX}
              y={borrowRowY}
              width={barW}
              height={barH}
              rx="5"
              fill="#e0e7ff"
              stroke="#4f46e5"
              strokeWidth="1.6"
            />
            {Array.from({ length: lcd }).map((_, idx) => {
              const cellW = barW / lcd;
              return (
                <line
                  key={`borrow-tick-${idx}`}
                  x1={startX + idx * cellW}
                  y1={borrowRowY}
                  x2={startX + idx * cellW}
                  y2={borrowRowY + barH}
                  stroke="#4f46e5"
                  strokeWidth="0.9"
                  strokeOpacity="0.6"
                />
              );
            })}
            <rect
              x={startX}
              y={borrowRowY}
              width={barW}
              height={barH}
              rx="5"
              fill="none"
              stroke="#4338ca"
              strokeWidth="1.8"
            />
          </g>
        )}

        {/* Alignment Status Pill between Bar A & Bar B */}
        <g>
          <rect
            x={startX}
            y={alignBannerY - 12}
            width={barW}
            height={20}
            rx="10"
            fill={barsAligned ? '#d1fae5' : '#f5f1ea'}
            stroke={barsAligned ? '#10b981' : '#dfd7cb'}
            strokeWidth="1.2"
          />
          <text
            x={svgW / 2}
            y={alignBannerY + 2}
            textAnchor="middle"
            className={`text-[10.5px] font-extrabold ${barsAligned ? 'fill-emerald-900' : 'fill-slate-600'}`}
          >
            {barsAligned
              ? `Aligned! Both bars split into ${partsA} equal parts (1/${partsA})`
              : `1st bar: ${partsA} parts · 2nd bar: ${partsB} parts — split until counts match`}
          </text>
        </g>

        {/* BAR B */}
        <g>
          <text x={startX} y={rowBY - 10} className="fill-amber-900 text-[12px] font-black">
            2nd: {solution.bLabel}
          </text>
          {b.whole > 0 && renderWholeBadges(b.whole, startX + 94, rowBY - 21, '#fef3c7', '#d97706')}
          <text
            x={startX + barW}
            y={rowBY - 10}
            textAnchor="end"
            className="fill-amber-800 text-[11px] font-extrabold tabular-nums"
          >
            {effSplitB > 1 ? `${b.num}/${b.den} = ${shadedB}/${partsB} (×${effSplitB})` : `${b.num}/${b.den}`}
          </text>

          <rect
            x={startX}
            y={rowBY}
            width={barW}
            height={barH}
            rx="5"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="1.6"
          />
          {Array.from({ length: partsB }).map((_, idx) => {
            const cellW = barW / partsB;
            const isFilled = idx < shadedB;
            const isOriginalBoundary = idx > 0 && idx % effSplitB === 0;
            return (
              <rect
                key={`b-${idx}`}
                x={startX + idx * cellW}
                y={rowBY}
                width={cellW}
                height={barH}
                fill={isFilled ? '#fde68a' : 'transparent'}
                stroke={isOriginalBoundary ? '#334155' : '#d97706'}
                strokeWidth={isOriginalBoundary ? '1.6' : '0.75'}
                strokeOpacity={isOriginalBoundary ? 0.9 : 0.45}
              />
            );
          })}
          <rect
            x={startX}
            y={rowBY}
            width={barW}
            height={barH}
            rx="5"
            fill="none"
            stroke="#1e293b"
            strokeWidth="1.8"
          />
        </g>

        {/* COMBINED RESULT BAR */}
        {showResult && (
          <g>
            <text x={startX} y={resultHeaderY} className="fill-emerald-900 text-[12px] font-black">
              Result: {solution.formattedAnswer}
            </text>
            {solution.rawWholeResult > 0 &&
              renderWholeBadges(
                solution.rawWholeResult,
                startX + 124,
                resultHeaderY - 11,
                '#d1fae5',
                '#059669'
              )}
            {op === 'add' && needsCarry && (
              <g>
                <rect
                  x={startX + barW - 116}
                  y={resultHeaderY - 12}
                  width={116}
                  height={16}
                  rx="8"
                  fill="#e0e7ff"
                  stroke="#6366f1"
                  strokeWidth="1"
                />
                <text
                  x={startX + barW - 58}
                  y={resultHeaderY - 1}
                  textAnchor="middle"
                  className="fill-indigo-900 text-[10px] font-extrabold"
                >
                  Carry: {lcd}/{lcd} = +1 whole
                </text>
              </g>
            )}
            {op === 'sub' && !needsBorrow && (
              <text
                x={startX + barW}
                y={resultHeaderY}
                textAnchor="end"
                className="fill-rose-800 text-[10.5px] font-extrabold tabular-nums"
              >
                {aEquivNum}/{lcd} − {bEquivNum}/{lcd} = {solution.rawFracNumResult}/{lcd}
              </text>
            )}

            {/* Addition Result Bars */}
            {op === 'add' && (
              <>
                <rect
                  x={startX}
                  y={resultBar1Y}
                  width={barW}
                  height={barH}
                  rx="5"
                  fill="#f8fafc"
                  stroke="#065f46"
                  strokeWidth="1.6"
                />
                {Array.from({ length: lcd }).map((_, idx) => {
                  const cellW = barW / lcd;
                  const totalAdded = solution.rawFracNumResult;
                  const filled = idx < Math.min(lcd, totalAdded);
                  const isFromA = idx < aEquivNum;
                  return (
                    <rect
                      key={`res-add-1-${idx}`}
                      x={startX + idx * cellW}
                      y={resultBar1Y}
                      width={cellW}
                      height={barH}
                      fill={filled ? (isFromA ? '#a7f3d0' : '#6ee7b7') : 'transparent'}
                      stroke="#059669"
                      strokeWidth="0.9"
                    />
                  );
                })}
                <rect
                  x={startX}
                  y={resultBar1Y}
                  width={barW}
                  height={barH}
                  rx="5"
                  fill="none"
                  stroke="#065f46"
                  strokeWidth="1.8"
                />

                {hasCarrySecondBar && (
                  <g>
                    <rect
                      x={startX}
                      y={resultBar2Y}
                      width={barW}
                      height={barH}
                      rx="5"
                      fill="#f8fafc"
                      stroke="#065f46"
                      strokeWidth="1.6"
                    />
                    {Array.from({ length: lcd }).map((_, idx) => {
                      const cellW = barW / lcd;
                      const rem = solution.rawFracNumResult - lcd;
                      const filled = idx < rem;
                      return (
                        <rect
                          key={`res-add-2-${idx}`}
                          x={startX + idx * cellW}
                          y={resultBar2Y}
                          width={cellW}
                          height={barH}
                          fill={filled ? '#34d399' : 'transparent'}
                          stroke="#059669"
                          strokeWidth="0.9"
                        />
                      );
                    })}
                    <rect
                      x={startX}
                      y={resultBar2Y}
                      width={barW}
                      height={barH}
                      rx="5"
                      fill="none"
                      stroke="#065f46"
                      strokeWidth="1.8"
                    />
                  </g>
                )}
              </>
            )}

            {/* Subtraction Result Bars (Emerald kept + Rose crossed-out overlay) */}
            {op === 'sub' && (
              <>
                {!hasSubBorrowSecondBar ? (
                  <g>
                    <rect
                      x={startX}
                      y={resultBar1Y}
                      width={barW}
                      height={barH}
                      rx="5"
                      fill="#f8fafc"
                      stroke="#065f46"
                      strokeWidth="1.6"
                    />
                    {Array.from({ length: lcd }).map((_, idx) => {
                      const cellW = barW / lcd;
                      const x = startX + idx * cellW;
                      const kept = idx < solution.rawFracNumResult;
                      const removed =
                        idx >= solution.rawFracNumResult && idx < solution.aAfterBorrowNum;
                      return (
                        <g key={`res-sub-${idx}`}>
                          <rect
                            x={x}
                            y={resultBar1Y}
                            width={cellW}
                            height={barH}
                            fill={kept ? '#6ee7b7' : removed ? '#ffe4e6' : 'transparent'}
                            stroke={removed ? '#fb7185' : '#059669'}
                            strokeWidth="0.9"
                          />
                          {removed && (
                            <line
                              x1={x + 2}
                              y1={resultBar1Y + barH - 2}
                              x2={x + cellW - 2}
                              y2={resultBar1Y + 2}
                              stroke="#e11d48"
                              strokeWidth="1.8"
                            />
                          )}
                        </g>
                      );
                    })}
                    <rect
                      x={startX}
                      y={resultBar1Y}
                      width={barW}
                      height={barH}
                      rx="5"
                      fill="none"
                      stroke="#065f46"
                      strokeWidth="1.8"
                    />
                  </g>
                ) : (
                  /* Borrowed subtraction: 2 bars totaling lcd + aEquivNum slices, bEquivNum crossed out in Rose from the top end */
                  <>
                    {[0, 1].map((barIdx) => {
                      const y = barIdx === 0 ? resultBar1Y : resultBar2Y;
                      return (
                        <g key={`res-sub-b-${barIdx}`}>
                          <rect
                            x={startX}
                            y={y}
                            width={barW}
                            height={barH}
                            rx="5"
                            fill="#f8fafc"
                            stroke="#065f46"
                            strokeWidth="1.6"
                          />
                          {Array.from({ length: lcd }).map((_, idx) => {
                            const globalIdx = barIdx * lcd + idx;
                            const cellW = barW / lcd;
                            const x = startX + idx * cellW;
                            const kept = globalIdx < solution.rawFracNumResult;
                            const removed =
                              globalIdx >= solution.rawFracNumResult &&
                              globalIdx < solution.aAfterBorrowNum;
                            return (
                              <g key={`res-sub-b-${barIdx}-${idx}`}>
                                <rect
                                  x={x}
                                  y={y}
                                  width={cellW}
                                  height={barH}
                                  fill={kept ? '#6ee7b7' : removed ? '#ffe4e6' : 'transparent'}
                                  stroke={removed ? '#fb7185' : '#059669'}
                                  strokeWidth="0.9"
                                />
                                {removed && (
                                  <line
                                    x1={x + 2}
                                    y1={y + barH - 2}
                                    x2={x + cellW - 2}
                                    y2={y + 2}
                                    stroke="#e11d48"
                                    strokeWidth="1.8"
                                  />
                                )}
                              </g>
                            );
                          })}
                          <rect
                            x={startX}
                            y={y}
                            width={barW}
                            height={barH}
                            rx="5"
                            fill="none"
                            stroke="#065f46"
                            strokeWidth="1.8"
                          />
                        </g>
                      );
                    })}
                  </>
                )}
              </>
            )}
          </g>
        )}

        {/* Bottom Caption */}
        <text
          x={svgW / 2}
          y={svgH - 10}
          textAnchor="middle"
          className="fill-slate-600 text-[10.5px] font-bold"
        >
          {showResult
            ? `${solution.equationLabel} = ${solution.formattedAnswer} (LCD ${lcd})`
            : `Split each bar until both denominators match`}
        </text>
      </svg>

      {interactive && (
        <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
          <div className="grid gap-3 @min-[640px]:grid-cols-2">
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-xs font-extrabold text-indigo-900">
                <span>Split 1st Bar ({formatDenomName(a.den)})</span>
                <span className="tabular-nums">
                  ×{effSplitA} → {partsA} parts
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={maxSplitA}
                value={effSplitA}
                onChange={(e) => onSplitAChange?.(Number.parseInt(e.target.value, 10))}
                aria-label="Split first fraction bar multiplier"
                className="w-full accent-indigo-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-xs font-extrabold text-amber-900">
                <span>Split 2nd Bar ({formatDenomName(b.den)})</span>
                <span className="tabular-nums">
                  ×{effSplitB} → {partsB} parts
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={maxSplitB}
                value={effSplitB}
                onChange={(e) => onSplitBChange?.(Number.parseInt(e.target.value, 10))}
                aria-label="Split second fraction bar multiplier"
                className="w-full accent-amber-600"
              />
            </label>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">
              {barsAligned
                ? `Great! Both bars are split into matching ${formatDenomName(partsA)}.`
                : `Try sliding until ${a.den} × split = ${b.den} × split.`}
            </span>
            {onSnapToLcd && (
              <button
                type="button"
                onClick={onSnapToLcd}
                className="min-h-[44px] rounded-xl border border-teal-700 bg-teal-700 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-teal-800"
              >
                Snap to Common Denominator (LCD = {lcd})
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
