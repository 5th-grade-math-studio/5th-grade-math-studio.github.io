interface Array5x5BoardProps {
  rows: number;
  cols: number;
  highlightedRows?: number;
  hideTotal?: boolean;
  interactive?: boolean;
  onRowClick?: (rowNumber: number) => void;
}

export function Array5x5Board({
  rows,
  cols,
  highlightedRows = 0,
  hideTotal = false,
  interactive = false,
  onRowClick,
}: Array5x5BoardProps) {
  const safeR = Math.max(1, Math.min(5, Math.round(rows)));
  const safeC = Math.max(1, Math.min(5, Math.round(cols)));
  const total = safeR * safeC;

  const cell = 38;
  const gap = 6;
  const leftPad = 56;
  const topPad = 36;
  const rightPad = 36;
  const bottomPad = 24;

  const gridW = safeC * cell + (safeC - 1) * gap;
  const gridH = safeR * cell + (safeR - 1) * gap;
  const vbW = leftPad + gridW + rightPad;
  const vbH = topPad + gridH + bottomPad;

  return (
    <div
      className="min-w-0 w-full max-w-[440px] rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3"
      role={interactive && onRowClick ? 'group' : 'img'}
      aria-label={`Rectangular array with ${safeR} ${safeR === 1 ? 'row' : 'rows'} and ${safeC} ${
        safeC === 1 ? 'column' : 'columns'
      }${hideTotal ? '' : `, total ${total} tiles`}`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Array ({safeR} {safeR === 1 ? 'row' : 'rows'} × {safeC} {safeC === 1 ? 'col' : 'cols'})
        </span>
        {hideTotal ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
            Total: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            Total: {total}
          </span>
        )}
      </div>

      <div className="flex justify-start overflow-x-auto rounded-xl border border-[var(--border-warm)] bg-white px-1 py-2 sm:justify-center">
        <svg viewBox={`0 0 ${vbW} ${vbH}`} className="h-auto w-full min-w-[240px] max-w-[360px] select-none">
          <text x={leftPad + gridW / 2} y="18" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1e293b">
            {safeC} {safeC === 1 ? 'tile' : 'tiles'} in each row
          </text>
          <text
            x="20"
            y={topPad + gridH / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="12"
            fontWeight="800"
            fill="#92400e"
            transform={`rotate(-90 20 ${topPad + gridH / 2})`}
          >
            {safeR} {safeR === 1 ? 'row' : 'rows'}
          </text>

          {Array.from({ length: safeR }, (_, rIdx) => {
            const rowNum = rIdx + 1;
            const y = topPad + rIdx * (cell + gap);
            const isHighlighted = rowNum <= highlightedRows;
            const running = rowNum * safeC;
            return (
              <g
                key={rowNum}
                role={interactive && onRowClick ? 'button' : undefined}
                tabIndex={interactive && onRowClick ? 0 : undefined}
                aria-label={
                  interactive && onRowClick
                    ? `Row ${rowNum}: ${running} tiles total`
                    : undefined
                }
                className={interactive ? 'cursor-pointer' : undefined}
                onClick={interactive ? () => onRowClick?.(rowNum) : undefined}
                onKeyDown={
                  interactive && onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(rowNum);
                        }
                      }
                    : undefined
                }
              >
                {Array.from({ length: safeC }, (__, cIdx) => {
                  const x = leftPad + cIdx * (cell + gap);
                  return (
                    <rect
                      key={`${rIdx}-${cIdx}`}
                      x={x}
                      y={y}
                      width={cell}
                      height={cell}
                      rx="8"
                      fill={isHighlighted ? '#d1fae5' : '#fef3c7'}
                      stroke={isHighlighted ? '#059669' : '#d97706'}
                      strokeWidth="1.8"
                    />
                  );
                })}
                {isHighlighted && (
                  <text
                    x={leftPad + gridW + 8}
                    y={y + cell / 2 + 4}
                    fontSize="11"
                    fontWeight="800"
                    fill="#3730a3"
                  >
                    {running}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
