export interface RekenrekSvgProps {
  variant?: '20-bead' | '100-bead';
  rows: number[];
  hideTotal?: boolean;
  interactive?: boolean;
  onSlideRow?: (rowIndex: number, nextLeftCount: number) => void;
  ariaLabel?: string;
  className?: string;
}

export function RekenrekSvg({
  variant = '20-bead',
  rows,
  hideTotal = false,
  interactive = false,
  onSlideRow,
  ariaLabel,
  className = '',
}: RekenrekSvgProps) {
  const rowCount = variant === '100-bead' ? 10 : 2;
  const normalizedRows = Array.from({ length: rowCount }, (_, idx) => {
    const raw = rows[idx] ?? 0;
    return Math.max(0, Math.min(10, Math.round(raw)));
  });
  const total = normalizedRows.reduce((sum, n) => sum + n, 0);

  const beadRadius = variant === '100-bead' ? 9 : 12;
  const rowHeight = variant === '100-bead' ? 28 : 42;
  const frameLeft = 18;
  const frameWidth = 340;
  const frameTop = 14;
  const frameHeight = rowCount * rowHeight + 16;
  const vbWidth = 376;
  const vbHeight = frameTop + frameHeight + 14;

  const computedAria =
    ariaLabel ??
    `Rekenrek (${variant}) with ${
      hideTotal ? 'hidden total beads' : `${total} beads slid left`
    }`;

  return (
    <div
      className={`inline-flex w-full max-w-[480px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {variant === '100-bead' ? '100-Bead Rekenrek' : '20-Bead Rekenrek'}
        </span>
        {hideTotal ? (
          <span
            aria-label="Unknown bead total"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Left: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            Left: {total}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        className="h-auto w-full select-none"
        aria-hidden={interactive ? true : undefined}
      >
        <rect
          x={frameLeft}
          y={frameTop}
          width={frameWidth}
          height={frameHeight}
          rx="12"
          fill="#ffffff"
          stroke="#334155"
          strokeWidth="3.5"
        />

        {normalizedRows.map((leftCount, rIdx) => {
          const cy = frameTop + 8 + rIdx * rowHeight + rowHeight / 2;
          const rodStart = frameLeft + 12;
          const rodEnd = frameLeft + frameWidth - 12;
          const spacing = beadRadius * 2 + 2;

          return (
            <g key={rIdx}>
              <line
                x1={rodStart}
                y1={cy}
                x2={rodEnd}
                y2={cy}
                stroke="#64748b"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {Array.from({ length: 10 }, (_, bIdx) => {
                const isLeft = bIdx < leftCount;
                const isRedGroup = bIdx < 5;
                const cx = isLeft
                  ? rodStart + beadRadius + bIdx * spacing
                  : rodEnd - beadRadius - (9 - bIdx) * spacing;

                return (
                  <g key={bIdx}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={beadRadius}
                      fill={isRedGroup ? '#e11d48' : '#ffffff'}
                      stroke={isRedGroup ? '#881337' : '#1e293b'}
                      strokeWidth="2.2"
                    />
                    {isRedGroup ? (
                      <circle cx={cx} cy={cy} r={Math.max(2.5, beadRadius * 0.28)} fill="#fff1f2" />
                    ) : (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={Math.max(3, beadRadius - 4)}
                        fill="none"
                        stroke="#475569"
                        strokeWidth="1.2"
                        strokeDasharray="2.5 2"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>

      {interactive && (
        <div className="flex flex-col gap-1.5">
          {normalizedRows.map((leftCount, rIdx) => (
            <div
              key={rIdx}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5"
            >
              <span className="text-xs font-extrabold tabular-nums text-slate-800">
                Row {rIdx + 1}: {hideTotal ? '?' : leftCount}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSlideRow?.(rIdx, Math.max(0, leftCount - 1))}
                  disabled={leftCount <= 0}
                  aria-label={`−1 — slide 1 bead right on row ${rIdx + 1}`}
                  className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-black text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  −1
                </button>
                <button
                  type="button"
                  onClick={() => onSlideRow?.(rIdx, Math.min(10, leftCount + 1))}
                  disabled={leftCount >= 10}
                  aria-label={`+1 — slide 1 bead left on row ${rIdx + 1}`}
                  className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-rose-50 px-3 text-sm font-black text-rose-900 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  +1
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
