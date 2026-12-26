import type { GkMeasureComparePreset } from '../../../math/gkSolidShapesMeasure.ts';

interface GkCompareVisualSvgProps {
  preset: GkMeasureComparePreset;
  aligned?: boolean;
  hideValues?: boolean;
  className?: string;
}

export function GkCompareVisualSvg({
  preset,
  aligned = true,
  hideValues = false,
  className = '',
}: GkCompareVisualSvgProps) {
  if (preset.measureKind === 'length') {
    const maxUnits = 10;
    const leftPad = 94;
    const barW = 260;
    const stepW = barW / maxUnits;
    const offsetB = aligned ? 0 : 2.5 * stepW;

    return (
      <div
        className={`w-full max-w-[520px] rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
        role="img"
        aria-label={`Length comparison between ${preset.labelA} and ${preset.labelB}${
          aligned ? ', aligned at 0' : ', not aligned at 0'
        }`}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
            Compare Length ({aligned ? 'Lined up at 0' : 'Not lined up!'})
          </span>
          {hideValues ? (
            <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
              Units: ?
            </span>
          ) : (
            <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
              {preset.labelA}: {preset.valA} · {preset.labelB}: {preset.valB}
            </span>
          )}
        </div>

        <svg viewBox="0 0 420 128" className="h-auto w-full select-none" aria-hidden="true">
          {/* Baseline */}
          <line
            x1={leftPad}
            y1="14"
            x2={leftPad}
            y2="98"
            stroke={aligned ? '#0f766e' : '#e11d48'}
            strokeWidth="2.5"
            strokeDasharray={aligned ? undefined : '4 3'}
          />
          <text x={leftPad} y="114" textAnchor="middle" fontSize="11" fontWeight="800" fill="#475569">
            0
          </text>

          {/* Grid ticks */}
          {Array.from({ length: maxUnits + 1 }, (_, i) => {
            const x = leftPad + i * stepW;
            return (
              <g key={i}>
                <line x1={x} y1="18" x2={x} y2="94" stroke="#e2e8f0" strokeWidth="1" />
                {i > 0 && (
                  <text x={x} y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748b">
                    {i}
                  </text>
                )}
              </g>
            );
          })}

          {/* Bar A */}
          <text x={leftPad - 8} y="42" textAnchor="end" fontSize="12" fontWeight="800" fill="#92400e">
            {preset.labelA}
          </text>
          <rect
            x={leftPad}
            y="24"
            width={preset.valA * stepW}
            height="24"
            rx="6"
            fill="#fef3c7"
            stroke="#d97706"
            strokeWidth="2.2"
          />

          {/* Bar B */}
          <text x={leftPad - 8} y="78" textAnchor="end" fontSize="12" fontWeight="800" fill="#3730a3">
            {preset.labelB}
          </text>
          <rect
            x={leftPad + offsetB}
            y="60"
            width={preset.valB * stepW}
            height="24"
            rx="6"
            fill="#e0e7ff"
            stroke="#4f46e5"
            strokeWidth="2.2"
          />
        </svg>
      </div>
    );
  }

  if (preset.measureKind === 'weight') {
    const diff = preset.valA - preset.valB;
    const tiltDeg = diff === 0 ? 0 : diff > 0 ? -10 : 10;
    const leftY = diff === 0 ? 84 : diff > 0 ? 100 : 68;
    const rightY = diff === 0 ? 84 : diff > 0 ? 68 : 100;

    return (
      <div
        className={`w-full max-w-[520px] rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
        role="img"
        aria-label={`Balance scale comparing weight of ${preset.labelA} and ${preset.labelB}`}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
            Balance Scale (Heavier Side Goes Down)
          </span>
          {!hideValues && (
            <span className="inline-flex min-h-[28px] items-center rounded-lg border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-950">
              {preset.valA > preset.valB
                ? `${preset.labelA} is heavier`
                : preset.valB > preset.valA
                  ? `${preset.labelB} is heavier`
                  : 'Same weight'}
            </span>
          )}
        </div>

        <svg viewBox="0 0 360 160" className="h-auto w-full select-none" aria-hidden="true">
          {/* Base & pillar */}
          <rect x="130" y="138" width="100" height="12" rx="6" fill="#334155" />
          <rect x="174" y="64" width="12" height="76" fill="#475569" />
          <polygon points="180,52 168,68 192,68" fill="#0f766e" />

          {/* Tilting beam */}
          <g transform={`rotate(${tiltDeg} 180 56)`}>
            <line x1="76" y1="56" x2="284" y2="56" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
            <circle cx="180" cy="56" r="6" fill="#0f766e" />
          </g>

          {/* Left pan */}
          <rect x="34" y={leftY} width="84" height="14" rx="7" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
          {Array.from({ length: Math.max(0, Math.min(10, Math.round(preset.valA))) }, (_, idx) => {
            const col = idx % 5;
            const row = Math.floor(idx / 5);
            return (
              <rect
                key={`la-${idx}`}
                x={42 + col * 14}
                y={leftY - 12 - row * 12}
                width="10"
                height="10"
                rx="2"
                fill="#f59e0b"
                stroke="#92400e"
                strokeWidth="1.2"
              />
            );
          })}
          <text
            x="76"
            y={leftY - (preset.valA > 5 ? 30 : 18)}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="800"
            fill="#78350f"
          >
            {preset.labelA}
          </text>

          {/* Right pan */}
          <rect x="242" y={rightY} width="84" height="14" rx="7" fill="#e0e7ff" stroke="#4338ca" strokeWidth="2" />
          {Array.from({ length: Math.max(0, Math.min(10, Math.round(preset.valB))) }, (_, idx) => {
            const col = idx % 5;
            const row = Math.floor(idx / 5);
            return (
              <rect
                key={`rb-${idx}`}
                x={250 + col * 14}
                y={rightY - 12 - row * 12}
                width="10"
                height="10"
                rx="2"
                fill="#6366f1"
                stroke="#3730a3"
                strokeWidth="1.2"
              />
            );
          })}
          <text
            x="284"
            y={rightY - (preset.valB > 5 ? 30 : 18)}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="800"
            fill="#312e81"
          >
            {preset.labelB}
          </text>
        </svg>
      </div>
    );
  }

  // capacity
  const safeValA = Math.max(0, Math.min(10, Math.round(preset.valA)));
  const safeValB = Math.max(0, Math.min(10, Math.round(preset.valB)));
  const fillH_A = Math.max(8, safeValA * 7.5);
  const fillH_B = Math.max(8, safeValB * 7.5);

  return (
    <div
      className={`w-full max-w-[520px] rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role="img"
      aria-label={`Capacity comparison between ${preset.labelA} and ${preset.labelB}`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Compare Capacity (Holds More / Less)
        </span>
        {hideValues ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-950">
            Scoops: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-indigo-400 bg-indigo-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-indigo-950">
            {preset.labelA}: {preset.valA} · {preset.labelB}: {preset.valB} {preset.unitLabel}
          </span>
        )}
      </div>

      <svg viewBox="0 0 360 132" className="h-auto w-full select-none" aria-hidden="true">
        {/* Container A */}
        <rect x="64" y="20" width="76" height="84" rx="10" fill="#f8fafc" stroke="#334155" strokeWidth="2.5" />
        <rect
          x="67"
          y={101 - fillH_A}
          width="70"
          height={fillH_A}
          rx="6"
          fill="#fef3c7"
          stroke="#d97706"
          strokeWidth="1.5"
        />
        {Array.from({ length: safeValA }, (_, idx) => (
          <line
            key={`sa-${idx}`}
            x1="70"
            y1={101 - (idx + 1) * 7.5}
            x2="134"
            y2={101 - (idx + 1) * 7.5}
            stroke="#b45309"
            strokeWidth="1.2"
          />
        ))}
        <text x="102" y="122" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#1e293b">
          {preset.labelA} ({hideValues ? '?' : preset.valA})
        </text>

        {/* Container B */}
        <rect x="220" y="20" width="76" height="84" rx="10" fill="#f8fafc" stroke="#334155" strokeWidth="2.5" />
        <rect
          x="223"
          y={101 - fillH_B}
          width="70"
          height={fillH_B}
          rx="6"
          fill="#e0e7ff"
          stroke="#4f46e5"
          strokeWidth="1.5"
        />
        {Array.from({ length: safeValB }, (_, idx) => (
          <line
            key={`sb-${idx}`}
            x1="226"
            y1={101 - (idx + 1) * 7.5}
            x2="290"
            y2={101 - (idx + 1) * 7.5}
            stroke="#4338ca"
            strokeWidth="1.2"
          />
        ))}
        <text x="258" y="122" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#1e293b">
          {preset.labelB} ({hideValues ? '?' : preset.valB})
        </text>
      </svg>
    </div>
  );
}
