import type { MultiplicativeUnknown } from '../../../math/g4ComparisonMeasurement.ts';

interface TapeDiagramSvgProps {
  base: number;
  times: number;
  unknown?: MultiplicativeUnknown;
  revealed?: boolean;
  showGroups?: boolean;
  showAdditiveGhost?: boolean;
  showTotal?: boolean;
  unitLabel?: string;
}

export function TapeDiagramSvg({
  base,
  times,
  unknown = 'total',
  revealed = true,
  showGroups = true,
  showAdditiveGhost = false,
  showTotal = true,
  unitLabel,
}: TapeDiagramSvgProps) {
  const safeBase = Math.max(1, base);
  const safeTimes = Math.max(2, Math.min(12, times));
  const total = safeBase * safeTimes;

  const startX = 96;
  const maxTrackW = 432;
  const segW = Math.max(28, Math.floor(maxTrackW / safeTimes));
  const fullW = segW * safeTimes;
  const barH = 30;

  const baseLabel = unknown === 'base' && !revealed ? '?' : String(safeBase);
  const timesLabel = unknown === 'times' && !revealed ? '?×' : `${safeTimes}×`;
  const totalText =
    unknown === 'total' && !revealed
      ? '?'
      : !showTotal
        ? '?'
        : unitLabel
          ? `${total} ${unitLabel}`
          : String(total);

  // Additive ghost bar widths (proportional to base and times, with readable minimum)
  const ghostBaseW = segW;
  const rawAddW = Math.round((segW * safeTimes) / safeBase);
  const maxAllowedAddW = Math.max(24, fullW - ghostBaseW - 8);
  const ghostAddW = Math.max(24, Math.min(maxAllowedAddW, rawAddW));
  const additiveTotal = safeBase + safeTimes;

  const svgH = showAdditiveGhost ? 156 : 106;
  const isSolvedTone = revealed && showTotal;
  const groupFill = isSolvedTone ? '#d1fae5' : '#e0e7ff';
  const groupStroke = isSolvedTone ? '#059669' : '#4f46e5';
  const groupInk = isSolvedTone ? '#065f46' : '#312e81';

  return (
    <div className="min-w-0 overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3">
      <div className="flex justify-start sm:justify-center px-1">
        <svg
          width={640}
          height={svgH}
          viewBox={`0 0 640 ${svgH}`}
          role="img"
          aria-label={`Tape diagram comparing base ${baseLabel} with ${timesLabel} groups`}
          className="h-auto w-full max-w-[640px] shrink-0"
        >
          {/* Row 1: Base (1x) */}
          <text x="86" y="34" textAnchor="end" fontSize="13" fontWeight="800" fill="#334155">
            Base (1×)
          </text>
          <rect
            x={startX}
            y="14"
            width={segW}
            height={barH}
            rx="6"
            fill="#eef2f6"
            stroke="#475569"
            strokeWidth="1.75"
          />
          <text
            x={startX + segW / 2}
            y="34"
            textAnchor="middle"
            fontSize="14"
            fontWeight="900"
            fill="#0f172a"
          >
            {baseLabel}
          </text>
          {unitLabel && (
            <text
              x={startX + segW + 10}
              y="34"
              textAnchor="start"
              fontSize="12"
              fontWeight="700"
              fill="#475569"
            >
              {unitLabel}
            </text>
          )}

          {/* Row 2: Multiplicative comparison (times x base) */}
          <text x="86" y="79" textAnchor="end" fontSize="13" fontWeight="800" fill={groupInk}>
            Compare ({timesLabel})
          </text>

          {!showGroups ? (
            <rect
              x={startX}
              y="59"
              width={fullW}
              height={barH}
              rx="6"
              fill="#ffffff"
              stroke="#94a3b8"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
          ) : unknown === 'times' && !revealed ? (
            <g>
              <rect
                x={startX}
                y="59"
                width={fullW}
                height={barH}
                rx="6"
                fill="#e0e7ff"
                stroke="#4f46e5"
                strokeWidth="1.75"
                strokeDasharray="6 4"
              />
              <rect
                x={startX}
                y="59"
                width={segW}
                height={barH}
                rx="6"
                fill="#c7d2fe"
                stroke="#4338ca"
                strokeWidth="1.75"
              />
              <text
                x={startX + segW / 2}
                y="79"
                textAnchor="middle"
                fontSize="13"
                fontWeight="900"
                fill="#312e81"
              >
                {safeBase}
              </text>
              <text
                x={startX + segW + (fullW - segW) / 2}
                y="79"
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill="#3730a3"
              >
                ? equal groups of {safeBase}
              </text>
            </g>
          ) : (
            <g>
              {Array.from({ length: safeTimes }, (_, idx) => {
                const x = startX + idx * segW;
                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y="59"
                      width={segW}
                      height={barH}
                      rx={idx === 0 || idx === safeTimes - 1 ? 4 : 0}
                      fill={groupFill}
                      stroke={groupStroke}
                      strokeWidth="1.6"
                      strokeDasharray={unknown === 'base' && !revealed ? '5 3' : undefined}
                    />
                    <text
                      x={x + segW / 2}
                      y="79"
                      textAnchor="middle"
                      fontSize={segW >= 36 ? '13' : '11'}
                      fontWeight="900"
                      fill={groupInk}
                    >
                      {baseLabel}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Total readout to right of Row 2 */}
          <rect
            x={startX + fullW + 10}
            y="59"
            width="86"
            height={barH}
            rx="8"
            fill={totalText === '?' ? '#fef3c7' : '#d1fae5'}
            stroke={totalText === '?' ? '#d97706' : '#059669'}
            strokeWidth="1.6"
            strokeDasharray={totalText === '?' ? '4 3' : undefined}
          />
          <text
            x={startX + fullW + 53}
            y="79"
            textAnchor="middle"
            fontSize="13"
            fontWeight="900"
            fill={totalText === '?' ? '#92400e' : '#065f46'}
          >
            {totalText === '?' ? 'Total: ?' : `= ${totalText}`}
          </text>

          {/* Row 3: Optional Ghost Additive Comparison Bar (a + k) */}
          {showAdditiveGhost && (
            <g>
              <text x="86" y="127" textAnchor="end" fontSize="12" fontWeight="800" fill="#9f1239">
                Trap ({safeBase} + {safeTimes})
              </text>
              <rect
                x={startX}
                y="108"
                width={ghostBaseW}
                height="26"
                rx="4"
                fill="#fff1f2"
                stroke="#fb7185"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x={startX + ghostBaseW / 2}
                y="125"
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill="#9f1239"
              >
                {safeBase}
              </text>
              <rect
                x={startX + ghostBaseW}
                y="108"
                width={ghostAddW}
                height="26"
                rx="4"
                fill="#ffe4e6"
                stroke="#e11d48"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x={startX + ghostBaseW + ghostAddW / 2}
                y="125"
                textAnchor="middle"
                fontSize="11"
                fontWeight="900"
                fill="#9f1239"
              >
                +{safeTimes}
              </text>
              <text
                x={startX + ghostBaseW + ghostAddW + 10}
                y="125"
                textAnchor="start"
                fontSize="12"
                fontWeight="800"
                fill="#9f1239"
              >
                = {additiveTotal} (Add, NOT {safeTimes}×!)
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
