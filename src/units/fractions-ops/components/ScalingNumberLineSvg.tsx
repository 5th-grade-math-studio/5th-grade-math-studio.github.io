import type { ScalingSolution } from '../../../math/fractionsOps.ts';

interface ScalingNumberLineSvgProps {
  solution: ScalingSolution;
  showComparison?: boolean;
  revealResult?: boolean;
}

export function ScalingNumberLineSvg({
  solution,
  showComparison = false,
  revealResult = true,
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

  return (
    <svg
      viewBox="0 0 420 116"
      className="mx-auto w-full max-w-[480px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
      role="img"
      aria-label={`Scaling ${startValue} by ${factorLabel}`}
    >
      <line x1="36" y1="62" x2="384" y2="62" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
      <text x="36" y="84" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">0</text>
      <circle cx="36" cy="62" r="4" fill="#1e293b" />

      {/* Starting value N */}
      <circle cx={startX} cy="62" r="8" fill="#334155" stroke="#ffffff" strokeWidth="2.5" />
      <rect x={startBoxX} y="74" width="76" height="22" rx="8" fill="#eef2f6" stroke="#cbd5e1" strokeWidth="1.5" />
      <text x={startBoxX + 38} y="89" textAnchor="middle" className="fill-slate-900 text-[11px] font-black">
        Start: {startValue}
      </text>

      {showComparison && !revealResult && (
        <g>
          <rect
            x="95"
            y="10"
            width="230"
            height="28"
            rx="14"
            fill="#f8fafc"
            stroke={color}
            strokeWidth="2"
          />
          <text
            x="210"
            y="28"
            textAnchor="middle"
            fill={color}
            className="text-[11px] font-black"
          >
            {factor.num} {compareSym} {factor.den}, so {factorLabel} {compareSym} 1
          </text>
          <line
            x1={startX}
            y1="38"
            x2={startX}
            y2="52"
            stroke={color}
            strokeWidth="2"
            strokeDasharray="3 2"
          />
        </g>
      )}

      {revealResult && (
        <g>
          {relation !== 'equal' && (
            <path
              d={`M ${startX} 50 Q ${(startX + endX) / 2} 14 ${endX} 50`}
              fill="none"
              stroke={color}
              strokeWidth="2.8"
              strokeDasharray="5 4"
            />
          )}
          <circle cx={endX} cy="62" r="8" fill={color} stroke="#ffffff" strokeWidth="2.5" />
          <text
            x={labelX}
            y={relation === 'equal' ? 24 : 20}
            textAnchor="middle"
            fill={color}
            className="text-[11px] font-black"
          >
            {relation === 'less' ? '← Shrinks (< Start)' : relation === 'greater' ? 'Grows (> Start) →' : 'Stays Same (= Start)'}
          </text>
          <text x={(startX + endX) / 2} y="44" textAnchor="middle" fill={color} className="text-[10px] font-extrabold">
            × {factorLabel}
          </text>
        </g>
      )}
    </svg>
  );
}
