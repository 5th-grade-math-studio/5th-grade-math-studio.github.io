interface OffsetRulerSvgProps {
  unit: 'in' | 'cm';
  maxUnits: number;
  startTick: number;
  lengthUnits: number;
  objectLabel: string;
  hideMeasurement?: boolean;
}

export function OffsetRulerSvg({
  unit,
  maxUnits,
  startTick,
  lengthUnits,
  objectLabel,
  hideMeasurement = false,
}: OffsetRulerSvgProps) {
  const safeMax = Math.max(4, Math.min(25, Math.round(maxUnits)));
  const safeStart = Math.max(0, Math.min(safeMax - 1, Math.round(startTick)));
  const safeLen = Math.max(1, Math.min(safeMax - safeStart, Math.round(lengthUnits)));
  const endTick = safeStart + safeLen;

  const leftPad = 24;
  const rightPad = 24;
  const rulerW = 460;
  const stepW = rulerW / safeMax;
  const vbW = leftPad + rulerW + rightPad;
  const vbH = 128;

  const objX = leftPad + safeStart * stepW;
  const objW = safeLen * stepW;

  return (
    <div
      className="flex w-full max-w-[580px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role="img"
      aria-label={`${unit} ruler starting at ${safeStart} and ending at ${endTick} measuring ${objectLabel}${
        hideMeasurement ? '' : `, length ${safeLen} ${unit}`
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Ruler ({unit}) · Starts at {safeStart}
        </span>
        {hideMeasurement ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
            Length: ? {unit}
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            {objectLabel}: {safeLen} {unit}
          </span>
        )}
      </div>

      <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
        <svg viewBox={`0 0 ${vbW} ${vbH}`} className="h-auto w-full min-w-[410px] max-w-[508px] shrink-0 select-none" aria-hidden="true">
          {/* Guide lines from start and end */}
          <line
            x1={objX}
            y1="44"
            x2={objX}
            y2="60"
            stroke="#047857"
            strokeWidth="1.6"
            strokeDasharray="3 2"
          />
          <line
            x1={objX + objW}
            y1="44"
            x2={objX + objW}
            y2="60"
            stroke="#047857"
            strokeWidth="1.6"
            strokeDasharray="3 2"
          />

          {/* Object bar */}
          <rect
            x={objX}
            y="18"
            width={objW}
            height="26"
            rx="6"
            fill="#d1fae5"
            stroke="#047857"
            strokeWidth="2.2"
          />
          <text
            x={objX + objW / 2}
            y="35"
            textAnchor="middle"
            fontSize="12.5"
            fontWeight="800"
            fill="#065f46"
          >
            {hideMeasurement ? `${objectLabel}: ?` : `${objectLabel} (${safeLen} ${unit})`}
          </text>

          {/* Ruler body */}
          <rect
            x={leftPad - 8}
            y="58"
            width={rulerW + 16}
            height="50"
            rx="6"
            fill="#fef3c7"
            stroke="#92400e"
            strokeWidth="2.2"
          />

          {Array.from({ length: safeMax + 1 }, (_, i) => {
            const x = leftPad + i * stepW;
            const showLabel = safeMax <= 15 || i % 2 === 0 || i === safeStart || i === endTick;
            return (
              <g key={i}>
                <line x1={x} y1="58" x2={x} y2="78" stroke="#78350f" strokeWidth="2" />
                {showLabel && (
                  <text x={x} y="97" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#78350f">
                    {i}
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
