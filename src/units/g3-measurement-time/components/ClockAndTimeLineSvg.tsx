import { formatTime, type ClockTime, type ElapsedJumpStep } from '../../../math/g3MeasurementTime.ts';

interface AnalogClockSvgProps {
  hour: number;
  minute: number;
  label?: string;
  showMinuteRing?: boolean;
  hideDigitalBadge?: boolean;
  accent?: 'slate' | 'amber' | 'emerald';
  interactive?: boolean;
  onSelectMinuteTick?: (minute: number) => void;
}

export function AnalogClockSvg({
  hour,
  minute,
  label,
  showMinuteRing = false,
  hideDigitalBadge = false,
  accent = 'amber',
  interactive = false,
  onSelectMinuteTick,
}: AnalogClockSvgProps) {
  const h = ((hour - 1 + 12) % 12) + 1;
  const m = Math.max(0, Math.min(59, minute));
  const cx = 110;
  const cy = 110;
  const outerR = 88;

  const minRad = ((m * 6 - 90) * Math.PI) / 180;
  const hourRad = ((((h % 12) + m / 60) * 30 - 90) * Math.PI) / 180;

  const ringStroke =
    accent === 'emerald' ? '#10b981' : accent === 'slate' ? '#64748b' : '#b45309';
  const ringFill =
    accent === 'emerald' ? '#ecfdf5' : accent === 'slate' ? '#f8fafc' : '#fffbeb';

  return (
    <div className="flex flex-col items-center gap-2">
      {label && (
        <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
          {label}
        </span>
      )}
      <svg
        viewBox="-14 -14 248 248"
        className="h-52 w-52 shrink-0 sm:h-56 sm:w-56"
        role={interactive && onSelectMinuteTick ? 'group' : 'img'}
        aria-label={hideDigitalBadge ? 'Analog clock' : `Analog clock showing ${formatTime(h, m)}`}
      >
        {/* Outer bezel */}
        <circle cx={cx} cy={cy} r={outerR + 8} fill={ringFill} stroke={ringStroke} strokeWidth="3" />
        <circle cx={cx} cy={cy} r={outerR} fill="#ffffff" stroke="#334155" strokeWidth="2" />

        {/* 60 minute ticks */}
        {Array.from({ length: 60 }, (_, idx) => {
          const ang = ((idx * 6 - 90) * Math.PI) / 180;
          const isFive = idx % 5 === 0;
          const rIn = isFive ? outerR - 10 : outerR - 6;
          return (
            <line
              key={idx}
              x1={cx + rIn * Math.cos(ang)}
              y1={cy + rIn * Math.sin(ang)}
              x2={cx + (outerR - 1) * Math.cos(ang)}
              y2={cy + (outerR - 1) * Math.sin(ang)}
              stroke={isFive ? '#1e293b' : '#94a3b8'}
              strokeWidth={isFive ? '2.4' : '1.1'}
              strokeLinecap="round"
            />
          );
        })}

        {/* Hour numerals 1..12 */}
        {Array.from({ length: 12 }, (_, idx) => {
          const num = idx + 1;
          const ang = ((num * 30 - 90) * Math.PI) / 180;
          const textR = outerR - 21;
          return (
            <text
              key={num}
              x={cx + textR * Math.cos(ang)}
              y={cy + textR * Math.sin(ang) + 5}
              textAnchor="middle"
              fontSize="14.5"
              fontWeight="800"
              fill="#1e293b"
            >
              {num}
            </text>
          );
        })}

        {/* Optional outer 5-minute ring helper */}
        {showMinuteRing &&
          Array.from({ length: 12 }, (_, idx) => {
            const minVal = idx === 0 ? 0 : idx * 5;
            const ang = ((idx * 30 - 90) * Math.PI) / 180;
            const labelR = outerR + 15;
            const isSelected = m === minVal;
            return (
              <g key={idx}>
                {interactive && onSelectMinuteTick ? (
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`Set minutes to :${String(minVal).padStart(2, '0')}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectMinuteTick(minVal)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectMinuteTick(minVal);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx + labelR * Math.cos(ang)}
                      cy={cy + labelR * Math.sin(ang)}
                      r="24"
                      fill="#000000"
                      fillOpacity={0}
                    />
                    <circle
                      cx={cx + labelR * Math.cos(ang)}
                      cy={cy + labelR * Math.sin(ang)}
                      r="11.5"
                      fill={isSelected ? '#b45309' : '#fef3c7'}
                      stroke="#d97706"
                      strokeWidth="1"
                    />
                    <text
                      x={cx + labelR * Math.cos(ang)}
                      y={cy + labelR * Math.sin(ang) + 3.8}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="800"
                      fill={isSelected ? '#ffffff' : '#92400e'}
                    >
                      :{String(minVal).padStart(2, '0')}
                    </text>
                  </g>
                ) : (
                  <text
                    x={cx + labelR * Math.cos(ang)}
                    y={cy + labelR * Math.sin(ang) + 3.8}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="800"
                    fill="#92400e"
                  >
                    :{String(minVal).padStart(2, '0')}
                  </text>
                )}
              </g>
            );
          })}

        {/* Short Hour Hand (Slate) */}
        <line
          x1={cx}
          y1={cy}
          x2={cx + 37 * Math.cos(hourRad)}
          y2={cy + 37 * Math.sin(hourRad)}
          stroke="#1e293b"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Long Minute Hand (Amber) — clear of hour numerals */}
        <line
          x1={cx}
          y1={cy}
          x2={cx + 55 * Math.cos(minRad)}
          y2={cy + 55 * Math.sin(minRad)}
          stroke="#b45309"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Center pin */}
        <circle cx={cx} cy={cy} r="5.5" fill="#1e293b" stroke="#ffffff" strokeWidth="1.5" />
      </svg>

      {!hideDigitalBadge && (
        <div className="tabular-nums rounded-xl border border-amber-300 bg-amber-50 px-3 py-1 text-base font-black text-amber-950">
          {formatTime(h, m)}
        </div>
      )}
    </div>
  );
}

interface ElapsedTimeLineSvgProps {
  start: ClockTime;
  end: ClockTime;
  elapsedMinutes: number;
  steps: ElapsedJumpStep[];
  revealedSteps: number;
  hideEndTime?: boolean;
  hideTotalElapsed?: boolean;
}

export function ElapsedTimeLineSvg({
  start,
  end,
  elapsedMinutes,
  steps,
  revealedSteps,
  hideEndTime = false,
  hideTotalElapsed = false,
}: ElapsedTimeLineSvgProps) {
  const safeSteps = steps.length > 0 ? steps : [];
  const totalMin = Math.max(1, elapsedMinutes);
  const startX = 56;
  const lineW = 528;
  const baseY = 112;

  const nodes: Array<{
    x: number;
    timeLabel: string;
    isEnd: boolean;
    visible: boolean;
  }> = [
    {
      x: startX,
      timeLabel: formatTime(start.hour, start.minute),
      isEnd: false,
      visible: true,
    },
  ];

  for (let i = 0; i < safeSteps.length; i++) {
    const st = safeSteps[i];
    const x = startX + (st.cumulativeMinutes / totalMin) * lineW;
    const isLast = i === safeSteps.length - 1;
    nodes.push({
      x,
      timeLabel: isLast && hideEndTime ? '?' : formatTime(st.toTime.hour, st.toTime.minute),
      isEnd: isLast,
      visible: i < revealedSteps || isLast,
    });
  }

  let lastRow0X = -Infinity;
  let lastRow1X = -Infinity;
  const nodeRows = new Map<number, 0 | 1>();
  for (let i = 0; i < nodes.length; i++) {
    if (!nodes[i].visible) continue;
    const x = nodes[i].x;
    if (x - lastRow0X >= 54) {
      nodeRows.set(i, 0);
      lastRow0X = x;
    } else if (x - lastRow1X >= 54) {
      nodeRows.set(i, 1);
      lastRow1X = x;
    } else {
      const fallbackRow: 0 | 1 = lastRow0X <= lastRow1X ? 0 : 1;
      nodeRows.set(i, fallbackRow);
      if (fallbackRow === 0) lastRow0X = x;
      else lastRow1X = x;
    }
  }

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
          Elapsed Time Number Line
        </span>
        <span className="tabular-nums rounded-full border border-indigo-300 bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-indigo-900">
          {hideTotalElapsed ? 'Total Jump: ? min' : `Total Jump: +${elapsedMinutes} min`}
        </span>
      </div>

      <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
        <svg
          viewBox="0 0 640 190"
          className="h-auto w-full min-w-[520px] max-w-[640px] shrink-0"
          role="img"
          aria-label={`Elapsed time number line from ${formatTime(start.hour, start.minute)} to ${
            hideEndTime ? 'unknown end time' : formatTime(end.hour, end.minute)
          }`}
        >
          {/* Base timeline */}
          <line x1={startX - 18} y1={baseY} x2={startX + lineW + 18} y2={baseY} stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />

          {/* Jump arcs */}
          {safeSteps.map((st, idx) => {
            const x1 = startX + ((st.cumulativeMinutes - st.deltaMinutes) / totalMin) * lineW;
            const x2 = startX + (st.cumulativeMinutes / totalMin) * lineW;
            const midX = (x1 + x2) / 2;
            const span = x2 - x1;
            const arcHeight = Math.max(28, Math.min(64, span * 0.42));
            const ctrlY = baseY - arcHeight;
            const isRevealed = idx < revealedSteps;
            const isCurrent = idx === revealedSteps - 1;
            const strokeColor = !isRevealed
              ? '#cbd5e1'
              : isCurrent
                ? '#b45309'
                : '#4f46e5';

            return (
              <g key={`${st.title}-${idx}`}>
                <path
                  d={`M ${x1} ${baseY} Q ${midX} ${ctrlY} ${x2} ${baseY}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isCurrent ? '3' : '2.2'}
                  strokeDasharray={isRevealed ? undefined : '5 4'}
                />
                {/* Jump badge */}
                {isRevealed && span >= 38 && (
                  <g>
                    <rect
                      x={midX - 30}
                      y={ctrlY - 12}
                      width="60"
                      height="20"
                      rx="7"
                      fill={isCurrent ? '#fef3c7' : '#e0e7ff'}
                      stroke={isCurrent ? '#b45309' : '#4f46e5'}
                      strokeWidth="1.2"
                    />
                    <text
                      x={midX}
                      y={ctrlY + 1}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="800"
                      fill={isCurrent ? '#92400e' : '#312e81'}
                    >
                      {st.kind === 'hours' ? '+1 hr' : `+${st.deltaMinutes}m`}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Tick marks and time labels */}
          {nodes.map((node, idx) => {
            const isStart = idx === 0;
            const showTime = node.visible;
            const pillFill = isStart
              ? '#eef2f6'
              : node.isEnd
                ? '#d1fae5'
                : '#ffffff';
            const pillStroke = isStart
              ? '#475569'
              : node.isEnd
                ? '#059669'
                : '#6366f1';

            return (
              <g key={`${node.x}-${idx}`}>
                <line
                  x1={node.x}
                  y1={baseY - 9}
                  x2={node.x}
                  y2={baseY + 9}
                  stroke={node.isEnd ? '#059669' : '#1e293b'}
                  strokeWidth={isStart || node.isEnd ? '3' : '2'}
                />
                {showTime && (() => {
                  const row = nodeRows.get(idx) ?? 0;
                  const pillY = row === 1 ? baseY + 43 : baseY + 15;
                  return (
                    <g>
                      {row === 1 && (
                        <line
                          x1={node.x}
                          y1={baseY + 9}
                          x2={node.x}
                          y2={pillY}
                          stroke={pillStroke}
                          strokeWidth="1.4"
                          strokeDasharray="2 2"
                        />
                      )}
                      <rect
                        x={node.x - 24}
                        y={pillY}
                        width="48"
                        height="24"
                        rx="7"
                        fill={pillFill}
                        stroke={pillStroke}
                        strokeWidth="1.4"
                      />
                      <text
                        x={node.x}
                        y={pillY + 16}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="800"
                        fill={node.isEnd ? '#065f46' : '#0f172a'}
                      >
                        {node.timeLabel}
                      </text>
                    </g>
                  );
                })()}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
