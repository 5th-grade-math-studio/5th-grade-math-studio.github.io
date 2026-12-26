import { formatWholeComma, type WholeRoundingResult } from '../../../math/g4PlaceValueDecimals.ts';

interface WholeRoundingLineProps {
  result: WholeRoundingResult;
  revealBounds?: boolean;
  revealMidpoint?: boolean;
  revealMarker?: boolean;
  revealRounded?: boolean;
  revealDecider?: boolean;
}

export function WholeRoundingLine({
  result,
  revealBounds = true,
  revealMidpoint = true,
  revealMarker = true,
  revealRounded = true,
  revealDecider = true,
}: WholeRoundingLineProps) {
  const width = 640;
  const startX = 68;
  const endX = 572;
  const span = endX - startX;
  const lineY = 90;
  const midX = startX + span * 0.5;
  const markerX = startX + span * result.positionRatio;
  const isUp = result.direction === 'up';

  const pillW = 96;
  const markerPillW = 84;
  const markerPillX = Math.min(Math.max(markerX - markerPillW / 2, 8), width - markerPillW - 8);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold sm:text-sm">
        <span className="role-slate tabular-nums rounded-xl border px-3 py-1">
          Number: <strong>{result.formatted}</strong>
        </span>
        <span className="role-amber tabular-nums rounded-xl border px-3 py-1">
          Nearest: <strong>{formatWholeComma(result.roundTo)}</strong> ({result.roundToLabel})
        </span>
        <span className="role-indigo tabular-nums rounded-xl border px-3 py-1">
          Decider ({result.deciderPlaceLabel}): <strong>{revealDecider ? result.deciderDigit : '?'}</strong>
        </span>
      </div>

      <div className="flex justify-start overflow-x-auto px-1 pb-1 sm:justify-center">
        <svg
          viewBox={`0 0 ${width} 184`}
          className="h-auto w-full min-w-[490px] max-w-[660px] shrink-0 select-none"
          role="img"
          aria-label={`Rounding number line from ${result.lowerFormatted} to ${result.upperFormatted} with midpoint ${result.midFormatted}`}
        >
          {revealRounded && (
            <>
              <rect
                x={startX}
                y={lineY - 12}
                width={span / 2}
                height="24"
                rx="8"
                fill={!isUp ? '#d1fae5' : '#f1f5f9'}
                opacity="0.9"
              />
              <rect
                x={midX}
                y={lineY - 12}
                width={span / 2}
                height="24"
                rx="8"
                fill={isUp ? '#d1fae5' : '#f1f5f9'}
                opacity="0.9"
              />
              <text
                x={startX + span * 0.25}
                y={lineY + 78}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={!isUp ? '#065f46' : '#64748b'}
              >
                {!isUp ? '✓ Round Down Zone' : 'Round Down'}
              </text>
              <text
                x={startX + span * 0.75}
                y={lineY + 78}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={isUp ? '#065f46' : '#64748b'}
              >
                {isUp ? '✓ Round Up Zone' : 'Round Up'}
              </text>
            </>
          )}

          <line
            x1={startX - 10}
            y1={lineY}
            x2={endX + 10}
            y2={lineY}
            stroke="#1e293b"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {Array.from({ length: 11 }).map((_, i) => {
            const x = startX + (span * i) / 10;
            const isEnd = i === 0 || i === 10;
            const isMid = i === 5;
            const tickH = isEnd ? 18 : isMid ? 15 : 9;
            const stroke = isMid && revealMidpoint ? '#4f46e5' : isEnd ? '#0f172a' : '#64748b';
            return (
              <line
                key={i}
                x1={x}
                y1={lineY - tickH}
                x2={x}
                y2={lineY + tickH}
                stroke={stroke}
                strokeWidth={isEnd || isMid ? 3 : 1.7}
                strokeLinecap="round"
              />
            );
          })}

          {/* Lower Benchmark */}
          <g>
            <rect
              x={startX - pillW / 2}
              y={lineY + 26}
              width={pillW}
              height="30"
              rx="10"
              fill={revealRounded && !isUp ? '#10b981' : '#ffffff'}
              stroke={revealRounded && !isUp ? '#047857' : '#cbd5e1'}
              strokeWidth="2"
            />
            <text
              x={startX}
              y={lineY + 46}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill={revealRounded && !isUp ? '#ffffff' : '#1e293b'}
            >
              {revealBounds ? result.lowerFormatted : '?'}
            </text>
          </g>

          {/* Midpoint Benchmark */}
          <g>
            <rect
              x={midX - pillW / 2}
              y={lineY + 26}
              width={pillW}
              height="28"
              rx="10"
              fill={revealMidpoint ? '#e0e7ff' : '#f8fafc'}
              stroke={revealMidpoint ? '#6366f1' : '#cbd5e1'}
              strokeWidth="2"
            />
            <text
              x={midX}
              y={lineY + 45}
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="800"
              fill="#312e81"
            >
              {revealMidpoint ? result.midFormatted : '?'}
            </text>
            <text x={midX} y={lineY + 69} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#4338ca">
              Midpoint
            </text>
          </g>

          {/* Upper Benchmark */}
          <g>
            <rect
              x={endX - pillW / 2}
              y={lineY + 26}
              width={pillW}
              height="30"
              rx="10"
              fill={revealRounded && isUp ? '#10b981' : '#ffffff'}
              stroke={revealRounded && isUp ? '#047857' : '#cbd5e1'}
              strokeWidth="2"
            />
            <text
              x={endX}
              y={lineY + 46}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill={revealRounded && isUp ? '#ffffff' : '#1e293b'}
            >
              {revealBounds ? result.upperFormatted : '?'}
            </text>
          </g>

          {/* Marker Pin */}
          {revealMarker && (
            <g>
              {revealRounded && (
                <path
                  d={`M ${markerX} ${lineY - 26} Q ${(markerX + (isUp ? endX : startX)) / 2} ${lineY - 64} ${
                    isUp ? endX : startX
                  } ${lineY - 22}`}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
              )}
              <circle cx={markerX} cy={lineY} r="9" fill="#4338ca" stroke="#ffffff" strokeWidth="3" />
              <rect x={markerPillX} y={10} width={markerPillW} height="26" rx="13" fill="#4338ca" />
              <text
                x={markerPillX + markerPillW / 2}
                y={27}
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="800"
                fill="#ffffff"
              >
                {result.formatted}
              </text>
              <line
                x1={markerX}
                y1={36}
                x2={markerX}
                y2={lineY - 9}
                stroke="#4338ca"
                strokeWidth="2"
                strokeDasharray="3 3"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
