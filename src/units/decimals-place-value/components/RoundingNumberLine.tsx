import type { RoundingResult } from '../../../math/decimalsPlaceValue.ts';

interface RoundingNumberLineProps {
  result: RoundingResult;
  revealBounds?: boolean;
  revealMidpoint?: boolean;
  revealMarker?: boolean;
  revealAnswer?: boolean;
  revealDecider?: boolean;
}

export function RoundingNumberLine({
  result,
  revealBounds = true,
  revealMidpoint = true,
  revealMarker = true,
  revealAnswer = true,
  revealDecider = true,
}: RoundingNumberLineProps) {
  const width = 620;
  const startX = 56;
  const endX = 564;
  const span = endX - startX;
  const lineY = 88;
  const midX = startX + span * 0.5;
  const markerX = startX + span * result.positionRatio;

  const isUp = result.direction === 'up';

  return (
    <div className="space-y-3">
      {/* Digit spotlight badge */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold sm:text-sm">
        <span className="role-slate tabular-nums rounded-xl border px-3 py-1">
          Number: <strong>{result.input}</strong>
        </span>
        <span className="role-amber rounded-xl border px-3 py-1">
          Target: <strong>{result.targetLabel}</strong>
        </span>
        <span className="role-indigo tabular-nums rounded-xl border px-3 py-1">
          Decider ({result.deciderLabel}): <strong>{revealDecider ? result.deciderDigit : '?'}</strong>
        </span>
      </div>

      {/* Responsive SVG Number Line */}
      <div className="w-full pb-1">
        <svg
          viewBox={`0 0 ${width} 172`}
          className="mx-auto w-full max-w-[660px] select-none"
          role="img"
          aria-label={`Rounding number line from ${result.lowerBound} to ${result.upperBound} with midpoint ${result.midpoint}`}
        >
          {/* Shaded round-down & round-up zones */}
          {revealAnswer && (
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
                y={lineY + 72}
                textAnchor="middle"
                className={`text-[11px] font-bold ${!isUp ? 'fill-emerald-800' : 'fill-slate-500'}`}
              >
                {!isUp ? '✓ Round Down Zone' : 'Round Down'}
              </text>
              <text
                x={startX + span * 0.75}
                y={lineY + 72}
                textAnchor="middle"
                className={`text-[11px] font-bold ${isUp ? 'fill-emerald-800' : 'fill-slate-500'}`}
              >
                {isUp ? '✓ Round Up Zone' : 'Round Up'}
              </text>
            </>
          )}

          {/* Main axis */}
          <line x1={startX - 10} y1={lineY} x2={endX + 10} y2={lineY} stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />

          {/* 11 tick marks */}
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

          {/* Lower Benchmark Label */}
          <g>
            <rect
              x={startX - 38}
              y={lineY + 26}
              width="76"
              height="30"
              rx="10"
              fill={revealAnswer && !isUp ? '#10b981' : '#ffffff'}
              stroke={revealAnswer && !isUp ? '#047857' : '#cbd5e1'}
              strokeWidth="2"
            />
            <text
              x={startX}
              y={lineY + 46}
              textAnchor="middle"
              className={`tabular-nums text-[14px] font-black ${
                revealAnswer && !isUp ? 'fill-white' : 'fill-slate-800'
              }`}
            >
              {revealBounds ? result.lowerBound : '?'}
            </text>
          </g>

          {/* Midpoint Label */}
          <g>
            <rect
              x={midX - 42}
              y={lineY + 26}
              width="84"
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
              className="tabular-nums fill-indigo-900 text-[13px] font-extrabold"
            >
              {revealMidpoint ? result.midpoint : '?'}
            </text>
            <text x={midX} y={lineY + 67} textAnchor="middle" className="fill-indigo-700 text-[10px] font-bold">
              Midpoint
            </text>
          </g>

          {/* Upper Benchmark Label */}
          <g>
            <rect
              x={endX - 38}
              y={lineY + 26}
              width="76"
              height="30"
              rx="10"
              fill={revealAnswer && isUp ? '#10b981' : '#ffffff'}
              stroke={revealAnswer && isUp ? '#047857' : '#cbd5e1'}
              strokeWidth="2"
            />
            <text
              x={endX}
              y={lineY + 46}
              textAnchor="middle"
              className={`tabular-nums text-[14px] font-black ${
                revealAnswer && isUp ? 'fill-white' : 'fill-slate-800'
              }`}
            >
              {revealBounds ? result.upperBound : '?'}
            </text>
          </g>

          {/* Exact Position Marker Pin */}
          {revealMarker && (
            <g className="transition-all duration-300">
              {/* Curved arc to rounded benchmark when revealed */}
              {revealAnswer && (
                <path
                  d={`M ${markerX} ${lineY - 26} Q ${(markerX + (isUp ? endX : startX)) / 2} ${lineY - 62} ${
                    isUp ? endX : startX
                  } ${lineY - 22}`}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
              )}
              <circle cx={markerX} cy={lineY} r="9" fill="#0f766e" stroke="#ffffff" strokeWidth="3" />
              <rect
                x={Math.min(Math.max(markerX - 34, 6), width - 74)}
                y={12}
                width="68"
                height="26"
                rx="13"
                fill="#0f766e"
              />
              <text
                x={Math.min(Math.max(markerX, 40), width - 40)}
                y={29}
                textAnchor="middle"
                className="tabular-nums fill-white text-[13px] font-black"
              >
                {result.input}
              </text>
              <line
                x1={markerX}
                y1={38}
                x2={markerX}
                y2={lineY - 9}
                stroke="#0f766e"
                strokeWidth="2"
                strokeDasharray="3 3"
              />
            </g>
          )}
        </svg>
      </div>

      {revealAnswer && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 px-4 py-2.5 text-center text-xs font-bold text-emerald-950 sm:text-sm">
          {result.explanation}
        </div>
      )}
    </div>
  );
}
