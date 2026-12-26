import { MEASURE_SCALES, type MeasureUnit } from '../../../math/g3MeasurementTime.ts';

interface GraduatedBeakerSvgProps {
  unit: 'mL' | 'L';
  valueA: number;
  valueB?: number;
  labelA?: string;
  labelB?: string;
  hideValueLabel?: boolean;
}

export function GraduatedBeakerSvg({
  unit,
  valueA,
  valueB,
  labelA,
  labelB = 'Beaker B',
  hideValueLabel = false,
}: GraduatedBeakerSvgProps) {
  const cfg = MEASURE_SCALES[unit];
  const maxVal = cfg.max;
  const minorSteps = Math.round(maxVal / cfg.minorStep);

  const renderSingleBeaker = (val: number, ox: number, tag?: string) => {
    const clamped = Math.max(0, Math.min(maxVal, val));
    const bodyX = ox + 50;
    const bodyY = 26;
    const bodyW = 94;
    const bodyH = 148;
    const fillH = (clamped / maxVal) * bodyH;

    return (
      <g key={ox}>
        {tag && (
          <text
            x={bodyX + bodyW / 2}
            y={15}
            textAnchor="middle"
            fontSize="12"
            fontWeight="800"
            fill="#1e293b"
          >
            {tag}
          </text>
        )}

        {/* Glass background */}
        <rect
          x={bodyX}
          y={bodyY}
          width={bodyW}
          height={bodyH}
          rx="8"
          fill="#f8fafc"
          stroke="#334155"
          strokeWidth="2.5"
        />

        {/* Liquid fill */}
        {fillH > 0 && (
          <g>
            <rect
              x={bodyX + 2}
              y={bodyY + bodyH - fillH}
              width={bodyW - 4}
              height={Math.max(0, fillH - 2)}
              rx="4"
              fill="#e0e7ff"
              stroke="#4f46e5"
              strokeWidth="1.5"
            />
            <line
              x1={bodyX + 3}
              y1={bodyY + bodyH - fillH}
              x2={bodyX + bodyW - 3}
              y2={bodyY + bodyH - fillH}
              stroke="#4338ca"
              strokeWidth="2.5"
            />
          </g>
        )}

        {/* Graduated ticks */}
        {Array.from({ length: minorSteps + 1 }, (_, i) => {
          const tickVal = i * cfg.minorStep;
          const y = bodyY + bodyH - (tickVal / maxVal) * bodyH;
          const isMajor = tickVal % cfg.majorStep === 0;
          const isMedium = !isMajor && tickVal % (cfg.minorStep * 2) === 0;
          const tickLen = isMajor ? 20 : isMedium ? 13 : 8;

          return (
            <g key={i}>
              <line
                x1={bodyX}
                y1={y}
                x2={bodyX + tickLen}
                y2={y}
                stroke={isMajor ? '#0f172a' : '#475569'}
                strokeWidth={isMajor ? '2' : '1.1'}
              />
              {isMajor && (
                <text
                  x={bodyX - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10.5"
                  fontWeight="800"
                  fill="#0f172a"
                >
                  {tickVal}
                </text>
              )}
            </g>
          );
        })}

        {/* Unit label */}
        <text
          x={bodyX + bodyW - 10}
          y={bodyY + 18}
          textAnchor="end"
          fontSize="11"
          fontWeight="900"
          fill="#4338ca"
        >
          {unit}
        </text>

        {/* Bottom value pill */}
        <rect
          x={bodyX + 8}
          y={bodyY + bodyH + 10}
          width={bodyW - 16}
          height="24"
          rx="7"
          fill={hideValueLabel ? '#f1f5f9' : '#e0e7ff'}
          stroke={hideValueLabel ? '#94a3b8' : '#6366f1'}
          strokeWidth="1.5"
        />
        <text
          x={bodyX + bodyW / 2}
          y={bodyY + bodyH + 26}
          textAnchor="middle"
          fontSize="12"
          fontWeight="900"
          fill={hideValueLabel ? '#475569' : '#312e81'}
        >
          {hideValueLabel ? `? ${unit}` : `${clamped} ${unit}`}
        </text>
      </g>
    );
  };

  const hasTwo = valueB !== undefined;
  const svgW = hasTwo ? 360 : 196;

  return (
    <div className="flex w-full justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        viewBox={`0 0 ${svgW} 214`}
        className="h-52 w-auto max-w-full shrink-0"
        role="img"
        aria-label={
          hideValueLabel
            ? `Graduated beaker in ${unit}`
            : `Graduated beaker showing ${valueA} ${unit}${hasTwo ? ` and ${valueB} ${unit}` : ''}`
        }
      >
        {hasTwo ? (
          <>
            {renderSingleBeaker(valueA, 6, labelA ?? 'Beaker A')}
            {renderSingleBeaker(valueB, 184, labelB)}
          </>
        ) : (
          renderSingleBeaker(valueA, 14, labelA)
        )}
      </svg>
    </div>
  );
}

interface DialScaleSvgProps {
  unit: 'g' | 'kg';
  valueA: number;
  valueB?: number;
  labelA?: string;
  labelB?: string;
  hideValueLabel?: boolean;
}

export function DialScaleSvg({
  unit,
  valueA,
  valueB,
  labelA,
  labelB = 'Scale B',
  hideValueLabel = false,
}: DialScaleSvgProps) {
  const cfg = MEASURE_SCALES[unit];
  const maxVal = cfg.max;
  const minorSteps = Math.round(maxVal / cfg.minorStep);

  const renderDial = (val: number, cx: number, tag?: string) => {
    const clamped = Math.max(0, Math.min(maxVal, val));
    const ratio = clamped / maxVal;
    const deg = -225 + ratio * 270;
    const rad = (deg * Math.PI) / 180;
    const cy = 114;
    const r = 68;

    return (
      <g key={cx}>
        {tag && (
          <text x={cx} y={15} textAnchor="middle" fontSize="12" fontWeight="800" fill="#1e293b">
            {tag}
          </text>
        )}

        {/* Weighing pan & stem */}
        <rect x={cx - 42} y={24} width="84" height="8" rx="4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.8" />
        <rect x={cx - 7} y={32} width="14" height="14" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />

        {/* Dial housing */}
        <circle cx={cx} cy={cy} r={r + 8} fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" />
        <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#334155" strokeWidth="2" />

        {/* Ticks */}
        {Array.from({ length: minorSteps + 1 }, (_, i) => {
          const tickVal = i * cfg.minorStep;
          const tDeg = -225 + (tickVal / maxVal) * 270;
          const tRad = (tDeg * Math.PI) / 180;
          const isMajor = tickVal % cfg.majorStep === 0;
          const rIn = isMajor ? r - 12 : r - 6;

          return (
            <g key={i}>
              <line
                x1={cx + rIn * Math.cos(tRad)}
                y1={cy + rIn * Math.sin(tRad)}
                x2={cx + (r - 1) * Math.cos(tRad)}
                y2={cy + (r - 1) * Math.sin(tRad)}
                stroke={isMajor ? '#0f172a' : '#64748b'}
                strokeWidth={isMajor ? '2.2' : '1.1'}
              />
              {isMajor && (
                <text
                  x={cx + (r - 22) * Math.cos(tRad)}
                  y={cy + (r - 22) * Math.sin(tRad) + 3.5}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="800"
                  fill="#0f172a"
                >
                  {tickVal}
                </text>
              )}
            </g>
          );
        })}

        {/* Pointer needle (stops inside number ring with outer tick marker dot) */}
        <line
          x1={cx}
          y1={cy}
          x2={cx + (r - 36) * Math.cos(rad)}
          y2={cy + (r - 36) * Math.sin(rad)}
          stroke="#b45309"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle
          cx={cx + (r - 7) * Math.cos(rad)}
          cy={cy + (r - 7) * Math.sin(rad)}
          r="3.2"
          fill="#b45309"
        />
        <circle cx={cx} cy={cy} r="5.5" fill="#1e293b" stroke="#ffffff" strokeWidth="1.5" />

        <text x={cx} y={cy + 36} textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#475569">
          {unit}
        </text>

        {/* Bottom value pill */}
        <rect
          x={cx - 42}
          y={cy + r + 14}
          width="84"
          height="24"
          rx="7"
          fill={hideValueLabel ? '#f1f5f9' : '#fef3c7'}
          stroke={hideValueLabel ? '#94a3b8' : '#b45309'}
          strokeWidth="1.5"
        />
        <text
          x={cx}
          y={cy + r + 30}
          textAnchor="middle"
          fontSize="12"
          fontWeight="900"
          fill={hideValueLabel ? '#475569' : '#78350f'}
        >
          {hideValueLabel ? `? ${unit}` : `${clamped} ${unit}`}
        </text>
      </g>
    );
  };

  const hasTwo = valueB !== undefined;
  const svgW = hasTwo ? 360 : 196;

  return (
    <div className="flex w-full justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        viewBox={`0 0 ${svgW} 224`}
        className="h-52 w-auto max-w-full shrink-0"
        role="img"
        aria-label={
          hideValueLabel
            ? `Dial scale in ${unit}`
            : `Dial scale showing ${valueA} ${unit}${hasTwo ? ` and ${valueB} ${unit}` : ''}`
        }
      >
        {hasTwo ? (
          <>
            {renderDial(valueA, 92, labelA ?? 'Scale A')}
            {renderDial(valueB, 268, labelB)}
          </>
        ) : (
          renderDial(valueA, 98, labelA)
        )}
      </svg>
    </div>
  );
}

interface VolumeOrMassStageProps {
  unit: MeasureUnit;
  valueA: number;
  valueB?: number;
  labelA?: string;
  hideValueLabel?: boolean;
}

export function VolumeOrMassStage({
  unit,
  valueA,
  valueB,
  labelA,
  hideValueLabel = false,
}: VolumeOrMassStageProps) {
  if (unit === 'mL' || unit === 'L') {
    return (
      <GraduatedBeakerSvg
        unit={unit}
        valueA={valueA}
        valueB={valueB}
        labelA={labelA}
        hideValueLabel={hideValueLabel}
      />
    );
  }
  return (
    <DialScaleSvg
      unit={unit}
      valueA={valueA}
      valueB={valueB}
      labelA={labelA}
      hideValueLabel={hideValueLabel}
    />
  );
}
