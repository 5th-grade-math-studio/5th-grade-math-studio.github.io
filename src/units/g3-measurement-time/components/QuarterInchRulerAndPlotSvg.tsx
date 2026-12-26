import { formatQuarterInches } from '../../../math/g3MeasurementTime.ts';

interface QuarterInchRulerSvgProps {
  quarters: number; // 0..20
  itemLabel?: string;
  hideMeasurementLabel?: boolean;
  showFractionHints?: boolean;
  interactive?: boolean;
  onSelectQuarters?: (q: number) => void;
}

export function QuarterInchRulerSvg({
  quarters,
  itemLabel = 'Ribbon',
  hideMeasurementLabel = false,
  showFractionHints = true,
  interactive = false,
  onSelectQuarters,
}: QuarterInchRulerSvgProps) {
  const clampedQ = Math.max(0, Math.min(20, Math.round(quarters)));
  const startX = 36;
  const qStep = 28; // 20 * 28 = 560 -> total width 632
  const rulerY = 66;
  const rulerH = 66;
  const barW = clampedQ * qStep;
  const barLabel = hideMeasurementLabel
    ? `${itemLabel} (? in)`
    : `${itemLabel} (${formatQuarterInches(clampedQ)} in)`;
  const labelFitsInside = barW >= barLabel.length * 7.8 + 18;

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
          Quarter-Inch Ruler (0–5 inches)
        </span>
        {!hideMeasurementLabel ? (
          <span className="tabular-nums rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-black text-amber-950">
            {itemLabel}: {formatQuarterInches(clampedQ)} in
          </span>
        ) : (
          <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-bold text-slate-600">
            Measure {itemLabel} to nearest ¼ in
          </span>
        )}
      </div>

      <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
        <svg
          viewBox="0 0 632 148"
          className="h-auto w-full min-w-[520px] max-w-[632px] shrink-0"
          role={interactive && onSelectQuarters ? 'group' : 'img'}
          aria-label={
            hideMeasurementLabel
              ? `Quarter-inch ruler measuring ${itemLabel}`
              : `Quarter-inch ruler showing ${formatQuarterInches(clampedQ)} inches`
          }
        >
          {/* Measured object bar aligned at 0 */}
          {clampedQ > 0 && (
            <g>
              <rect
                x={startX}
                y={16}
                width={barW}
                height={32}
                rx="7"
                fill="#fef3c7"
                stroke="#b45309"
                strokeWidth="2.2"
              />
              <text
                x={labelFitsInside ? startX + barW / 2 : startX + barW + 10}
                y={36}
                textAnchor={labelFitsInside ? 'middle' : 'start'}
                fontSize="12"
                fontWeight="800"
                fill="#78350f"
              >
                {barLabel}
              </text>
              {/* Alignment dashed drop line */}
              <line
                x1={startX + barW}
                y1={48}
                x2={startX + barW}
                y2={rulerY + 12}
                stroke="#b45309"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              <circle cx={startX + barW} cy={rulerY} r="4.5" fill="#b45309" />
            </g>
          )}

          {/* Zero alignment line */}
          <line
            x1={startX}
            y1={14}
            x2={startX}
            y2={rulerY + 4}
            stroke="#475569"
            strokeWidth="1.6"
            strokeDasharray="3 3"
          />

          {/* Ruler body */}
          <rect
            x={startX - 14}
            y={rulerY}
            width={20 * qStep + 28}
            height={rulerH}
            rx="6"
            fill="#ffffff"
            stroke="#334155"
            strokeWidth="2"
          />

          {/* Quarter-inch ticks */}
          {Array.from({ length: 21 }, (_, q) => {
            const x = startX + q * qStep;
            const rem = q % 4;
            const isWhole = rem === 0;
            const isHalf = rem === 2;
            const tickH = isWhole ? 30 : isHalf ? 22 : 14;
            const isTarget = q === clampedQ && clampedQ > 0;

            const clickable = Boolean(interactive && onSelectQuarters);

            return (
              <g
                key={q}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                aria-label={clickable ? `Select ${formatQuarterInches(q)} inches` : undefined}
                aria-pressed={clickable ? isTarget : undefined}
                onClick={clickable ? () => onSelectQuarters?.(q) : undefined}
                onKeyDown={
                  clickable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectQuarters?.(q);
                        }
                      }
                    : undefined
                }
                className={clickable ? 'cursor-pointer' : undefined}
              >
                {/* Invisible wider hit target when interactive */}
                {interactive && (
                  <rect x={x - 12} y={rulerY} width="24" height={rulerH} fill="#ffffff" fillOpacity="0" />
                )}

                <line
                  x1={x}
                  y1={rulerY}
                  x2={x}
                  y2={rulerY + tickH}
                  stroke={isTarget ? '#b45309' : isWhole ? '#0f172a' : '#475569'}
                  strokeWidth={isTarget ? '3' : isWhole ? '2.4' : isHalf ? '1.8' : '1.2'}
                />

                {isWhole && (
                  <text
                    x={x}
                    y={rulerY + 49}
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="900"
                    fill="#0f172a"
                  >
                    {q / 4}
                  </text>
                )}

                {showFractionHints && !isWhole && (
                  <text
                    x={x}
                    y={rulerY + (isHalf ? 37 : 29)}
                    textAnchor="middle"
                    fontSize={isHalf ? '12' : '11'}
                    fontWeight="700"
                    fill={isTarget ? '#92400e' : '#64748b'}
                  >
                    {isHalf ? '½' : rem === 1 ? '¼' : '¾'}
                  </text>
                )}
              </g>
            );
          })}

          <text
            x={startX + 20 * qStep + 10}
            y={rulerY + 58}
            textAnchor="end"
            fontSize="11"
            fontWeight="700"
            fill="#64748b"
          >
            inches
          </text>
        </svg>
      </div>

      {interactive && (
        <p className="mt-1 text-center text-[11px] font-semibold text-[var(--ink-soft)]">
          Tap any whole, half, or quarter-inch tick mark on the ruler to resize the {itemLabel.toLowerCase()}.
        </p>
      )}
    </div>
  );
}

interface QuarterInchLinePlotSvgProps {
  title: string;
  quarters: number[];
  unitLabel?: string;
  highlightQuarters?: number[];
  minWhole?: number;
  maxWhole?: number;
  interactive?: boolean;
  onAddQuarter?: (q: number) => void;
  onRemoveQuarter?: (q: number) => void;
}

export function QuarterInchLinePlotSvg({
  title,
  quarters,
  unitLabel = 'Length (inches)',
  highlightQuarters = [],
  minWhole = 0,
  maxWhole = 5,
  interactive = false,
  onAddQuarter,
  onRemoveQuarter,
}: QuarterInchLinePlotSvgProps) {
  const minQ = Math.max(0, minWhole * 4);
  const maxQ = Math.min(20, Math.max(minWhole + 1, maxWhole) * 4);
  const spanQ = Math.max(4, maxQ - minQ);

  const counts = new Map<number, number>();
  for (const q of quarters) {
    const rounded = Math.round(q);
    if (rounded >= minQ && rounded <= maxQ) {
      counts.set(rounded, (counts.get(rounded) ?? 0) + 1);
    }
  }

  const maxStack = Math.max(4, ...Array.from(counts.values()));
  const rowH = 22;
  const topPad = 24;
  const baseY = topPad + maxStack * rowH;
  const svgH = baseY + 52;
  const startX = 40;
  const axisW = 552;
  const qStep = axisW / spanQ;

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
          {title}
        </span>
        <span className="tabular-nums rounded-full border border-slate-300 bg-slate-50 px-2.5 py-0.5 text-xs font-bold text-slate-700">
          {quarters.length} data points
        </span>
      </div>

      <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
        <svg
          viewBox={`0 0 632 ${svgH}`}
          className="h-auto w-full min-w-[520px] max-w-[632px] shrink-0"
          role={interactive && (onAddQuarter || onRemoveQuarter) ? 'group' : 'img'}
          aria-label={`Line plot titled ${title}`}
        >
          {/* Baseline */}
          <line
            x1={startX - 16}
            y1={baseY}
            x2={startX + axisW + 16}
            y2={baseY}
            stroke="#1e293b"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Ticks & stacked X marks */}
          {Array.from({ length: spanQ + 1 }, (_, idx) => {
            const q = minQ + idx;
            const x = startX + idx * qStep;
            const rem = q % 4;
            const isWhole = rem === 0;
            const isHalf = rem === 2;
            const count = counts.get(q) ?? 0;
            const isHighlighted = highlightQuarters.includes(q);

            return (
              <g key={q}>
                {/* Subtle guide column */}
                {isHighlighted && (
                  <rect
                    x={x - Math.min(13, qStep * 0.4)}
                    y={topPad - 8}
                    width={Math.min(26, qStep * 0.8)}
                    height={baseY - topPad + 12}
                    rx="6"
                    fill="#d1fae5"
                    fillOpacity="0.65"
                  />
                )}

                <line
                  x1={x}
                  y1={baseY - (isWhole ? 8 : isHalf ? 6 : 4)}
                  x2={x}
                  y2={baseY + (isWhole ? 10 : isHalf ? 7 : 5)}
                  stroke={isWhole ? '#0f172a' : '#475569'}
                  strokeWidth={isWhole ? '2.4' : isHalf ? '1.8' : '1.2'}
                />

                {isWhole && (
                  <text
                    x={x}
                    y={baseY + 25}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="900"
                    fill="#0f172a"
                  >
                    {q / 4}
                  </text>
                )}

                {isHalf && spanQ <= 20 && (
                  <text
                    x={x}
                    y={baseY + 24}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#475569"
                  >
                    {Math.floor(q / 4) > 0 ? `${Math.floor(q / 4)}½` : '½'}
                  </text>
                )}

                {/* Stacked X marks */}
                {Array.from({ length: count }, (_, sIdx) => {
                  const yPos = baseY - 14 - sIdx * rowH;
                  const canRemove = Boolean(interactive && onRemoveQuarter);
                  return (
                    <g
                      key={sIdx}
                      role={canRemove ? 'button' : undefined}
                      tabIndex={canRemove ? 0 : undefined}
                      aria-label={canRemove ? `Remove X at ${formatQuarterInches(q)} inches` : undefined}
                      onClick={canRemove ? () => onRemoveQuarter?.(q) : undefined}
                      onKeyDown={
                        canRemove
                          ? (e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onRemoveQuarter?.(q);
                              }
                            }
                          : undefined
                      }
                      className={canRemove ? 'cursor-pointer' : undefined}
                    >
                      <text
                        x={x}
                        y={yPos}
                        textAnchor="middle"
                        fontSize="17"
                        fontWeight="900"
                        fill={isHighlighted ? '#047857' : '#b45309'}
                      >
                        X
                      </text>
                    </g>
                  );
                })}

                {/* Interactive add hotspot near axis tick */}
                {interactive && onAddQuarter && q > 0 && (
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`Add X at ${formatQuarterInches(q)} inches`}
                    onClick={() => onAddQuarter(q)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onAddQuarter(q);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x - Math.min(12, qStep * 0.4)}
                      y={baseY - 10}
                      width={Math.min(24, qStep * 0.8)}
                      height="38"
                      fill="#ffffff"
                      fillOpacity="0"
                    />
                  </g>
                )}
              </g>
            );
          })}

          <text
            x={startX + axisW / 2}
            y={svgH - 6}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#475569"
          >
            {unitLabel} (each mark = ¼ inch)
          </text>
        </svg>
      </div>

      {interactive && (
        <p className="mt-1 text-center text-[11px] font-semibold text-[var(--ink-soft)]">
          Tap a tick mark along the line to add an X, or tap an X to remove it.
        </p>
      )}
    </div>
  );
}
