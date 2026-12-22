import { useId } from 'react';
import type { AreaFracSolution } from '../../../math/fractionsOps.ts';

interface FractionAreaGridSvgProps {
  solution: AreaFracSolution;
  showRows?: boolean;
  showCols?: boolean;
  showOverlap?: boolean;
}

export function FractionAreaGridSvg({
  solution,
  showRows = true,
  showCols = true,
  showOverlap = true,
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
  const padL = 34;
  const padT = 28;
  const totalW = cols * cellW;
  const totalH = rows * cellH;
  const svgW = Math.max(250, padL + totalW + 24);
  const svgH = padT + totalH + 28;
  const gridX = Math.max(padL, (svgW - totalW) / 2 + 6);

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      className="mx-auto w-full max-w-[380px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1.5"
      role="img"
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
      {showCols && (
        <text x={gridX + (a.num * cellW) / 2} y={17} textAnchor="middle" className="fill-indigo-800 text-[11px] font-black">
          {solution.aLabel}
        </text>
      )}
      {showRows && (
        <text
          x={gridX - 16}
          y={padT + (b.num * cellH) / 2}
          textAnchor="middle"
          transform={`rotate(-90 ${gridX - 16} ${padT + (b.num * cellH) / 2})`}
          className="fill-amber-800 text-[11px] font-black"
        >
          {solution.bLabel}
        </text>
      )}

      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => {
          const inCol = showCols && c < a.num;
          const inRow = showRows && r < b.num;
          let fill = '#ffffff';
          if (inCol && inRow && showOverlap) fill = '#34d399';
          else if (inCol && inRow) fill = `url(#${stripePatternId})`;
          else if (inCol) fill = '#c7d2fe';
          else if (inRow) fill = '#fde68a';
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
            stroke="#1e293b"
            strokeWidth="2.2"
          />
        ))
      )}

      <text x={svgW / 2} y={padT + totalH + 18} textAnchor="middle" className="fill-emerald-900 text-[11px] font-extrabold">
        {showOverlap
          ? overlapCaption
          : `${squaresPerWhole} parts per 1×1 whole`}
      </text>
    </svg>
  );
}
