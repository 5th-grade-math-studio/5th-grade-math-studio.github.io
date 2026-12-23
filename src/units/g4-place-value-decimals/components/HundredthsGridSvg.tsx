interface HundredthsGridSvgProps {
  /** Number of tenths-equivalent squares shaded first (Amber), e.g., 30 for 3/10 */
  tenthsSquares?: number;
  /** Number of extra hundredths squares shaded next (Emerald), e.g., 27 */
  hundredthsSquares?: number;
  /** Optional whole unit blocks rendered beside the 10x10 grid when value >= 1.00 */
  wholeBlocks?: number;
  /** Label shown above or below the grid */
  label?: string;
  /** Optional interactive click handler (receives 1..100 square index) */
  onToggleSquare?: (squareIndex1Based: number) => void;
  compact?: boolean;
}

export function HundredthsGridSvg({
  tenthsSquares = 0,
  hundredthsSquares = 0,
  wholeBlocks = 0,
  label,
  onToggleSquare,
  compact = false,
}: HundredthsGridSvgProps) {
  const safeWhole = Math.max(0, Math.min(9, Math.trunc(wholeBlocks)));
  const safeTenths = Math.max(0, Math.min(100, Math.trunc(tenthsSquares)));
  const safeHund = Math.max(0, Math.min(100 - safeTenths, Math.trunc(hundredthsSquares)));

  const cell = 20;
  const gridPx = cell * 10;
  const pad = 6;
  const vbSize = gridPx + pad * 2;

  const squares = [];
  for (let idx = 0; idx < 100; idx++) {
    // Column-major order so tenths fill neat vertical columns (10 squares per tenth)!
    const col = Math.floor(idx / 10);
    const row = idx % 10;
    const x = pad + col * cell;
    const y = pad + row * cell;
    const oneBased = idx + 1;

    const isTenth = idx < safeTenths;
    const isHund = !isTenth && idx < safeTenths + safeHund;
    const fill = isTenth ? '#fde68a' : isHund ? '#a7f3d0' : '#ffffff';
    const stroke = isTenth ? '#d97706' : isHund ? '#059669' : '#94a3b8';

    squares.push(
      <rect
        key={idx}
        x={x}
        y={y}
        width={cell}
        height={cell}
        fill={fill}
        stroke={stroke}
        strokeWidth="1"
        role={onToggleSquare ? 'button' : undefined}
        tabIndex={onToggleSquare ? 0 : undefined}
        aria-label={
          onToggleSquare
            ? `Hundredth square ${oneBased} of 100${isTenth || isHund ? ', shaded' : ''}`
            : undefined
        }
        className={onToggleSquare ? 'cursor-pointer transition-opacity hover:opacity-80' : undefined}
        onClick={onToggleSquare ? () => onToggleSquare(oneBased) : undefined}
        onKeyDown={
          onToggleSquare
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleSquare(oneBased);
                }
              }
            : undefined
        }
      />
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {label && (
        <div className="tabular-nums text-xs font-extrabold text-[var(--ink)] sm:text-sm">
          {label}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {safeWhole > 0 && (
          <div
            className="grid max-w-[116px] grid-cols-3 gap-1.5"
            aria-label={`${safeWhole} whole unit block${safeWhole === 1 ? '' : 's'}`}
          >
            {Array.from({ length: safeWhole }, (_, i) => (
              <svg
                key={i}
                viewBox="0 0 40 40"
                className={compact ? 'h-8 w-8' : 'h-10 w-10'}
                aria-hidden="true"
              >
                <rect
                  x="1.5"
                  y="1.5"
                  width="37"
                  height="37"
                  rx="4"
                  fill="#e0e7ff"
                  stroke="#4338ca"
                  strokeWidth="1.6"
                />
                <text x="20" y="24" textAnchor="middle" fontSize="13" fontWeight="900" fill="#312e81">
                  1
                </text>
              </svg>
            ))}
          </div>
        )}

        <svg
          viewBox={`0 0 ${vbSize} ${vbSize}`}
          className={compact ? 'h-40 w-40 max-w-full select-none' : 'h-56 w-56 max-w-full select-none sm:h-64 sm:w-64'}
          role={onToggleSquare ? 'group' : 'img'}
          aria-label={`10 by 10 hundredths grid with ${safeTenths + safeHund} shaded squares${
            safeWhole > 0 ? ` and ${safeWhole} whole unit blocks` : ''
          }`}
        >
          {squares}
          <rect
            x={pad}
            y={pad}
            width={gridPx}
            height={gridPx}
            fill="none"
            stroke="#1e293b"
            strokeWidth="2"
            pointerEvents="none"
          />
          {Array.from({ length: 9 }, (_, c) => (
            <line
              key={`tline-${c}`}
              x1={pad + (c + 1) * cell}
              y1={pad}
              x2={pad + (c + 1) * cell}
              y2={pad + gridPx}
              stroke="#475569"
              strokeWidth="1.2"
              pointerEvents="none"
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
