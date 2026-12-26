import type { Fraction } from '../../../math/fractions.ts';

interface DualFractionStripsSvgProps {
  top: Fraction;
  bottom?: Fraction;
  topLabel?: string;
  bottomLabel?: string;
  bottomTone?: 'emerald' | 'amber' | 'slate';
  showBottom?: boolean;
  showAlignmentLine?: boolean;
  commonDen?: number;
  bottomUnshadedHint?: boolean;
  onTopPartClick?: (partIndex: number) => void;
  onBottomPartClick?: (partIndex: number) => void;
}

export function DualFractionStripsSvg({
  top,
  bottom,
  topLabel,
  bottomLabel,
  bottomTone = 'emerald',
  showBottom = true,
  showAlignmentLine = true,
  commonDen,
  bottomUnshadedHint = false,
  onTopPartClick,
  onBottomPartClick,
}: DualFractionStripsSvgProps) {
  const safeDenA = Math.max(1, top.den);
  const safeNumA = Math.max(0, Math.min(safeDenA, top.num));
  const safeDenB = bottom ? Math.max(1, bottom.den) : safeDenA;
  const safeNumB = bottom ? Math.max(0, Math.min(safeDenB, bottom.num)) : 0;

  const barX = 72;
  const barW = 420;
  const barH = 38;
  const topY = 18;
  const showBridgeBadge = Boolean(showBottom && bottom && bottomUnshadedHint);
  const bottomY = showBridgeBadge ? 92 : 74;
  const totalW = 540;
  const totalH = showBottom ? bottomY + barH + 20 : 76;

  const topFill = '#c7d2fe';
  const topStroke = '#4338ca';
  const bottomFill =
    bottomTone === 'emerald' ? '#a7f3d0' : bottomTone === 'amber' ? '#fde68a' : '#cbd5e1';
  const bottomStroke =
    bottomTone === 'emerald' ? '#059669' : bottomTone === 'amber' ? '#d97706' : '#475569';
  const unshadedHintFill =
    bottomTone === 'emerald' ? '#ecfdf5' : bottomTone === 'amber' ? '#fffbeb' : '#f1f5f9';
  const unshadedHintText =
    bottomTone === 'emerald' ? '#065f46' : bottomTone === 'amber' ? '#92400e' : '#334155';

  const alignX = barX + (safeNumA * barW) / safeDenA;
  const partWA = barW / safeDenA;
  const partWB = barW / safeDenB;
  const isInteractive = Boolean(onTopPartClick || onBottomPartClick);
  const bridgeOp = safeDenB < safeDenA ? '÷' : '×';
  const bridgeLabel = `(${safeNumA} ${bridgeOp} ?) / (${safeDenA} ${bridgeOp} ?) = ?/${safeDenB}`;

  return (
    <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        width={totalW}
        height={totalH}
        viewBox={`0 0 ${totalW} ${totalH}`}
        role={isInteractive ? 'group' : 'img'}
        aria-label={
          showBottom && bottom
            ? `Fraction strips comparing ${safeNumA}/${safeDenA} and ${bottomLabel ?? `${safeNumB}/${safeDenB}`}`
            : `Fraction strip showing ${safeNumA}/${safeDenA}`
        }
        className="h-auto w-full min-w-[440px] max-w-[540px] shrink-0"
      >
        {/* Top strip label */}
        <text
          x={barX - 10}
          y={topY + barH / 2 + 5}
          textAnchor="end"
          fontSize="15"
          fontWeight="900"
          fill="#312e81"
          className="tabular-nums"
        >
          {topLabel ?? `${safeNumA}/${safeDenA}`}
        </text>

        {/* Top strip cells */}
        {Array.from({ length: safeDenA }, (_, idx) => {
          const shaded = idx < safeNumA;
          const x = barX + idx * partWA;
          return (
            <rect
              key={`top-${idx}`}
              x={x}
              y={topY}
              width={partWA}
              height={barH}
              fill={shaded ? topFill : '#ffffff'}
              stroke={topStroke}
              strokeWidth={1.5}
              role={onTopPartClick ? 'button' : undefined}
              tabIndex={onTopPartClick ? 0 : undefined}
              aria-label={
                onTopPartClick
                  ? `Top strip part ${idx + 1} of ${safeDenA}${shaded ? ', shaded' : ''}`
                  : undefined
              }
              onClick={onTopPartClick ? () => onTopPartClick(idx) : undefined}
              onKeyDown={
                onTopPartClick
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTopPartClick(idx);
                      }
                    }
                  : undefined
              }
              className={onTopPartClick ? 'cursor-pointer transition hover:opacity-85' : undefined}
            />
          );
        })}

        {/* Optional common denominator subdivision ticks on top strip */}
        {commonDen && commonDen > safeDenA && commonDen <= 48 &&
          Array.from({ length: commonDen - 1 }, (_, i) => {
            const x = barX + ((i + 1) * barW) / commonDen;
            return (
              <line
                key={`cd-top-${i}`}
                x1={x}
                y1={topY}
                x2={x}
                y2={topY + barH}
                stroke="#6366f1"
                strokeWidth={0.9}
                strokeDasharray="3 2"
              />
            );
          })}

        <rect
          x={barX}
          y={topY}
          width={barW}
          height={barH}
          rx={4}
          fill="none"
          stroke="#1e293b"
          strokeWidth={1.8}
          pointerEvents="none"
        />

        {showBottom && bottom && (
          <>
            <text
              x={barX - 10}
              y={bottomY + barH / 2 + 5}
              textAnchor="end"
              fontSize="15"
              fontWeight="900"
              fill={bottomTone === 'emerald' ? '#065f46' : bottomTone === 'amber' ? '#92400e' : '#1e293b'}
              className="tabular-nums"
            >
              {bottomLabel ?? `${safeNumB}/${safeDenB}`}
            </text>

            {Array.from({ length: safeDenB }, (_, idx) => {
              const shaded = idx < safeNumB;
              const x = barX + idx * partWB;
              const showDashedHint = bottomUnshadedHint && !shaded;
              return (
                <g key={`bot-${idx}`}>
                  <rect
                    x={x}
                    y={bottomY}
                    width={partWB}
                    height={barH}
                    fill={shaded ? bottomFill : bottomUnshadedHint ? unshadedHintFill : '#ffffff'}
                    stroke={bottomStroke}
                    strokeWidth={1.35}
                    role={onBottomPartClick ? 'button' : undefined}
                    tabIndex={onBottomPartClick ? 0 : undefined}
                    aria-label={
                      onBottomPartClick
                        ? `Bottom strip part ${idx + 1} of ${safeDenB}${shaded ? ', shaded' : ''}`
                        : undefined
                    }
                    onClick={onBottomPartClick ? () => onBottomPartClick(idx) : undefined}
                    onKeyDown={
                      onBottomPartClick
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onBottomPartClick(idx);
                            }
                          }
                        : undefined
                    }
                    className={onBottomPartClick ? 'cursor-pointer transition hover:opacity-85' : undefined}
                  />
                  {showDashedHint && (
                    <>
                      <rect
                        x={x + 2}
                        y={bottomY + 2}
                        width={Math.max(2, partWB - 4)}
                        height={barH - 4}
                        rx={2}
                        fill="none"
                        stroke={bottomStroke}
                        strokeWidth={1.25}
                        strokeDasharray="3 2"
                        pointerEvents="none"
                      />
                      <text
                        x={x + partWB / 2}
                        y={bottomY + barH / 2 + 4}
                        textAnchor="middle"
                        fontSize={safeDenB <= 12 ? 12 : 10.5}
                        fontWeight="900"
                        fill={unshadedHintText}
                        pointerEvents="none"
                      >
                        ?
                      </text>
                    </>
                  )}
                </g>
              );
            })}

            {commonDen && commonDen > safeDenB && commonDen <= 48 &&
              Array.from({ length: commonDen - 1 }, (_, i) => {
                const x = barX + ((i + 1) * barW) / commonDen;
                return (
                  <line
                    key={`cd-bot-${i}`}
                    x1={x}
                    y1={bottomY}
                    x2={x}
                    y2={bottomY + barH}
                    stroke="#059669"
                    strokeWidth={0.9}
                    strokeDasharray="3 2"
                  />
                );
              })}

            <rect
              x={barX}
              y={bottomY}
              width={barW}
              height={barH}
              rx={4}
              fill="none"
              stroke={bottomUnshadedHint && safeNumB === 0 ? bottomStroke : '#1e293b'}
              strokeWidth={1.8}
              strokeDasharray={bottomUnshadedHint && safeNumB === 0 ? '5 3' : undefined}
              pointerEvents="none"
            />
          </>
        )}

        {/* Vertical alignment dashed guide at top fraction edge */}
        {showAlignmentLine && (
          <line
            x1={alignX}
            y1={topY - 6}
            x2={alignX}
            y2={showBottom ? bottomY + barH + 8 : topY + barH + 8}
            stroke="#0f766e"
            strokeWidth={2}
            strokeDasharray="5 3"
            pointerEvents="none"
          />
        )}

        {/* Scaling bridge badge when bottom strip is unrevealed */}
        {showBridgeBadge && (
          <g pointerEvents="none">
            <rect
              x={barX + barW / 2 - 122}
              y={topY + barH + 6}
              width={244}
              height={22}
              rx={8}
              fill="#eef2ff"
              stroke="#6366f1"
              strokeWidth={1.4}
              strokeDasharray="4 2"
            />
            <text
              x={barX + barW / 2}
              y={topY + barH + 21}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="800"
              fill="#312e81"
              className="tabular-nums"
            >
              {bridgeLabel}
            </text>
          </g>
        )}

        {/* 0 and 1 whole markers under strip */}
        <text x={barX} y={totalH - 3} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#64748b">
          0
        </text>
        <text x={barX + barW} y={totalH - 3} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#64748b">
          1 whole
        </text>
      </svg>
    </div>
  );
}

interface BenchmarkNumberLineSvgProps {
  fractionA?: Fraction | null;
  fractionB?: Fraction | null;
  showHalfBenchmark?: boolean;
  showSubdivisionTicks?: number;
  pendingSlotA?: string | null;
  pendingSlotB?: string | null;
}

export function BenchmarkNumberLineSvg({
  fractionA,
  fractionB,
  showHalfBenchmark = true,
  showSubdivisionTicks,
  pendingSlotA,
  pendingSlotB,
}: BenchmarkNumberLineSvgProps) {
  const startX = 48;
  const endX = 492;
  const span = endX - startX;
  const lineY = 54;
  const halfX = startX + span / 2;

  const xFor = (f: Fraction) => {
    const den = Math.max(1, f.den);
    const num = Math.max(0, Math.min(den, f.num));
    return startX + (num * span) / den;
  };

  const posA = fractionA ? xFor(fractionA) : null;
  const posB = fractionB ? xFor(fractionB) : null;

  return (
    <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        width={540}
        height={124}
        viewBox="0 0 540 124"
        role="img"
        aria-label="0 to 1 benchmark number line"
        className="h-auto w-full min-w-[440px] max-w-[540px] shrink-0"
      >
        {/* Main axis */}
        <line x1={startX} y1={lineY} x2={endX} y2={lineY} stroke="#1e293b" strokeWidth={2.5} />

        {/* Optional subdivision ticks for fraction A denominator */}
        {showSubdivisionTicks && showSubdivisionTicks > 1 && showSubdivisionTicks <= 24 &&
          Array.from({ length: showSubdivisionTicks + 1 }, (_, i) => {
            const tx = startX + (i * span) / showSubdivisionTicks;
            return (
              <line
                key={`tick-${i}`}
                x1={tx}
                y1={lineY - 6}
                x2={tx}
                y2={lineY + 6}
                stroke="#94a3b8"
                strokeWidth={1.2}
              />
            );
          })}

        {/* 0 and 1 endpoints */}
        <line x1={startX} y1={lineY - 10} x2={startX} y2={lineY + 10} stroke="#0f172a" strokeWidth={2.5} />
        <line x1={endX} y1={lineY - 10} x2={endX} y2={lineY + 10} stroke="#0f172a" strokeWidth={2.5} />
        <text x={startX} y={lineY + 23} textAnchor="middle" fontSize="12" fontWeight="900" fill="#0f172a">
          0
        </text>
        <text x={endX} y={lineY + 23} textAnchor="middle" fontSize="12" fontWeight="900" fill="#0f172a">
          1
        </text>

        {/* 1/2 benchmark vertical dashed line */}
        {showHalfBenchmark && (
          <g>
            <line
              x1={halfX}
              y1={!fractionA && pendingSlotA ? 32 : 14}
              x2={halfX}
              y2={lineY + 10}
              stroke="#d97706"
              strokeWidth={2}
              strokeDasharray="4 3"
            />
            <rect
              x={halfX - 18}
              y={lineY + 10}
              width={36}
              height={18}
              rx={5}
              fill="#fef3c7"
              stroke="#f59e0b"
              strokeWidth={1.2}
            />
            <text
              x={halfX}
              y={lineY + 23}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="900"
              fill="#92400e"
              className="tabular-nums"
            >
              1/2
            </text>
          </g>
        )}

        {/* Dashed pre-prediction slot A (above line before checking) */}
        {!fractionA && pendingSlotA && (
          <g>
            <line
              x1={halfX - 78}
              y1={17}
              x2={halfX - 46}
              y2={17}
              stroke="#6366f1"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <text x={halfX - 84} y={21} textAnchor="end" fontSize="11.5" fontWeight="900" fill="#4338ca">
              ←
            </text>
            <rect
              x={halfX - 44}
              y={5}
              width={88}
              height={24}
              rx={8}
              fill="#eef2ff"
              stroke="#4f46e5"
              strokeWidth={1.6}
              strokeDasharray="4 3"
            />
            <text
              x={halfX}
              y={21}
              textAnchor="middle"
              fontSize="12"
              fontWeight="900"
              fill="#312e81"
              className="tabular-nums"
            >
              {pendingSlotA}
            </text>
            <line
              x1={halfX + 46}
              y1={17}
              x2={halfX + 78}
              y2={17}
              stroke="#6366f1"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <text x={halfX + 84} y={21} textAnchor="start" fontSize="11.5" fontWeight="900" fill="#4338ca">
              →
            </text>
          </g>
        )}

        {/* Dashed pre-prediction slot B (below line before checking) */}
        {!fractionB && pendingSlotB && (
          <g>
            <line
              x1={halfX - 78}
              y1={104}
              x2={halfX - 46}
              y2={104}
              stroke="#10b981"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <text x={halfX - 84} y={108} textAnchor="end" fontSize="11.5" fontWeight="900" fill="#065f46">
              ←
            </text>
            <rect
              x={halfX - 44}
              y={92}
              width={88}
              height={24}
              rx={8}
              fill="#ecfdf5"
              stroke="#059669"
              strokeWidth={1.6}
              strokeDasharray="4 3"
            />
            <text
              x={halfX}
              y={108}
              textAnchor="middle"
              fontSize="12"
              fontWeight="900"
              fill="#065f46"
              className="tabular-nums"
            >
              {pendingSlotB}
            </text>
            <line
              x1={halfX + 46}
              y1={104}
              x2={halfX + 78}
              y2={104}
              stroke="#10b981"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <text x={halfX + 84} y={108} textAnchor="start" fontSize="11.5" fontWeight="900" fill="#065f46">
              →
            </text>
          </g>
        )}

        {/* Fraction A marker (above line) */}
        {fractionA && posA !== null && (
          <g>
            <line x1={posA} y1={28} x2={posA} y2={lineY} stroke="#4338ca" strokeWidth={2} />
            <rect
              x={posA - 24}
              y={6}
              width={48}
              height={22}
              rx={8}
              fill="#e0e7ff"
              stroke="#4f46e5"
              strokeWidth={1.4}
            />
            <text
              x={posA}
              y={21}
              textAnchor="middle"
              fontSize="12"
              fontWeight="900"
              fill="#312e81"
              className="tabular-nums"
            >
              {fractionA.num}/{fractionA.den}
            </text>
            <circle cx={posA} cy={lineY} r={6.5} fill="#4f46e5" stroke="#ffffff" strokeWidth={2} />
          </g>
        )}

        {/* Fraction B marker (below benchmark labels so labels never collide) */}
        {fractionB && posB !== null && (
          <g>
            <line x1={posB} y1={lineY} x2={posB} y2={92} stroke="#059669" strokeWidth={2} />
            <rect
              x={posB - 24}
              y={92}
              width={48}
              height={22}
              rx={8}
              fill="#d1fae5"
              stroke="#10b981"
              strokeWidth={1.4}
            />
            <text
              x={posB}
              y={107}
              textAnchor="middle"
              fontSize="12"
              fontWeight="900"
              fill="#065f46"
              className="tabular-nums"
            >
              {fractionB.num}/{fractionB.den}
            </text>
            <circle cx={posB} cy={lineY} r={6.5} fill="#10b981" stroke="#ffffff" strokeWidth={2} />
          </g>
        )}
      </svg>
    </div>
  );
}
