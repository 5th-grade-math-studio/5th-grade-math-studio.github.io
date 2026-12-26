export interface OpenNumberLineJump {
  delta: number;
  label?: string;
  tone?: 'amber' | 'emerald' | 'indigo' | 'rose';
}

export interface OpenNumberLineSvgProps {
  range?: '0-10' | '0-20' | '0-100' | '0-1000';
  min?: number;
  max?: number;
  start: number;
  jumps: readonly OpenNumberLineJump[];
  hideTarget?: boolean;
  interactive?: boolean;
  onJump?: (delta: 10 | 1 | -1 | -10) => void;
  ariaLabel?: string;
  className?: string;
}

const RANGE_BOUNDS: Record<NonNullable<OpenNumberLineSvgProps['range']>, [number, number]> = {
  '0-10': [0, 10],
  '0-20': [0, 20],
  '0-100': [0, 100],
  '0-1000': [0, 1000],
};

const TONE_COLORS: Record<NonNullable<OpenNumberLineJump['tone']>, { stroke: string; bg: string; ink: string }> = {
  amber: { stroke: '#d97706', bg: '#fef3c7', ink: '#92400e' },
  emerald: { stroke: '#059669', bg: '#d1fae5', ink: '#065f46' },
  indigo: { stroke: '#4f46e5', bg: '#e0e7ff', ink: '#3730a3' },
  rose: { stroke: '#e11d48', bg: '#ffe4e6', ink: '#9f1239' },
};

export function OpenNumberLineSvg({
  range = '0-100',
  min,
  max,
  start,
  jumps,
  hideTarget = false,
  interactive = false,
  onJump,
  ariaLabel,
  className = '',
}: OpenNumberLineSvgProps) {
  const [defaultMin, defaultMax] = RANGE_BOUNDS[range];
  const minVal = min ?? defaultMin;
  const maxVal = Math.max(minVal + 1, max ?? defaultMax);
  const span = maxVal - minVal;

  const leftPad = 30;
  const rightPad = 30;
  const lineW = 380;
  const vbW = leftPad + lineW + rightPad;
  const vbH = 160;
  const axisY = 108;

  const toX = (value: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, value));
    return leftPad + ((clamped - minVal) / span) * lineW;
  };

  let cursor = start;
  const arcs = jumps.map((jump, idx) => {
    const from = cursor;
    const to = cursor + jump.delta;
    cursor = to;
    const tone = jump.tone ?? (jump.delta >= 0 ? 'emerald' : 'rose');
    const label = jump.label ?? (jump.delta >= 0 ? `+${jump.delta}` : String(jump.delta));
    return { idx, from, to, tone, label, delta: jump.delta };
  });

  const endVal = cursor;
  const majorStep = span <= 10 ? 1 : span <= 20 ? 2 : span <= 100 ? 10 : 100;
  const ticks: number[] = [];
  for (let v = minVal; v <= maxVal; v += majorStep) {
    ticks.push(v);
  }
  if (ticks[ticks.length - 1] !== maxVal) {
    ticks.push(maxVal);
  }

  const computedAria =
    ariaLabel ??
    `Open number line from ${minVal} to ${maxVal}, starting at ${start} with ${jumps.length} ${
      jumps.length === 1 ? 'jump' : 'jumps'
    }${hideTarget ? '' : `, ending at ${endVal}`}`;

  const jumpButtons: Array<{ delta: -10 | -1 | 1 | 10; label: string; cls: string }> = [
    { delta: -10, label: '−10', cls: 'border-rose-400 bg-rose-50 text-rose-900 hover:bg-rose-100' },
    { delta: -1, label: '−1', cls: 'border-rose-300 bg-rose-50/70 text-rose-900 hover:bg-rose-100' },
    { delta: 1, label: '+1', cls: 'border-emerald-300 bg-emerald-50/70 text-emerald-950 hover:bg-emerald-100' },
    { delta: 10, label: '+10', cls: 'border-emerald-500 bg-emerald-50 text-emerald-950 hover:bg-emerald-100' },
  ];

  return (
    <div
      className={`flex w-full max-w-[600px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Open Number Line ({minVal}–{maxVal})
        </span>
        {hideTarget ? (
          <span
            aria-label="Unknown landing number"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Landing: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            Landing: {endVal}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="h-auto w-full select-none"
        aria-hidden={interactive ? true : undefined}
      >
        {/* Main axis line with arrowheads */}
        <line x1={leftPad - 16} y1={axisY} x2={leftPad + lineW + 16} y2={axisY} stroke="#334155" strokeWidth="3" />
        <polygon points={`${leftPad - 22},${axisY} ${leftPad - 12},${axisY - 5} ${leftPad - 12},${axisY + 5}`} fill="#334155" />
        <polygon
          points={`${leftPad + lineW + 22},${axisY} ${leftPad + lineW + 12},${axisY - 5} ${leftPad + lineW + 12},${axisY + 5}`}
          fill="#334155"
        />

        {/* Reference ticks */}
        {ticks.map((v) => {
          const x = toX(v);
          return (
            <g key={v}>
              <line x1={x} y1={axisY - 6} x2={x} y2={axisY + 6} stroke="#475569" strokeWidth="1.8" />
              <text x={x} y={axisY + 23} textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#334155">
                {v}
              </text>
            </g>
          );
        })}

        {/* Jump arcs pass (drawn first so arcs never cut through label pills) */}
        {(() => {
          const arcLayouts = arcs.map((arc, i) => {
            const x1 = toX(arc.from);
            const x2 = toX(arc.to);
            const midX = (x1 + x2) / 2;
            const lo = Math.min(x1, x2);
            const hi = Math.max(x1, x2);
            const isBackward = arc.delta < 0;
            const overlapsPrior = arcs.slice(0, i).some((prev) => {
              const pLo = Math.min(toX(prev.from), toX(prev.to));
              const pHi = Math.max(toX(prev.from), toX(prev.to));
              return lo < pHi && hi > pLo;
            });
            const baseLift = Math.abs(arc.delta) >= 10 ? 58 : 38;
            const ctrlY = axisY - (overlapsPrior && isBackward ? baseLift - 8 : overlapsPrior ? baseLift + 18 : baseLift);
            return { arc, x1, x2, midX, ctrlY, isBackward };
          });

          return (
            <>
              <g>
                {arcLayouts.map(({ arc, x1, x2, midX, ctrlY, isBackward }) => {
                  const palette = TONE_COLORS[arc.tone];
                  const isLast = arc.idx === arcs.length - 1;
                  const landingLabel = isLast && hideTarget ? '?' : String(arc.to);
                  const tipY = axisY - 5;
                  const arrowDir = isBackward ? -1 : 1;
                  const arrowPts = `${x2},${tipY} ${x2 - arrowDir * 7},${tipY - 7} ${x2 - arrowDir * 1.5},${tipY - 8.5}`;
                  return (
                    <g key={`arc-${arc.idx}`}>
                      <path
                        d={`M ${x1} ${axisY - 4} Q ${midX} ${ctrlY} ${x2} ${axisY - 4}`}
                        fill="none"
                        stroke={palette.stroke}
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeDasharray={isBackward ? '5 3' : undefined}
                      />
                      <polygon
                        points={arrowPts}
                        fill={isBackward ? '#ffffff' : palette.stroke}
                        stroke={palette.stroke}
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={x2}
                        cy={axisY}
                        r="6"
                        fill={isLast && hideTarget ? '#ecfdf5' : isBackward ? '#ffffff' : palette.stroke}
                        stroke={palette.stroke}
                        strokeWidth="2.2"
                        strokeDasharray={isLast && hideTarget ? '3 2' : undefined}
                      />
                      <text
                        x={x2}
                        y={axisY + 42}
                        textAnchor="middle"
                        fontSize="14"
                        fontWeight="800"
                        fill={palette.ink}
                      >
                        {landingLabel}
                      </text>
                    </g>
                  );
                })}
              </g>
              <g>
                {arcLayouts.map(({ arc, midX, ctrlY, isBackward }) => {
                  const palette = TONE_COLORS[arc.tone];
                  const badgeY = Math.max(16, ctrlY - 14);
                  return (
                    <g key={`lbl-${arc.idx}`}>
                      <rect
                        x={midX - 22}
                        y={badgeY}
                        width="44"
                        height="22"
                        rx="6"
                        fill={palette.bg}
                        stroke={palette.stroke}
                        strokeWidth="1.6"
                        strokeDasharray={isBackward ? '3 2' : undefined}
                      />
                      <text x={midX} y={badgeY + 16} textAnchor="middle" fontSize="13.5" fontWeight="800" fill={palette.ink}>
                        {arc.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            </>
          );
        })()}

        {/* Start dot & badge */}
        <circle cx={toX(start)} cy={axisY} r="7" fill="#fef3c7" stroke="#92400e" strokeWidth="2.5" />
        <text x={toX(start)} y={axisY + 42} textAnchor="middle" fontSize="14" fontWeight="800" fill="#92400e">
          {start}
        </text>
      </svg>

      {interactive && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {jumpButtons
            .filter((b) => range !== '0-10' || Math.abs(b.delta) === 1)
            .map((btn) => (
              <button
                key={btn.delta}
                type="button"
                onClick={() => onJump?.(btn.delta)}
                aria-label={`Jump ${btn.label} on number line`}
                className={`inline-flex min-h-[48px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border-2 px-3 py-1.5 text-sm font-black tabular-nums transition ${btn.cls}`}
              >
                {btn.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
