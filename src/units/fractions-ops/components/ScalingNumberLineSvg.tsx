import type { KeyboardEvent } from 'react';
import type { ScalingSolution } from '../../../math/fractionsOps.ts';

export type ScalingSvgPart = 'compare' | 'result';

interface ScalingNumberLineSvgProps {
  solution: ScalingSolution;
  showComparison?: boolean;
  revealResult?: boolean;
  spotlightPart?: ScalingSvgPart | null;
  onTogglePart?: (part: ScalingSvgPart) => void;
}

function handleSvgKey(e: KeyboardEvent<SVGGElement>, fn?: () => void) {
  if (!fn) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fn();
  }
}

export function ScalingNumberLineSvg({
  solution,
  showComparison = false,
  revealResult = true,
  spotlightPart = null,
  onTogglePart,
}: ScalingNumberLineSvgProps) {
  const { startValue, factor, factorLabel, relation } = solution;
  const originX = 36;
  const maxX = 378;
  const ratio = factor.num / factor.den;
  const isRescaled = ratio > 2;
  const baseStartX = 185;
  const unitSpan = isRescaled ? (maxX - originX) / ratio : baseStartX - originX;
  const startX = Math.round((isRescaled ? originX + unitSpan : baseStartX) * 10) / 10;
  const rawEndX = originX + ratio * unitSpan;
  const endX = Math.max(52, Math.min(maxX, Math.round(rawEndX * 10) / 10));
  const color = relation === 'less' ? '#e11d48' : relation === 'greater' ? '#059669' : '#4f46e5';
  const compareSym = relation === 'less' ? '<' : relation === 'greater' ? '>' : '=';
  const labelX = Math.max(76, Math.min(344, endX));
  const startBoxX = Math.max(40, startX - 38);
  const interactive = Boolean(onTogglePart);

  return (
    <svg
      viewBox="0 0 420 124"
      className="mx-auto w-full max-w-[480px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
      role="img"
      aria-label={`Scaling ${startValue} by ${factorLabel}`}
    >
      <line x1="36" y1="68" x2="384" y2="68" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
      <text x="36" y="90" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">0</text>
      <circle cx="36" cy="68" r="4" fill="#1e293b" />

      {/* Starting value N */}
      <circle cx={startX} cy="68" r="8" fill="#334155" stroke="#ffffff" strokeWidth="2.5" />
      <rect x={startBoxX} y="80" width="76" height="22" rx="8" fill="#eef2f6" stroke="#cbd5e1" strokeWidth="1.5" />
      <text x={startBoxX + 38} y="95" textAnchor="middle" className="fill-slate-900 text-[11px] font-black">
        Start: {startValue}
      </text>

      {/* Interactive Explore dashed comparison toggle when hidden */}
      {interactive && !showComparison && (
        <g
          role="button"
          tabIndex={0}
          aria-label={`Reveal factor comparison for ${factorLabel}`}
          onClick={() => onTogglePart?.('compare')}
          onKeyDown={(e) => handleSvgKey(e, () => onTogglePart?.('compare'))}
          className="cursor-pointer focus:outline-none"
        >
          <rect
            x="22"
            y="8"
            width="176"
            height="24"
            rx="12"
            fill="#f8fafc"
            stroke={spotlightPart === 'compare' ? '#b45309' : '#94a3b8'}
            strokeWidth={spotlightPart === 'compare' ? 2 : 1.4}
            strokeDasharray="4 3"
          />
          <text x="110" y="24" textAnchor="middle" className="fill-slate-700 text-[10px] font-extrabold">
            Compare {factorLabel} to 1: ?
          </text>
        </g>
      )}

      {/* Comparison pill (shown in Demo step 1, Guided step 1, or Explore when revealed) */}
      {showComparison && (!revealResult || interactive) && (
        <g
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? `Hide factor comparison ${factorLabel}` : undefined}
          onClick={interactive ? () => onTogglePart?.('compare') : undefined}
          onKeyDown={interactive ? (e) => handleSvgKey(e, () => onTogglePart?.('compare')) : undefined}
          className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
        >
          <rect
            x={interactive ? '18' : '95'}
            y="8"
            width={interactive ? '186' : '230'}
            height="26"
            rx="13"
            fill="#f8fafc"
            stroke={spotlightPart === 'compare' ? '#b45309' : color}
            strokeWidth={spotlightPart === 'compare' ? 2.6 : 2}
          />
          <text
            x={interactive ? '111' : '210'}
            y="25"
            textAnchor="middle"
            fill={color}
            className="text-[11px] font-black"
          >
            {factor.num} {compareSym} {factor.den}, so {factorLabel} {compareSym} 1
          </text>
          {!revealResult && (
            <line
              x1={startX}
              y1="36"
              x2={startX}
              y2="58"
              stroke={color}
              strokeWidth="2"
              strokeDasharray="3 2"
            />
          )}
        </g>
      )}

      {/* Interactive Explore dashed result toggle when hidden */}
      {interactive && !revealResult && (
        <g
          role="button"
          tabIndex={0}
          aria-label="Reveal scaled product direction"
          onClick={() => onTogglePart?.('result')}
          onKeyDown={(e) => handleSvgKey(e, () => onTogglePart?.('result'))}
          className="cursor-pointer focus:outline-none"
        >
          <rect
            x="226"
            y="8"
            width="172"
            height="24"
            rx="12"
            fill="#ecfdf5"
            stroke={spotlightPart === 'result' ? '#047857' : '#10b981'}
            strokeWidth={spotlightPart === 'result' ? 2.2 : 1.4}
            strokeDasharray="4 3"
          />
          <text x="312" y="24" textAnchor="middle" className="fill-emerald-900 text-[10px] font-extrabold">
            Result vs {startValue}: ?
          </text>
        </g>
      )}

      {revealResult && (
        <g
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? 'Hide scaled product direction' : undefined}
          onClick={interactive ? () => onTogglePart?.('result') : undefined}
          onKeyDown={interactive ? (e) => handleSvgKey(e, () => onTogglePart?.('result')) : undefined}
          className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
        >
          {relation !== 'equal' && (
            <path
              d={`M ${startX} 56 Q ${(startX + endX) / 2} 22 ${endX} 56`}
              fill="none"
              stroke={color}
              strokeWidth={spotlightPart === 'result' ? '3.5' : '2.8'}
              strokeDasharray="5 4"
            />
          )}
          <circle
            cx={endX}
            cy="68"
            r={spotlightPart === 'result' ? 10 : 8}
            fill={color}
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <text
            x={interactive && showComparison ? Math.min(344, Math.max(296, labelX)) : labelX}
            y={interactive ? 24 : relation === 'equal' ? 28 : 22}
            textAnchor="middle"
            fill={color}
            className="text-[11px] font-black"
          >
            {relation === 'less' ? '← Shrinks (< Start)' : relation === 'greater' ? 'Grows (> Start) →' : 'Stays Same (= Start)'}
          </text>
          <text x={(startX + endX) / 2} y="49" textAnchor="middle" fill={color} className="text-[10px] font-extrabold">
            × {factorLabel}
          </text>
        </g>
      )}
    </svg>
  );
}
