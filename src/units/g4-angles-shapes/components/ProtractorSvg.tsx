import { clampDegree } from '../../../math/g4AnglesShapes.ts';

interface ProtractorSvgProps {
  deg: number;
  hideAngleBadge?: boolean;
  showCircleTurn?: boolean;
  highlightZeroRay?: boolean;
}

export function ProtractorSvg({
  deg,
  hideAngleBadge = false,
  showCircleTurn = false,
  highlightZeroRay = false,
}: ProtractorSvgProps) {
  const safeDeg = clampDegree(deg, 0, 180);
  const rad = (safeDeg * Math.PI) / 180;
  const cx = 184;
  const cy = 176;
  const r = 122;
  const rayLen = r + 14;
  const tx = cx + rayLen * Math.cos(rad);
  const ty = cy - rayLen * Math.sin(rad);
  const outerLabelR = r + 19;
  const innerLabelR = r - 24;

  const arcR = 44;
  const ax = cx + arcR * Math.cos(rad);
  const ay = cy - arcR * Math.sin(rad);

  const ticks = Array.from({ length: 37 }, (_, i) => i * 5); // 0..180 every 5 deg
  const majorLabels = Array.from({ length: 19 }, (_, i) => i * 10); // 0..180 every 10 deg

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/50 p-2 sm:p-3">
      <svg
        viewBox="0 0 368 220"
        className="h-auto w-full max-w-[500px]"
        role="img"
        aria-label={
          hideAngleBadge
            ? 'Protractor showing an angle to measure'
            : `Protractor measuring ${safeDeg} degrees`
        }
      >
        {/* Translucent protractor semicircle body */}
        <path
          d={`M ${cx - r - 8} ${cy} A ${r + 8} ${r + 8} 0 0 1 ${cx + r + 8} ${cy} L ${cx + r + 8} ${cy + 18} L ${cx - r - 8} ${cy + 18} Z`}
          fill="#ffffff"
          fillOpacity="0.94"
          stroke="#94a3b8"
          strokeWidth="1.5"
        />
        <path
          d={`M ${cx - 56} ${cy} A 56 56 0 0 1 ${cx + 56} ${cy} Z`}
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="1"
        />

        {/* Tick marks every 5 degrees */}
        {ticks.map((tickDeg) => {
          const tRad = (tickDeg * Math.PI) / 180;
          const isThirty = tickDeg % 30 === 0;
          const isTen = tickDeg % 10 === 0;
          const innerR = isThirty ? r - 14 : isTen ? r - 10 : r - 6;
          return (
            <line
              key={tickDeg}
              x1={cx + innerR * Math.cos(tRad)}
              y1={cy - innerR * Math.sin(tRad)}
              x2={cx + (r + 6) * Math.cos(tRad)}
              y2={cy - (r + 6) * Math.sin(tRad)}
              stroke={isThirty ? '#334155' : isTen ? '#475569' : '#94a3b8'}
              strokeWidth={isThirty ? '1.3' : isTen ? '1' : '0.7'}
            />
          );
        })}

        {/* Shaded sector arc (explicitly guard 0 deg and 180 deg) */}
        {safeDeg > 0 && safeDeg < 180 && (
          <path
            d={`M ${cx} ${cy} L ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${ax} ${ay} Z`}
            fill="#e0e7ff"
            fillOpacity="0.85"
            stroke="#4f46e5"
            strokeWidth="1.5"
          />
        )}
        {safeDeg === 180 && (
          <path
            d={`M ${cx - arcR} ${cy} A ${arcR} ${arcR} 0 0 1 ${cx + arcR} ${cy} Z`}
            fill="#e0e7ff"
            fillOpacity="0.85"
            stroke="#4f46e5"
            strokeWidth="1.5"
          />
        )}

        {/* Right-angle square marker at 90 deg */}
        {safeDeg === 90 && (
          <polyline
            points={`${cx},${cy - 18} ${cx + 18},${cy - 18} ${cx + 18},${cy}`}
            fill="none"
            stroke="#059669"
            strokeWidth="2"
          />
        )}

        {/* Base ray (0 degrees pointing right) */}
        <line
          x1={cx}
          y1={cy}
          x2={cx + rayLen}
          y2={cy}
          stroke={highlightZeroRay ? '#d97706' : '#0f172a'}
          strokeWidth={highlightZeroRay ? '3.2' : '2.6'}
          strokeLinecap="round"
        />
        <polygon
          points={`${cx + rayLen + 5},${cy} ${cx + rayLen - 3},${cy - 3.5} ${cx + rayLen - 3},${cy + 3.5}`}
          fill={highlightZeroRay ? '#d97706' : '#0f172a'}
        />

        {/* Target ray */}
        <line
          x1={cx}
          y1={cy}
          x2={tx}
          y2={ty}
          stroke="#4f46e5"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx={tx} cy={ty} r="3.5" fill="#4f46e5" />

        {/* Center vertex dot */}
        <circle cx={cx} cy={cy} r="4.2" fill="#0f172a" stroke="#ffffff" strokeWidth="1.5" />

        {/* Degree label backing halos drawn AFTER rays so rays never slice through numerals */}
        {majorLabels.map((innerDeg) => {
          const tRad = (innerDeg * Math.PI) / 180;
          return (
            <g key={`halo-${innerDeg}`}>
              <circle
                cx={cx + outerLabelR * Math.cos(tRad)}
                cy={cy - outerLabelR * Math.sin(tRad)}
                r="8.5"
                fill="#ffffff"
                fillOpacity="0.94"
              />
              <circle
                cx={cx + innerLabelR * Math.cos(tRad)}
                cy={cy - innerLabelR * Math.sin(tRad)}
                r="8.5"
                fill="#ffffff"
                fillOpacity="0.94"
              />
            </g>
          );
        })}

        {/* Outer scale (0..180 left-to-right) & Inner scale (180..0 left-to-right, so 0 is on the right ray) */}
        {majorLabels.map((innerDeg) => {
          const tRad = (innerDeg * Math.PI) / 180;
          const outerDeg = 180 - innerDeg;
          const isHighlight = !hideAngleBadge && innerDeg === safeDeg;
          return (
            <g key={innerDeg}>
              {/* Outer scale */}
              <text
                x={cx + outerLabelR * Math.cos(tRad)}
                y={cy - outerLabelR * Math.sin(tRad) + 3.2}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="#475569"
              >
                {outerDeg}
              </text>
              {/* Inner scale (matches right-pointing 0 deg base ray) */}
              <text
                x={cx + innerLabelR * Math.cos(tRad)}
                y={cy - innerLabelR * Math.sin(tRad) + 3.2}
                textAnchor="middle"
                fontSize={isHighlight ? '10.5' : '9.5'}
                fontWeight={isHighlight ? '900' : '800'}
                fill={isHighlight ? '#3730a3' : '#1e293b'}
              >
                {innerDeg}
              </text>
            </g>
          );
        })}

        {/* Scale Legend Labels near base */}
        <text x={cx + r - 22} y={cy + 13} textAnchor="middle" fontSize="9" fontWeight="800" fill="#4f46e5">
          0° Inner
        </text>
        <text x={cx - r + 22} y={cy + 13} textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">
          0° Outer
        </text>

        {/* Optional angle pill inside SVG */}
        {!hideAngleBadge && (
          <g>
            <rect
              x={cx - 34}
              y={cy + 20}
              width="68"
              height="20"
              rx="10"
              fill="#e0e7ff"
              stroke="#6366f1"
              strokeWidth="1.2"
            />
            <text
              x={cx}
              y={cy + 33.5}
              textAnchor="middle"
              fontSize="11"
              fontWeight="900"
              fill="#312e81"
            >
              {safeDeg}°
            </text>
          </g>
        )}

        {showCircleTurn && !hideAngleBadge && (
          <text
            x={cx}
            y={14}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="800"
            fill="#065f46"
          >
            {safeDeg}° of 360° circle
          </text>
        )}
      </svg>
    </div>
  );
}
