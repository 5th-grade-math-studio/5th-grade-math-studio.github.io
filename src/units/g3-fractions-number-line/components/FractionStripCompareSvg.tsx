import type { Fraction } from '../../../math/fractions.ts';
import type { G3MaxWhole } from '../../../math/g3FractionsNumberLine.ts';

interface FractionStripCompareSvgProps {
  top: Fraction;
  bottom?: Fraction;
  maxWhole?: G3MaxWhole;
  topLabel?: string;
  bottomLabel?: string;
  bottomTone?: 'emerald' | 'amber' | 'indigo';
  showBottom?: boolean;
  showAlignmentLine?: boolean;
  onTopPartClick?: (partIndex: number) => void;
  onBottomPartClick?: (partIndex: number) => void;
}

export function FractionStripCompareSvg({
  top,
  bottom,
  maxWhole,
  topLabel,
  bottomLabel,
  bottomTone = 'emerald',
  showBottom = true,
  showAlignmentLine = true,
  onTopPartClick,
  onBottomPartClick,
}: FractionStripCompareSvgProps) {
  const safeDenA = Math.max(1, top.den);
  const safeDenB = bottom ? Math.max(1, bottom.den) : safeDenA;

  const computedWholes = Math.max(
    1,
    Math.ceil(top.num / safeDenA),
    bottom ? Math.ceil(bottom.num / safeDenB) : 1
  );
  const wholes: G3MaxWhole =
    maxWhole ?? (computedWholes >= 3 ? 3 : computedWholes === 2 ? 2 : 1);

  const totalPartsA = wholes * safeDenA;
  const totalPartsB = wholes * safeDenB;
  const safeNumA = Math.max(0, Math.min(totalPartsA, top.num));
  const safeNumB = bottom ? Math.max(0, Math.min(totalPartsB, bottom.num)) : 0;

  const barX = 74;
  const barW = 468;
  const barH = 40;
  const topY = 20;
  const bottomY = 78;
  const totalW = 576;
  const totalH = showBottom ? 148 : 88;

  const topFill = '#fef3c7';
  const topStroke = '#b45309';

  const bottomFill =
    bottomTone === 'emerald'
      ? '#a7f3d0'
      : bottomTone === 'amber'
        ? '#fde68a'
        : '#c7d2fe';
  const bottomStroke =
    bottomTone === 'emerald'
      ? '#059669'
      : bottomTone === 'amber'
        ? '#d97706'
        : '#4338ca';
  const bottomLabelFill =
    bottomTone === 'emerald'
      ? '#065f46'
      : bottomTone === 'amber'
        ? '#92400e'
        : '#312e81';

  const partWA = barW / totalPartsA;
  const partWB = barW / totalPartsB;
  const wholeW = barW / wholes;
  const alignX = barX + safeNumA * partWA;
  const isInteractive = Boolean(onTopPartClick || onBottomPartClick);

  return (
    <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        width={totalW}
        height={totalH}
        viewBox={`0 0 ${totalW} ${totalH}`}
        role={isInteractive ? 'group' : 'img'}
        aria-label={
          showBottom && bottom
            ? `Fraction strips comparing ${safeNumA}/${safeDenA} and ${bottomLabel ?? `${safeNumB}/${safeDenB}`} across ${wholes} whole${wholes === 1 ? '' : 's'}`
            : `Fraction strip showing ${safeNumA}/${safeDenA} across ${wholes} whole${wholes === 1 ? '' : 's'}`
        }
        className="h-auto w-full min-w-[460px] max-w-[576px] shrink-0"
      >
        {/* Top strip label */}
        <text
          x={barX - 10}
          y={topY + barH / 2 + 5}
          textAnchor="end"
          fontSize="15"
          fontWeight="900"
          fill="#92400e"
          className="tabular-nums"
        >
          {topLabel ?? `${safeNumA}/${safeDenA}`}
        </text>

        {/* Top strip unit parts */}
        {Array.from({ length: totalPartsA }, (_, idx) => {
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
              strokeWidth={1.35}
              role={onTopPartClick ? 'button' : undefined}
              tabIndex={onTopPartClick ? 0 : undefined}
              aria-label={
                onTopPartClick ? `Toggle top strip part ${idx + 1} of ${totalPartsA}` : undefined
              }
              aria-pressed={onTopPartClick ? shaded : undefined}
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

        {/* Bold borders per whole on Top strip */}
        {Array.from({ length: wholes }, (_, wIdx) => (
          <rect
            key={`top-whole-${wIdx}`}
            x={barX + wIdx * wholeW}
            y={topY}
            width={wholeW}
            height={barH}
            rx={3}
            fill="none"
            stroke="#1e293b"
            strokeWidth={2}
            pointerEvents="none"
          />
        ))}

        {/* Bottom strip */}
        {showBottom && bottom && (
          <>
            <text
              x={barX - 10}
              y={bottomY + barH / 2 + 5}
              textAnchor="end"
              fontSize="15"
              fontWeight="900"
              fill={bottomLabelFill}
              className="tabular-nums"
            >
              {bottomLabel ?? `${safeNumB}/${safeDenB}`}
            </text>

            {Array.from({ length: totalPartsB }, (_, idx) => {
              const shaded = idx < safeNumB;
              const x = barX + idx * partWB;
              return (
                <rect
                  key={`bot-${idx}`}
                  x={x}
                  y={bottomY}
                  width={partWB}
                  height={barH}
                  fill={shaded ? bottomFill : '#ffffff'}
                  stroke={bottomStroke}
                  strokeWidth={1.35}
                  role={onBottomPartClick ? 'button' : undefined}
                  tabIndex={onBottomPartClick ? 0 : undefined}
                  aria-label={
                    onBottomPartClick
                      ? `Toggle bottom strip part ${idx + 1} of ${totalPartsB}`
                      : undefined
                  }
                  aria-pressed={onBottomPartClick ? shaded : undefined}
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
              );
            })}

            {Array.from({ length: wholes }, (_, wIdx) => (
              <rect
                key={`bot-whole-${wIdx}`}
                x={barX + wIdx * wholeW}
                y={bottomY}
                width={wholeW}
                height={barH}
                rx={3}
                fill="none"
                stroke="#1e293b"
                strokeWidth={2}
                pointerEvents="none"
              />
            ))}
          </>
        )}

        {/* Vertical alignment dashed guide at Top fraction edge */}
        {showAlignmentLine && (
          <line
            x1={alignX}
            y1={topY - 8}
            x2={alignX}
            y2={showBottom ? bottomY + barH + 10 : topY + barH + 10}
            stroke="#0f766e"
            strokeWidth={2.2}
            strokeDasharray="5 3"
            pointerEvents="none"
          />
        )}

        {/* Whole-number markers (0, 1, 2, 3) */}
        {Array.from({ length: wholes + 1 }, (_, wIdx) => {
          const x = barX + wIdx * wholeW;
          const markerY = totalH - 18;
          return (
            <g key={`marker-${wIdx}`}>
              <line
                x1={x}
                y1={showBottom ? bottomY + barH + 2 : topY + barH + 2}
                x2={x}
                y2={markerY - 8}
                stroke="#94a3b8"
                strokeWidth={1.4}
              />
              <text
                x={x}
                y={totalH - 4}
                textAnchor="middle"
                fontSize="12"
                fontWeight="900"
                fill={wIdx === 0 ? '#475569' : '#065f46'}
                className="tabular-nums"
              >
                {wIdx === 1 ? '1 whole' : wIdx}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
