import type { G3MaxWhole } from '../../../math/g3FractionsNumberLine.ts';

interface FractionNumberLineSvgProps {
  num: number;
  den: number;
  maxWhole: G3MaxWhole;
  jumpCount?: number;
  showPoint?: boolean;
  hidePointLabel?: boolean;
  showUnitLabels?: boolean;
  onSelectTick?: (tickNum: number) => void;
}

export function FractionNumberLineSvg({
  num,
  den,
  maxWhole,
  jumpCount,
  showPoint = true,
  hidePointLabel = false,
  showUnitLabels = true,
  onSelectTick,
}: FractionNumberLineSvgProps) {
  const safeDen = Math.max(1, den);
  const totalTicks = maxWhole * safeDen;
  const clampedNum = Math.max(0, Math.min(totalTicks, num));
  const activeJumps = Math.max(0, Math.min(totalTicks, jumpCount ?? clampedNum));

  const svgW = 580;
  const svgH = 162;
  const startX = 44;
  const endX = 536;
  const span = endX - startX;
  const stepX = span / totalTicks;
  const lineY = 88;

  const pointX = startX + clampedNum * stepX;
  const badgeText = hidePointLabel ? '?' : `${clampedNum}/${safeDen}`;
  const isWholeLanding = clampedNum % safeDen === 0;
  const wholeLandingVal = clampedNum / safeDen;

  const showEveryTickLabel = !hidePointLabel && totalTicks <= 12;

  return (
    <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        width={svgW}
        height={svgH}
        viewBox={`0 0 ${svgW} ${svgH}`}
        role={onSelectTick ? 'group' : 'img'}
        aria-label={`Interactive fraction number line from 0 to ${maxWhole} divided into ${safeDen} equal parts per whole`}
        className="h-auto w-full min-w-[460px] max-w-[580px] shrink-0"
      >
        {/* Subtle whole interval shading bands */}
        {Array.from({ length: maxWhole }, (_, wIdx) => {
          const x0 = startX + wIdx * safeDen * stepX;
          const bandW = safeDen * stepX;
          return (
            <rect
              key={`band-${wIdx}`}
              x={x0}
              y={lineY - 12}
              width={bandW}
              height={24}
              rx={4}
              fill={wIdx % 2 === 0 ? '#fef3c7' : '#eef2f6'}
              fillOpacity={0.38}
              pointerEvents="none"
            />
          );
        })}

        {/* Stepped 1/den unit-fraction jump arcs from 0 */}
        {Array.from({ length: activeJumps }, (_, idx) => {
          const x1 = startX + idx * stepX;
          const x2 = startX + (idx + 1) * stepX;
          const midX = (x1 + x2) / 2;
          const arcLift = Math.max(18, Math.min(34, stepX * 0.55));
          const ctrlY = lineY - arcLift;
          const isLast = idx === activeJumps - 1;
          return (
            <g key={`jump-${idx}`} pointerEvents="none">
              <path
                d={`M ${x1} ${lineY - 4} Q ${midX} ${ctrlY} ${x2} ${lineY - 4}`}
                fill="none"
                stroke="#4f46e5"
                strokeWidth={2.2}
                strokeDasharray={isLast ? undefined : '4 2'}
              />
              {showUnitLabels && stepX >= 28 && (
                <text
                  x={midX}
                  y={ctrlY + 6}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="800"
                  fill="#3730a3"
                  className="tabular-nums"
                >
                  +1/{safeDen}
                </text>
              )}
            </g>
          );
        })}

        {/* Main number line axis */}
        <line
          x1={startX - 10}
          y1={lineY}
          x2={endX + 10}
          y2={lineY}
          stroke="#1e293b"
          strokeWidth={2.8}
          strokeLinecap="round"
        />

        {/* Tick marks and whole-number badges */}
        {Array.from({ length: totalTicks + 1 }, (_, i) => {
          const x = startX + i * stepX;
          const isWhole = i % safeDen === 0;
          const wholeNum = i / safeDen;
          const isSelected = showPoint && i === clampedNum;
          const clickable = Boolean(onSelectTick);

          return (
            <g key={`tick-${i}`}>
              <g
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                aria-label={clickable ? `Select ${i}/${safeDen}` : undefined}
                aria-pressed={clickable ? isSelected : undefined}
                onClick={clickable ? () => onSelectTick?.(i) : undefined}
                onKeyDown={
                  clickable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectTick?.(i);
                        }
                      }
                    : undefined
                }
                className={clickable ? 'cursor-pointer' : undefined}
              >
                {/* Invisible wide touch hit target */}
                {clickable && (
                  <rect
                    x={x - Math.max(10, Math.min(20, stepX / 2))}
                    y={lineY - 26}
                    width={Math.max(20, Math.min(40, stepX))}
                    height={66}
                    fill="#000000"
                    fillOpacity={0}
                  />
                )}

                <line
                  x1={x}
                  y1={isWhole ? lineY - 14 : lineY - 8}
                  x2={x}
                  y2={isWhole ? lineY + 14 : lineY + 8}
                  stroke={isSelected ? '#b45309' : isWhole ? '#0f172a' : '#475569'}
                  strokeWidth={isWhole ? 2.6 : 1.6}
                />

                {/* Fraction tick label below line */}
                {(showEveryTickLabel || (!hidePointLabel && isWhole) || isSelected) && (
                  <text
                    x={x}
                    y={lineY + 27}
                    textAnchor="middle"
                    fontSize={isWhole ? '11.5' : '11'}
                    fontWeight={isSelected || isWhole ? '900' : '700'}
                    fill={isSelected ? '#92400e' : '#475569'}
                    className="tabular-nums"
                  >
                    {hidePointLabel && isSelected ? '?' : `${i}/${safeDen}`}
                  </text>
                )}
              </g>

              {/* Whole-number pill badge (0, 1, 2, 3) */}
              {isWhole && (
                <g pointerEvents="none">
                  <rect
                    x={x - 13}
                    y={lineY + 34}
                    width={26}
                    height={22}
                    rx={7}
                    fill={wholeNum === 0 ? '#eef2f6' : '#d1fae5'}
                    stroke={wholeNum === 0 ? '#94a3b8' : '#10b981'}
                    strokeWidth={1.5}
                  />
                  <text
                    x={x}
                    y={lineY + 49}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="900"
                    fill={wholeNum === 0 ? '#1e293b' : '#065f46'}
                    className="tabular-nums"
                  >
                    {wholeNum}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Active plotted point + top callout badge */}
        {showPoint && (
          <g pointerEvents="none">
            <line
              x1={pointX}
              y1={36}
              x2={pointX}
              y2={lineY}
              stroke="#b45309"
              strokeWidth={2.2}
            />
            <rect
              x={pointX - 30}
              y={10}
              width={60}
              height={26}
              rx={9}
              fill="#fef3c7"
              stroke="#d97706"
              strokeWidth={1.8}
            />
            <text
              x={pointX}
              y={27}
              textAnchor="middle"
              fontSize="13"
              fontWeight="900"
              fill="#92400e"
              className="tabular-nums"
            >
              {badgeText}
            </text>
            {!hidePointLabel && isWholeLanding && (() => {
              const placeLeft = pointX > svgW - 95;
              const pillX = placeLeft ? pointX - 76 : pointX + 34;
              return (
                <>
                  <rect
                    x={pillX}
                    y={13}
                    width={42}
                    height={20}
                    rx={6}
                    fill="#d1fae5"
                    stroke="#10b981"
                    strokeWidth={1.2}
                  />
                  <text
                    x={pillX + 21}
                    y={27}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="900"
                    fill="#065f46"
                    className="tabular-nums"
                  >
                    = {wholeLandingVal}
                  </text>
                </>
              );
            })()}
            <circle
              cx={pointX}
              cy={lineY}
              r={7.5}
              fill="#d97706"
              stroke="#ffffff"
              strokeWidth={2.2}
            />
          </g>
        )}
      </svg>
    </div>
  );
}
