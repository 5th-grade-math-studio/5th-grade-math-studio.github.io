import { getPowerOfTenInfo, type MetricConversionPreset } from '../../../math/powersOfTen.ts';

export type MetricLadderPart = 'factor' | 'result';

interface MetricLadderSvgProps {
  preset: MetricConversionPreset;
  revealFactor?: boolean;
  revealResult?: boolean;
  onTogglePart?: (part: MetricLadderPart) => void;
  spotlightUnit?: string | null;
  spotlightPart?: MetricLadderPart | null;
}

const STEPS: Record<MetricConversionPreset['family'], string[]> = {
  length: ['km', 'm', 'cm', 'mm'],
  mass: ['kg', 'g'],
  capacity: ['L', 'mL'],
};

export function MetricLadderSvg({
  preset,
  revealFactor = true,
  revealResult = true,
  onTogglePart,
  spotlightUnit = null,
  spotlightPart = null,
}: MetricLadderSvgProps) {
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
  const interactive = Boolean(onTogglePart);
  const midX = fromIdx >= 0 && toIdx >= 0 ? (startX + fromIdx * spacing + startX + toIdx * spacing) / 2 : 190;

  return (
    <div className="space-y-3">
      <svg
        viewBox="0 0 380 116"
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

        {/* Jump arc + clickable factor */}
        {fromIdx >= 0 && toIdx >= 0 && (
          <g
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? `Toggle conversion factor: ${revealFactor ? 'revealed' : 'hidden'}` : undefined}
            onClick={interactive ? () => onTogglePart?.('factor') : undefined}
            onKeyDown={
              interactive
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onTogglePart?.('factor');
                    }
                  }
                : undefined
            }
            className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
          >
            <path
              d={`M ${startX + fromIdx * spacing} ${boxY - 2} Q ${midX} 6 ${startX + toIdx * spacing} ${boxY - 4}`}
              fill="none"
              stroke={arcColor}
              strokeWidth={spotlightPart === 'factor' ? '3.8' : '2.8'}
              strokeDasharray="5 4"
              markerEnd={`url(#${arrowId})`}
            />
            <rect
              x={midX - 30}
              y={3}
              width="60"
              height="20"
              rx="10"
              fill={revealFactor ? (isMul ? '#fef3c7' : '#e0e7ff') : '#f8fafc'}
              stroke={spotlightPart === 'factor' ? '#0f766e' : revealFactor ? arcColor : '#94a3b8'}
              strokeWidth={spotlightPart === 'factor' ? '2.2' : '1.4'}
              strokeDasharray={revealFactor ? undefined : '4 3'}
            />
            <text
              x={midX}
              y={17}
              textAnchor="middle"
              fill={isMul ? '#92400e' : '#3730a3'}
              className="tabular-nums text-[11px] font-black"
            >
              {revealFactor ? (isMul ? `× ${powerSym}` : `÷ ${powerSym}`) : '?'}
            </text>
          </g>
        )}

        {units.map((u, i) => {
          const x = startX + i * spacing;
          const isFrom = i === fromIdx;
          const isTo = i === toIdx;
          const isSpotlit = spotlightUnit === u;
          return (
            <g key={u}>
              <rect
                x={x - 28}
                y={boxY}
                width="56"
                height="36"
                rx="12"
                fill={isSpotlit ? '#fef08a' : isFrom ? '#fef3c7' : isTo ? '#d1fae5' : '#f1f5f9'}
                stroke={isSpotlit ? '#0f766e' : isFrom ? '#f59e0b' : isTo ? '#10b981' : '#cbd5e1'}
                strokeWidth={isSpotlit ? '3' : '2'}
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

        <g
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? `Toggle conversion result: ${revealResult ? 'revealed' : 'hidden'}` : undefined}
          onClick={interactive ? () => onTogglePart?.('result') : undefined}
          onKeyDown={
            interactive
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onTogglePart?.('result');
                  }
                }
              : undefined
          }
          className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
        >
          <rect
            x="60"
            y="89"
            width="260"
            height="22"
            rx="10"
            fill={revealResult ? '#ecfdf5' : '#f8fafc'}
            stroke={spotlightPart === 'result' ? '#0f766e' : revealResult ? '#34d399' : '#10b981'}
            strokeWidth={spotlightPart === 'result' ? '2.2' : '1.4'}
            strokeDasharray={revealResult ? undefined : '4 3'}
          />
          <text x="190" y="104" textAnchor="middle" className="tabular-nums fill-slate-800 text-[11px] font-extrabold">
            {preset.value} {preset.fromUnit} = {revealResult ? `${preset.result} ${preset.toUnit}` : `? ${preset.toUnit}`}
          </text>
        </g>
      </svg>

      {interactive && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onTogglePart?.('factor')}
            aria-pressed={revealFactor}
            className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
              revealFactor
                ? 'border-amber-300 bg-amber-50 text-amber-950'
                : 'border-dashed border-amber-400 bg-white text-amber-900'
            }`}
          >
            {revealFactor ? `Factor: ${isMul ? '×' : '÷'} ${powerSym}` : 'Tap to Reveal Factor (?)'}
          </button>
          <button
            type="button"
            onClick={() => onTogglePart?.('result')}
            aria-pressed={revealResult}
            className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
              revealResult
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-900'
            }`}
          >
            {revealResult ? `Result: ${preset.result} ${preset.toUnit}` : 'Tap to Reveal Answer (?)'}
          </button>
        </div>
      )}

      {revealResult && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-center text-xs font-bold text-teal-950 sm:text-sm">
          {preset.explanation}
        </div>
      )}
    </div>
  );
}
