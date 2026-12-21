import type { ScalingSolution } from '../../../math/fractionsOps.ts';

interface ScalingNumberLineSvgProps {
  solution: ScalingSolution;
  revealResult?: boolean;
}

export function ScalingNumberLineSvg({ solution, revealResult = true }: ScalingNumberLineSvgProps) {
  const { startValue, factorLabel, relation } = solution;
  const startX = 240;
  const endX = relation === 'less' ? 145 : relation === 'greater' ? 335 : 240;
  const color = relation === 'less' ? '#e11d48' : relation === 'greater' ? '#059669' : '#4f46e5';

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
      <rect x={startX - 38} y="74" width="76" height="22" rx="8" fill="#eef2f6" stroke="#cbd5e1" strokeWidth="1.5" />
      <text x={startX} y="89" textAnchor="middle" className="fill-slate-900 text-[11px] font-black">
        Start: {startValue}
      </text>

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
            x={endX}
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
