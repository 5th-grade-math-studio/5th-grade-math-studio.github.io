import { useId, type KeyboardEvent } from 'react';
import type { AreaFracSolution } from '../../../math/fractionsOps.ts';

export type AreaGridPart = 'cols' | 'rows' | 'overlap';

interface FractionAreaGridSvgProps {
  solution: AreaFracSolution;
  showRows?: boolean;
  showCols?: boolean;
  showOverlap?: boolean;
  captionOverride?: string;
  spotlightPart?: AreaGridPart | 'whole' | null;
  onTogglePart?: (part: AreaGridPart) => void;
}

function handleSvgKey(e: KeyboardEvent<SVGGElement>, fn?: () => void) {
  if (!fn) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fn();
  }
}

export function FractionAreaGridSvg({
  solution,
  showRows = true,
  showCols = true,
  showOverlap = true,
  captionOverride,
  spotlightPart = null,
  onTogglePart,
}: FractionAreaGridSvgProps) {
  const { a, b, aWhole, bWhole, overlapSquares, squaresPerWhole, mixedLabel } = solution;
  const rawId = useId();
  const stripePatternId = `overlap-stripe-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const rawLabel = `${overlapSquares}/${squaresPerWhole}`;
  const overlapCaption =
    mixedLabel === rawLabel ? `Overlap: ${rawLabel}` : `Overlap: ${rawLabel} = ${mixedLabel}`;
  const cols = aWhole * a.den;
  const rows = bWhole * b.den;
  const cellW = Math.min(36, Math.floor(260 / cols));
  const cellH = Math.min(36, Math.floor(220 / rows));
  const padL = 42;
  const padT = 30;
  const totalW = cols * cellW;
  const totalH = rows * cellH;
  const svgW = Math.max(264, padL + totalW + 24);
  const svgH = padT + totalH + 34;
  const gridX = Math.max(padL, (svgW - totalW) / 2 + 8);
  const interactive = Boolean(onTogglePart);

  const colHighlightX = gridX;
  const colHighlightW = a.num * cellW;
  const rowHighlightY = padT;
  const rowHighlightH = b.num * cellH;

  const bottomText =
    captionOverride ??
    (showOverlap
      ? overlapCaption
      : interactive
        ? 'Tap shaded overlap or here to reveal product'
        : `${squaresPerWhole} parts per 1×1 whole`);

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      className="mx-auto w-full max-w-[380px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1.5"
      role={interactive ? 'group' : 'img'}
      aria-label={`Fraction area model ${solution.aLabel} times ${solution.bLabel}`}
    >
      <defs>
        <pattern
          id={stripePatternId}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect x="0" y="0" width="4" height="8" fill="#c7d2fe" />
          <rect x="4" y="0" width="4" height="8" fill="#fde68a" />
        </pattern>
      </defs>

      {/* Top Factor A (Columns) label / interactive toggle */}
      {interactive ? (
        <g
          role="button"
          tabIndex={0}
          aria-label={showCols ? `Hide Factor A columns ${solution.aLabel}` : `Reveal Factor A columns ${solution.aLabel}`}
          onClick={() => onTogglePart?.('cols')}
          onKeyDown={(e) => handleSvgKey(e, () => onTogglePart?.('cols'))}
          className="cursor-pointer focus:outline-none"
        >
          <rect
            x={gridX + Math.max(0, (colHighlightW - 46) / 2)}
            y={4}
            width={46}
            height={20}
            rx={6}
            fill={showCols ? '#e0e7ff' : '#f8fafc'}
            stroke={spotlightPart === 'cols' ? '#3730a3' : '#6366f1'}
            strokeWidth={spotlightPart === 'cols' ? 2 : 1.3}
            strokeDasharray={showCols ? undefined : '3 2'}
          />
          <text
            x={gridX + Math.max(0, (colHighlightW - 46) / 2) + 23}
            y={18}
            textAnchor="middle"
            className="fill-indigo-900 text-[11px] font-black"
          >
            {showCols ? solution.aLabel : 'A: ?'}
          </text>
        </g>
      ) : (
        showCols && (
          <text x={gridX + (a.num * cellW) / 2} y={18} textAnchor="middle" className="fill-indigo-800 text-[11px] font-black">
            {solution.aLabel}
          </text>
        )
      )}

      {/* Left Factor B (Rows) label / interactive toggle */}
      {interactive ? (
        <g
          role="button"
          tabIndex={0}
          aria-label={showRows ? `Hide Factor B rows ${solution.bLabel}` : `Reveal Factor B rows ${solution.bLabel}`}
          onClick={() => onTogglePart?.('rows')}
          onKeyDown={(e) => handleSvgKey(e, () => onTogglePart?.('rows'))}
          className="cursor-pointer focus:outline-none"
        >
          <rect
            x={4}
            y={padT + Math.max(0, (rowHighlightH - 22) / 2)}
            width={32}
            height={22}
            rx={6}
            fill={showRows ? '#fef3c7' : '#f8fafc'}
            stroke={spotlightPart === 'rows' ? '#92400e' : '#f59e0b'}
            strokeWidth={spotlightPart === 'rows' ? 2 : 1.3}
            strokeDasharray={showRows ? undefined : '3 2'}
          />
          <text
            x={20}
            y={padT + Math.max(0, (rowHighlightH - 22) / 2) + 15}
            textAnchor="middle"
            className="fill-amber-900 text-[10px] font-black"
          >
            {showRows ? solution.bLabel : 'B: ?'}
          </text>
        </g>
      ) : (
        showRows && (
          <text
            x={gridX - 16}
            y={padT + (b.num * cellH) / 2}
            textAnchor="middle"
            transform={`rotate(-90 ${gridX - 16} ${padT + (b.num * cellH) / 2})`}
            className="fill-amber-800 text-[11px] font-black"
          >
            {solution.bLabel}
          </text>
        )
      )}

      {/* Grid cells */}
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => {
          const isColCell = c < a.num;
          const isRowCell = r < b.num;
          const inCol = showCols && isColCell;
          const inRow = showRows && isRowCell;
          let fill = '#ffffff';
          if (inCol && inRow && showOverlap) fill = '#34d399';
          else if (inCol && inRow) fill = `url(#${stripePatternId})`;
          else if (inCol) fill = '#c7d2fe';
          else if (inRow) fill = '#fde68a';

          const targetPart: AreaGridPart | null = !interactive
            ? null
            : isColCell && isRowCell
              ? showCols && showRows
                ? 'overlap'
                : !showCols
                  ? 'cols'
                  : 'rows'
              : isColCell
                ? 'cols'
                : isRowCell
                  ? 'rows'
                  : null;

          return (
            <rect
              key={`${r}-${c}`}
              x={gridX + c * cellW}
              y={padT + r * cellH}
              width={cellW}
              height={cellH}
              fill={fill}
              stroke="#94a3b8"
              strokeWidth="0.9"
              onClick={targetPart ? () => onTogglePart?.(targetPart) : undefined}
              className={targetPart ? 'cursor-pointer' : undefined}
            />
          );
        })
      )}

      {/* Whole unit borders */}
      {Array.from({ length: aWhole }).map((_, wi) =>
        Array.from({ length: bWhole }).map((__, hi) => (
          <rect
            key={`w-${wi}-${hi}`}
            x={gridX + wi * a.den * cellW}
            y={padT + hi * b.den * cellH}
            width={a.den * cellW}
            height={b.den * cellH}
            fill="none"
            stroke={spotlightPart === 'whole' && wi === 0 && hi === 0 ? '#0f766e' : '#1e293b'}
            strokeWidth={spotlightPart === 'whole' && wi === 0 && hi === 0 ? 3.2 : 2.2}
            className="pointer-events-none"
          />
        ))
      )}

      {/* Spotlight rings */}
      {spotlightPart === 'cols' && (
        <rect
          x={colHighlightX}
          y={padT}
          width={colHighlightW}
          height={totalH}
          fill="none"
          stroke="#4338ca"
          strokeWidth="2.8"
          className="pointer-events-none"
        />
      )}
      {spotlightPart === 'rows' && (
        <rect
          x={gridX}
          y={rowHighlightY}
          width={totalW}
          height={rowHighlightH}
          fill="none"
          stroke="#b45309"
          strokeWidth="2.8"
          className="pointer-events-none"
        />
      )}
      {spotlightPart === 'overlap' && (
        <rect
          x={colHighlightX}
          y={rowHighlightY}
          width={colHighlightW}
          height={rowHighlightH}
          fill="none"
          stroke="#047857"
          strokeWidth="3"
          className="pointer-events-none"
        />
      )}

      {/* Bottom caption / interactive overlap toggle */}
      {interactive ? (
        <g
          role="button"
          tabIndex={0}
          aria-label={showOverlap ? `Hide overlap ${overlapCaption}` : 'Reveal overlap product'}
          onClick={() => onTogglePart?.('overlap')}
          onKeyDown={(e) => handleSvgKey(e, () => onTogglePart?.('overlap'))}
          className="cursor-pointer focus:outline-none"
        >
          <rect
            x={16}
            y={padT + totalH + 6}
            width={svgW - 32}
            height={22}
            rx={8}
            fill={showOverlap ? '#ecfdf5' : '#f8fafc'}
            stroke={spotlightPart === 'overlap' || showOverlap ? '#10b981' : '#94a3b8'}
            strokeWidth={1.3}
            strokeDasharray={showOverlap ? undefined : '4 3'}
          />
          <text
            x={svgW / 2}
            y={padT + totalH + 21}
            textAnchor="middle"
            className={showOverlap ? 'fill-emerald-900 text-[11px] font-extrabold' : 'fill-slate-600 text-[10px] font-bold'}
          >
            {showOverlap ? overlapCaption : 'Overlap: ? (tap to reveal)'}
          </text>
        </g>
      ) : (
        <text x={svgW / 2} y={padT + totalH + 21} textAnchor="middle" className="fill-emerald-900 text-[11px] font-extrabold">
          {bottomText}
        </text>
      )}
    </svg>
  );
}
