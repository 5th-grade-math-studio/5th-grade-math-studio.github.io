import { type AngleSumUnknown } from '../../../math/g4AnglesShapes.ts';

interface AngleSumSvgProps {
  partA: number;
  partB: number;
  total: number;
  unknown?: AngleSumUnknown | 'none';
  highlightPartA?: boolean;
  highlightPartB?: boolean;
  highlightTotal?: boolean;
}

export function AngleSumSvg({
  partA,
  partB,
  total,
  unknown = 'none',
  highlightPartA = true,
  highlightPartB = true,
  highlightTotal = true,
}: AngleSumSvgProps) {
  const cx = 175;
  const cy = 160;
  const rayLen = 114;

  const radA = (partA * Math.PI) / 180;
  const radTot = (total * Math.PI) / 180;

  const secAR = 52;
  const secBR = 58;
  const outerR = 92;

  const midA = ((partA / 2) * Math.PI) / 180;
  const midB = (((partA + total) / 2) * Math.PI) / 180;

  const labelAR = partA < 28 ? 76 : 64;
  const labelBR = partB < 28 ? 82 : 68;

  const labelA = unknown === 'partA' ? '?°' : `${partA}°`;
  const labelB = unknown === 'partB' ? '?°' : `${partB}°`;
  const labelTotal = unknown === 'total' ? '?°' : `${total}°`;

  const ax = cx + secAR * Math.cos(radA);
  const ay = cy - secAR * Math.sin(radA);

  const bxStart = cx + secBR * Math.cos(radA);
  const byStart = cy - secBR * Math.sin(radA);
  const bxEnd = cx + secBR * Math.cos(radTot);
  const byEnd = cy - secBR * Math.sin(radTot);

  const oxEnd = cx + outerR * Math.cos(radTot);
  const oyEnd = cy - outerR * Math.sin(radTot);

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/50 p-2 sm:p-3">
      <svg
        viewBox="0 0 350 198"
        className="h-auto w-full max-w-[440px]"
        role="img"
        aria-label={`Adjacent angles ${labelA} and ${labelB} combining to ${labelTotal}`}
      >
        {/* Total outer emerald arc */}
        {highlightTotal && total > 0 && (
          <path
            d={
              total === 180
                ? `M ${cx + outerR} ${cy} A ${outerR} ${outerR} 0 0 0 ${cx - outerR} ${cy}`
                : `M ${cx + outerR} ${cy} A ${outerR} ${outerR} 0 0 0 ${oxEnd} ${oyEnd}`
            }
            fill="none"
            stroke="#059669"
            strokeWidth="2.4"
            strokeDasharray="6 4"
          />
        )}

        {/* Part A sector (amber) */}
        <path
          d={`M ${cx} ${cy} L ${cx + secAR} ${cy} A ${secAR} ${secAR} 0 0 0 ${ax} ${ay} Z`}
          fill={highlightPartA ? '#fef3c7' : '#f1f5f9'}
          stroke={highlightPartA ? '#d97706' : '#94a3b8'}
          strokeWidth="1.6"
        />

        {/* Part B sector (indigo) */}
        <path
          d={`M ${cx} ${cy} L ${bxStart} ${byStart} A ${secBR} ${secBR} 0 0 0 ${bxEnd} ${byEnd} Z`}
          fill={highlightPartB ? '#e0e7ff' : '#f1f5f9'}
          stroke={highlightPartB ? '#4f46e5' : '#94a3b8'}
          strokeWidth="1.6"
        />

        {/* Right-angle square marker when total is 90 and not hidden */}
        {total === 90 && unknown !== 'total' && (
          <polyline
            points={`${cx},${cy - 18} ${cx + 18},${cy - 18} ${cx + 18},${cy}`}
            fill="none"
            stroke="#059669"
            strokeWidth="2"
          />
        )}

        {/* Base ray (0 deg) */}
        <line x1={cx} y1={cy} x2={cx + rayLen} y2={cy} stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
        <polygon
          points={`${cx + rayLen + 5},${cy} ${cx + rayLen - 3},${cy - 3.5} ${cx + rayLen - 3},${cy + 3.5}`}
          fill="#0f172a"
        />

        {/* Middle dividing ray */}
        <line
          x1={cx}
          y1={cy}
          x2={cx + rayLen * Math.cos(radA)}
          y2={cy - rayLen * Math.sin(radA)}
          stroke="#475569"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <circle cx={cx + rayLen * Math.cos(radA)} cy={cy - rayLen * Math.sin(radA)} r="3.2" fill="#475569" />

        {/* Outer total ray */}
        <line
          x1={cx}
          y1={cy}
          x2={cx + rayLen * Math.cos(radTot)}
          y2={cy - rayLen * Math.sin(radTot)}
          stroke="#0f172a"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx={cx + rayLen * Math.cos(radTot)} cy={cy - rayLen * Math.sin(radTot)} r="3.2" fill="#0f172a" />

        {/* Vertex */}
        <circle cx={cx} cy={cy} r="4.2" fill="#0f172a" stroke="#ffffff" strokeWidth="1.5" />

        {/* Part A label pill */}
        <g>
          <rect
            x={cx + labelAR * Math.cos(midA) - 21}
            y={cy - labelAR * Math.sin(midA) - 11}
            width="42"
            height="20"
            rx="10"
            fill="#fef3c7"
            stroke="#f59e0b"
            strokeWidth="1.2"
          />
          <text
            x={cx + labelAR * Math.cos(midA)}
            y={cy - labelAR * Math.sin(midA) + 3}
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            fill="#92400e"
          >
            {labelA}
          </text>
        </g>

        {/* Part B label pill */}
        <g>
          <rect
            x={cx + labelBR * Math.cos(midB) - 21}
            y={cy - labelBR * Math.sin(midB) - 11}
            width="42"
            height="20"
            rx="10"
            fill="#e0e7ff"
            stroke="#6366f1"
            strokeWidth="1.2"
          />
          <text
            x={cx + labelBR * Math.cos(midB)}
            y={cy - labelBR * Math.sin(midB) + 3}
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            fill="#3730a3"
          >
            {labelB}
          </text>
        </g>

        {/* Total badge at top */}
        {highlightTotal && (
          <g>
            <rect
              x={116}
              y={8}
              width="118"
              height="22"
              rx="11"
              fill="#d1fae5"
              stroke="#10b981"
              strokeWidth="1.3"
            />
            <text x={175} y={23} textAnchor="middle" fontSize="11" fontWeight="900" fill="#065f46">
              Total = {labelTotal}
            </text>
          </g>
        )}

        {/* Bottom benchmark caption */}
        <text x={175} y={187} textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
          {total === 90 && unknown !== 'total'
            ? 'Right Angle Whole (90°)'
            : total === 180 && unknown !== 'total'
              ? 'Straight Line Whole (180°)'
              : 'Combined Adjacent Angles'}
        </text>
      </svg>
    </div>
  );
}
