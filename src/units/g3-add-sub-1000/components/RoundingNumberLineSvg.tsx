import type { RoundingResult } from '../../../math/g3AddSub1000.ts';

interface RoundingNumberLineSvgProps {
  result: RoundingResult;
  revealBounds?: boolean;
  revealMidpoint?: boolean;
  revealMarker?: boolean;
  revealDecider?: boolean;
  revealRounded?: boolean;
}

export function RoundingNumberLineSvg({
  result,
  revealBounds = true,
  revealMidpoint = true,
  revealMarker = true,
  revealDecider = true,
  revealRounded = true,
}: RoundingNumberLineSvgProps) {
  const width = 640;
  const startX = 68;
  const endX = 572;
  const span = endX - startX;
  const lineY = 94;
  const midX = startX + span * 0.5;
  const markerX = startX + span * result.positionRatio;
  const isUp = result.direction === 'up';

  const pillW = 88;
  const markerPillW = 74;
  const markerPillX = Math.min(Math.max(markerX - markerPillW / 2, 10), width - markerPillW - 10);

  const digits = String(result.value).padStart(3, ' ').split('');
  const targetIndex = result.nearest === 100 ? 0 : 1;
  const deciderIndex = result.nearest === 100 ? 1 : 2;
  const placeHeaders = ['H', 'T', 'O'];

  return (
    <div className="min-w-0 space-y-3">
      {/* Top summary badges & decider digit spotlight */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold sm:text-sm">
        <span className="role-slate tabular-nums rounded-xl border px-3 py-1">
          Number: <strong>{result.value}</strong>
        </span>
        <span className="role-amber tabular-nums rounded-xl border px-3 py-1">
          Nearest: <strong>{result.nearest}</strong> ({result.nearestLabel})
        </span>
        <span className="role-indigo tabular-nums rounded-xl border px-3 py-1">
          Decider ({result.deciderPlaceLabel}): <strong>{revealDecider ? result.deciderDigit : '?'}</strong>
        </span>
      </div>

      {/* Digit role spotlight strip */}
      <div className="flex items-center justify-center gap-1.5">
        {digits.map((ch, idx) => {
          const isTarget = idx === targetIndex;
          const isDecider = idx === deciderIndex;
          const isBlank = ch === ' ';
          const boxCls = isBlank
            ? 'border-slate-200 bg-slate-50/50 text-slate-300'
            : isTarget
              ? 'border-amber-500 bg-amber-100 text-amber-950'
              : isDecider && revealDecider
                ? 'border-indigo-500 bg-indigo-100 text-indigo-950 ring-2 ring-indigo-300'
                : 'border-slate-300 bg-white text-slate-800';
          return (
            <div key={placeHeaders[idx]} className="flex flex-col items-center gap-0.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                {placeHeaders[idx]}
              </span>
              <div
                className={`tabular-nums flex h-10 w-10 items-center justify-center rounded-xl border-2 text-lg font-black ${boxCls}`}
              >
                {isBlank ? '·' : ch}
              </div>
              <span className="text-[9px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                {isTarget ? 'Target' : isDecider && revealDecider ? 'Decider' : ''}
              </span>
            </div>
          );
        })}
      </div>

      {/* 10-tick SVG number line */}
      <div className="flex justify-start overflow-x-auto px-1 pb-1 sm:justify-center">
        <svg
          viewBox={`0 0 ${width} 196`}
          className="h-auto w-full min-w-[490px] max-w-[660px] shrink-0 select-none"
          role="img"
          aria-label={`Rounding number line from ${result.lower} to ${result.upper} with midpoint ${result.midpoint}`}
        >
          {revealRounded && (
            <>
              <rect
                x={startX}
                y={lineY - 13}
                width={span / 2}
                height="26"
                rx="8"
                fill={!isUp ? '#d1fae5' : '#f1f5f9'}
                opacity="0.9"
              />
              <rect
                x={midX}
                y={lineY - 13}
                width={span / 2}
                height="26"
                rx="8"
                fill={isUp ? '#d1fae5' : '#f1f5f9'}
                opacity="0.9"
              />
              <text
                x={startX + span * 0.25}
                y={lineY + 86}
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill={!isUp ? '#065f46' : '#64748b'}
              >
                {!isUp ? '✓ Round Down Zone' : 'Round Down'}
              </text>
              <text
                x={startX + span * 0.75}
                y={lineY + 86}
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill={isUp ? '#065f46' : '#64748b'}
              >
                {isUp ? '✓ Round Up Zone' : 'Round Up'}
              </text>
            </>
          )}

          {/* Main horizontal line */}
          <line
            x1={startX - 10}
            y1={lineY}
            x2={endX + 10}
            y2={lineY}
            stroke="#1e293b"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* 11 ticks (10 intervals) */}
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
              fontSize="13.5"
              fontWeight="800"
              fill={revealRounded && !isUp ? '#ffffff' : '#1e293b'}
            >
              {revealBounds ? result.lower.toLocaleString('en-US') : '?'}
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
              fontSize="13"
              fontWeight="800"
              fill="#312e81"
            >
              {revealMidpoint ? result.midpoint.toLocaleString('en-US') : '?'}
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
              fontSize="13.5"
              fontWeight="800"
              fill={revealRounded && isUp ? '#ffffff' : '#1e293b'}
            >
              {revealBounds ? result.upper.toLocaleString('en-US') : '?'}
            </text>
          </g>

          {/* Marker Pin + Jump Arc */}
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
              <circle cx={markerX} cy={lineY} r="9" fill="#b45309" stroke="#ffffff" strokeWidth="3" />
              <rect x={markerPillX} y={10} width={markerPillW} height="28" rx="14" fill="#b45309" />
              <text
                x={markerPillX + markerPillW / 2}
                y={29}
                textAnchor="middle"
                fontSize="13.5"
                fontWeight="800"
                fill="#ffffff"
              >
                {result.value}
              </text>
              <line
                x1={markerX}
                y1={38}
                x2={markerX}
                y2={lineY - 9}
                stroke="#b45309"
                strokeWidth="2.2"
                strokeDasharray="3 3"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
