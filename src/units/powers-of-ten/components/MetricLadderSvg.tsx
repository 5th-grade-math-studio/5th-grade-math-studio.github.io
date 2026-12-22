import { getPowerOfTenInfo, type MetricConversionPreset } from '../../../math/powersOfTen.ts';

interface MetricLadderSvgProps {
  preset: MetricConversionPreset;
  revealFactor?: boolean;
  revealResult?: boolean;
}

const STEPS: Record<MetricConversionPreset['family'], string[]> = {
  length: ['km', 'm', 'cm', 'mm'],
  mass: ['kg', 'g'],
  capacity: ['L', 'mL'],
};

export function MetricLadderSvg({ preset, revealFactor = true, revealResult = true }: MetricLadderSvgProps) {
  const units = STEPS[preset.family];
  const fromIdx = units.indexOf(preset.fromUnit);
  const toIdx = units.indexOf(preset.toUnit);
  const spacing = units.length === 4 ? 88 : 180;
  const startX = units.length === 4 ? 54 : 110;
  const boxY = 46;
  const powerSym = getPowerOfTenInfo(preset.exponent).symbol;
  const isMul = preset.op === 'mul';
  const arrowId = isMul ? 'metric-arrow-mul' : 'metric-arrow-div';
  const arcColor = isMul ? '#d97706' : '#4f46e5';

  return (
    <div className="space-y-3">
      <svg
        viewBox="0 0 380 112"
        className="mx-auto w-full max-w-[460px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
        role="img"
        aria-label={`Metric conversion ladder from ${preset.fromUnit} to ${preset.toUnit}`}
      >
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1 L 8 5 L 0 9 z" fill={arcColor} />
          </marker>
        </defs>

        {/* Connecting line */}
        <line
          x1={startX}
          y1={boxY + 18}
          x2={startX + (units.length - 1) * spacing}
          y2={boxY + 18}
          stroke="#cbd5e1"
          strokeWidth="4"
        />

        {/* Jump arc */}
        {fromIdx >= 0 && toIdx >= 0 && (
          <g>
            <path
              d={`M ${startX + fromIdx * spacing} ${boxY - 2} Q ${(startX + fromIdx * spacing + startX + toIdx * spacing) / 2} 6 ${startX + toIdx * spacing} ${boxY - 4}`}
              fill="none"
              stroke={arcColor}
              strokeWidth="2.8"
              strokeDasharray="5 4"
              markerEnd={`url(#${arrowId})`}
            />
            <text
              x={(startX + fromIdx * spacing + startX + toIdx * spacing) / 2}
              y={18}
              textAnchor="middle"
              fill={isMul ? '#92400e' : '#3730a3'}
              className="text-[11px] font-black"
            >
              {revealFactor ? (isMul ? `× ${powerSym}` : `÷ ${powerSym}`) : '?'}
            </text>
          </g>
        )}

        {units.map((u, i) => {
          const x = startX + i * spacing;
          const isFrom = i === fromIdx;
          const isTo = i === toIdx;
          return (
            <g key={u}>
              <rect
                x={x - 28}
                y={boxY}
                width="56"
                height="36"
                rx="12"
                fill={isFrom ? '#fef3c7' : isTo ? '#d1fae5' : '#f1f5f9'}
                stroke={isFrom ? '#f59e0b' : isTo ? '#10b981' : '#cbd5e1'}
                strokeWidth="2"
              />
              <text
                x={x}
                y={boxY + 23}
                textAnchor="middle"
                className="fill-slate-900 text-[14px] font-black"
              >
                {u}
              </text>
            </g>
          );
        })}

        <text x="190" y="102" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">
          {preset.value} {preset.fromUnit} = {revealResult ? `${preset.result} ${preset.toUnit}` : `? ${preset.toUnit}`}
        </text>
      </svg>

      {revealResult && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-center text-xs font-bold text-teal-950 sm:text-sm">
          {preset.explanation}
        </div>
      )}
    </div>
  );
}
