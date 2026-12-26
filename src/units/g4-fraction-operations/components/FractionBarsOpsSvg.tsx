import {
  formatMixedLike,
  type AddSubSolution,
  type MixedSolution,
  type WholeTimesSolution,
} from '../../../math/g4FractionOperations.ts';

function renderPartitionedBar(
  x: number,
  y: number,
  w: number,
  h: number,
  den: number,
  shaded: number,
  fill: string,
  stroke: string,
  crossedFromIndex?: number,
  crossedToIndex?: number,
  keyPrefix = 'bar'
) {
  const partW = w / den;
  return (
    <g key={keyPrefix}>
      {Array.from({ length: den }, (_, idx) => {
        const px = x + idx * partW;
        const isShaded = idx < shaded;
        const isCrossed =
          crossedFromIndex !== undefined &&
          crossedToIndex !== undefined &&
          idx >= crossedFromIndex &&
          idx < crossedToIndex;
        return (
          <g key={`${keyPrefix}-${idx}`}>
            <rect
              x={px}
              y={y}
              width={partW}
              height={h}
              fill={isCrossed ? '#ffe4e6' : isShaded ? fill : '#ffffff'}
              stroke={stroke}
              strokeWidth="1"
            />
            {isCrossed && (
              <line
                x1={px + 2}
                y1={y + h - 2}
                x2={px + partW - 2}
                y2={y + 2}
                stroke="#e11d48"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="4"
        fill="none"
        stroke="#1e293b"
        strokeWidth="1.5"
      />
    </g>
  );
}

export interface AddSubBarsProps {
  solution: AddSubSolution;
  showSecondOperand?: boolean;
  showResult?: boolean;
}

export function AddSubBarsSvg({
  solution,
  showSecondOperand = true,
  showResult = true,
}: AddSubBarsProps) {
  const { op, aNum, bNum, den, resultNum } = solution;
  const maxUnitsA = Math.max(1, Math.ceil(aNum / den));
  const maxUnitsB = Math.max(1, Math.ceil(bNum / den));
  const maxUnitsRes = Math.max(1, Math.ceil(resultNum / den));
  const colsNeeded = Math.max(maxUnitsA, op === 'add' ? maxUnitsB : 1, showResult ? maxUnitsRes : 1, 1);

  const svgW = 520;
  const labelX = 12;
  const barStartX = 96;
  const totalBarsW = 408;
  const unitBarGap = 8;
  const unitBarW = (totalBarsW - (colsNeeded - 1) * unitBarGap) / colsNeeded;
  const barH = 26;

  const row1Y = 26;
  const row2Y = row1Y + barH + 26;
  const rowResY = (op === 'add' && showSecondOperand ? row2Y : row1Y) + barH + 34;
  const svgH = rowResY + barH + 28;

  const renderMultiUnitRow = (
    totalPieces: number,
    y: number,
    fill: string,
    stroke: string,
    crossLastCount = 0,
    prefix = 'r'
  ) => {
    const unitCount = Math.max(1, Math.ceil(totalPieces / den));
    const keepCount = Math.max(0, totalPieces - crossLastCount);
    return (
      <g>
        {Array.from({ length: unitCount }, (_, uIdx) => {
          const piecesBefore = uIdx * den;
          const shadedInThis = Math.max(0, Math.min(den, totalPieces - piecesBefore));
          let crossFrom: number | undefined;
          let crossTo: number | undefined;
          if (crossLastCount > 0 && totalPieces > keepCount) {
            const localStart = Math.max(0, keepCount - piecesBefore);
            const localEnd = Math.min(den, totalPieces - piecesBefore);
            if (localEnd > localStart) {
              crossFrom = localStart;
              crossTo = localEnd;
            }
          }
          return renderPartitionedBar(
            barStartX + uIdx * (unitBarW + unitBarGap),
            y,
            unitBarW,
            barH,
            den,
            shadedInThis,
            fill,
            stroke,
            crossFrom,
            crossTo,
            `${prefix}-${uIdx}`
          );
        })}
      </g>
    );
  };

  return (
    <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="block h-auto w-full min-w-[460px] max-w-[540px] shrink-0 select-none rounded-2xl border border-[var(--border-warm)] bg-white p-2"
        role="img"
        aria-label={`Partitioned fraction bars for ${solution.equationLabel}`}
      >
      {/* Row 1: First fraction (with crossed-out pieces if subtraction & showSecondOperand) */}
      <text x={labelX} y={row1Y + 17} fontSize="13" fontWeight="800" fill="#1e293b">
        {aNum}/{den}
      </text>
      {op === 'sub' && showSecondOperand ? (
        <>
          <text x={barStartX} y={row1Y - 7} fontSize="10.5" fontWeight="700" fill="#9f1239">
            Start with {aNum}/{den}, cross out {bNum}/{den}
          </text>
          {renderMultiUnitRow(aNum, row1Y, '#cbd5e1', '#475569', bNum, 'sub-a')}
        </>
      ) : (
        <>
          <text x={barStartX} y={row1Y - 7} fontSize="10.5" fontWeight="700" fill="#475569">
            {aNum} {aNum === 1 ? 'piece' : 'pieces'} of 1/{den}
          </text>
          {renderMultiUnitRow(aNum, row1Y, '#cbd5e1', '#475569', 0, 'a')}
        </>
      )}

      {/* Row 2: Second fraction when adding */}
      {op === 'add' && showSecondOperand && (
        <g>
          <text x={labelX} y={row2Y + 17} fontSize="13" fontWeight="800" fill="#92400e">
            + {bNum}/{den}
          </text>
          <text x={barStartX} y={row2Y - 7} fontSize="10.5" fontWeight="700" fill="#92400e">
            Join {bNum} {bNum === 1 ? 'piece' : 'pieces'} of 1/{den}
          </text>
          {renderMultiUnitRow(bNum, row2Y, '#fde68a', '#d97706', 0, 'b')}
        </g>
      )}

      {/* Row 3: Result */}
      <g>
        <line
          x1={barStartX}
          y1={rowResY - 18}
          x2={barStartX + totalBarsW}
          y2={rowResY - 18}
          stroke="#cbd5e1"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        {showResult ? (
          <>
            <text x={labelX} y={rowResY + 17} fontSize="13" fontWeight="900" fill="#065f46">
              = {solution.formattedLike}
            </text>
            <text x={barStartX} y={rowResY - 5} fontSize="10.5" fontWeight="800" fill="#065f46">
              Total: {resultNum}/{den}
              {resultNum >= den ? ` = ${solution.formattedLike}` : ''}
            </text>
            {renderMultiUnitRow(resultNum, rowResY, '#a7f3d0', '#059669', 0, 'res')}
          </>
        ) : (
          <>
            <text x={labelX} y={rowResY + 17} fontSize="13" fontWeight="900" fill="#065f46">
              = ?
            </text>
            <text x={barStartX} y={rowResY - 5} fontSize="10.5" fontWeight="800" fill="#065f46">
              Result: ?
            </text>
            <rect
              x={barStartX}
              y={rowResY}
              width={220}
              height={barH}
              rx="6"
              fill="#ecfdf5"
              stroke="#10b981"
              strokeWidth="1.6"
              strokeDasharray="5 3"
            />
            <text
              x={barStartX + 110}
              y={rowResY + 17}
              textAnchor="middle"
              fontSize="13"
              fontWeight="900"
              fill="#065f46"
            >
              ?
            </text>
          </>
        )}
      </g>
    </svg>
    </div>
  );
}

export interface MixedBarsProps {
  solution: MixedSolution;
  showBorrow?: boolean;
  showRegroup?: boolean;
  showSecondOperand?: boolean;
  showResult?: boolean;
}

export function MixedBarsSvg({
  solution,
  showBorrow = true,
  showRegroup = true,
  showSecondOperand = true,
  showResult = true,
}: MixedBarsProps) {
  const { op, a, b, den, needsBorrow, aAfterBorrow, needsRegroup, resultLike } = solution;

  const maxWholes = Math.max(a.whole, b.whole, resultLike.whole);
  const labelX = 12;
  const startX = 96;
  const barH = 26;
  const wholeW = maxWholes <= 5 ? 38 : maxWholes <= 8 ? 30 : 26;
  const wholeGap = maxWholes <= 8 ? 5 : 4;
  const fracW = maxWholes <= 5 ? 148 : 132;
  const splitW = Math.min(130, Math.round(fracW * 0.85));

  const row1Y = 28;
  const showBorrowBanner = op === 'sub' && needsBorrow && showBorrow;
  const awaitingBorrow = op === 'sub' && needsBorrow && !showBorrow;

  const rowWidth = (w: number, hasNum: boolean, isBorrow: boolean) => {
    const effW = isBorrow ? Math.max(0, w - 1) : w;
    const wSpan = effW * (wholeW + wholeGap) + (effW > 0 ? 4 : 0);
    if (isBorrow) {
      return wSpan + splitW + (hasNum ? 6 + Math.min(132, fracW) : 0);
    }
    return wSpan + fracW;
  };
  const maxContentW = Math.max(
    rowWidth(a.whole, a.num > 0, showBorrowBanner),
    rowWidth(b.whole, b.num > 0, false),
    rowWidth(resultLike.whole, resultLike.num > 0, false)
  );
  const svgW = Math.max(580, startX + maxContentW + 18);

  const renderWholeRow = (
    wholes: number,
    num: number,
    y: number,
    fill: string,
    stroke: string,
    options?: {
      borrowSplitLast?: boolean;
      borrowPendingLast?: boolean;
      crossedWholes?: number;
      crossedFracPieces?: number;
      prefix?: string;
    }
  ) => {
    const elements = [];
    const prefix = options?.prefix ?? 'mx';
    const borrowSplitLast = options?.borrowSplitLast ?? false;
    const borrowPendingLast = options?.borrowPendingLast ?? false;
    const crossedWholes = options?.crossedWholes ?? 0;
    const crossedFrac = options?.crossedFracPieces ?? 0;

    // Render whole blocks (or borrowed split bar)
    const effectiveWholes = borrowSplitLast ? Math.max(0, wholes - 1) : wholes;
    for (let i = 0; i < effectiveWholes; i++) {
      const bx = startX + i * (wholeW + wholeGap);
      const isBorrowPending = borrowPendingLast && i === effectiveWholes - 1;
      const isCrossedWhole =
        !isBorrowPending && crossedWholes > 0 && i >= effectiveWholes - crossedWholes;
      elements.push(
        <g key={`${prefix}-w-${i}`}>
          <rect
            x={bx}
            y={y}
            width={wholeW}
            height={barH}
            rx="4"
            fill={isBorrowPending ? '#eef2ff' : isCrossedWhole ? '#ffe4e6' : fill}
            stroke={isBorrowPending ? '#4f46e5' : isCrossedWhole ? '#e11d48' : stroke}
            strokeWidth={isBorrowPending ? '1.6' : '1.4'}
            strokeDasharray={isBorrowPending ? '4 3' : undefined}
          />
          <text
            x={bx + wholeW / 2}
            y={y + 17}
            textAnchor="middle"
            fontSize="12"
            fontWeight="900"
            fill={isBorrowPending ? '#312e81' : isCrossedWhole ? '#9f1239' : '#0f172a'}
          >
            1
          </text>
          {isCrossedWhole && (
            <line
              x1={bx + 5}
              y1={y + barH - 4}
              x2={bx + wholeW - 5}
              y2={y + 4}
              stroke="#e11d48"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </g>
      );
    }

    let nextX = startX + effectiveWholes * (wholeW + wholeGap) + (effectiveWholes > 0 ? 4 : 0);

    if (borrowSplitLast) {
      // Render 1 borrowed whole split into den/den in indigo
      const keepFromBorrow = Math.max(0, den - Math.max(0, crossedFrac - num));
      const crossInBorrowFrom = keepFromBorrow < den ? keepFromBorrow : undefined;
      const crossInBorrowTo = keepFromBorrow < den ? den : undefined;
      elements.push(
        renderPartitionedBar(
          nextX,
          y,
          splitW,
          barH,
          den,
          den,
          '#e0e7ff',
          '#4f46e5',
          crossInBorrowFrom,
          crossInBorrowTo,
          `${prefix}-borrow`
        )
      );
      nextX += splitW + 6;
    }

    // Fractional bar
    if (num > 0 || !borrowSplitLast) {
      const shownFracW = borrowSplitLast ? 132 : fracW;
      const crossFrom =
        crossedFrac > 0 ? Math.max(0, num - crossedFrac) : undefined;
      const crossTo = crossedFrac > 0 && num > 0 ? num : undefined;
      elements.push(
        renderPartitionedBar(
          nextX,
          y,
          shownFracW,
          barH,
          den,
          num,
          fill,
          stroke,
          crossFrom,
          crossTo,
          `${prefix}-frac`
        )
      );
    }

    return <g>{elements}</g>;
  };

  const row2Y = row1Y + barH + (showBorrowBanner ? 34 : awaitingBorrow ? 42 : 28);
  const rowResY =
    (op === 'add' && showSecondOperand ? row2Y : row1Y) +
    barH +
    (awaitingBorrow ? 56 : 38);
  const svgH = rowResY + barH + 26;

  const borrowBlockCenterX =
    startX + Math.max(0, a.whole - 1) * (wholeW + wholeGap) + wholeW / 2;
  const borrowPillW = 124;
  const borrowPillX = Math.max(
    startX,
    Math.min(svgW - 14 - borrowPillW, borrowBlockCenterX - borrowPillW / 2)
  );
  const borrowPillY = row1Y + barH + 7;

  return (
    <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="block h-auto w-full min-w-[480px] max-w-[540px] shrink-0 select-none rounded-2xl border border-[var(--border-warm)] bg-white p-2"
        role="img"
        aria-label={`Mixed number fraction bars for ${solution.equationLabel}`}
      >
      {/* Row 1: Operand A */}
      <text x={labelX} y={row1Y + 17} fontSize="13" fontWeight="900" fill="#1e293b">
        {solution.aLabel}
      </text>
      {op === 'sub' ? (
        <>
          <text
            x={startX}
            y={row1Y - 8}
            fontSize="10.5"
            fontWeight="800"
            fill={showBorrowBanner || awaitingBorrow ? '#3730a3' : '#475569'}
          >
            {showBorrowBanner
              ? `Borrowed 1 whole (${den}/${den}) → ${aAfterBorrow.whole} ${aAfterBorrow.num}/${den}${showSecondOperand ? ` · Cross out ${solution.bLabel}` : ''}`
              : awaitingBorrow
                ? `Need to subtract ${solution.bLabel}: regroup 1 whole → ?/${den} first`
                : `Start with ${solution.aLabel}${showSecondOperand ? ` · Cross out ${solution.bLabel}` : ''}`}
          </text>
          {renderWholeRow(a.whole, a.num, row1Y, '#cbd5e1', '#475569', {
            borrowSplitLast: showBorrowBanner,
            borrowPendingLast: awaitingBorrow,
            crossedWholes: awaitingBorrow ? 0 : showSecondOperand ? b.whole : 0,
            crossedFracPieces: awaitingBorrow ? 0 : showSecondOperand ? b.num : 0,
            prefix: 'sub-a',
          })}
          {awaitingBorrow && a.whole > 0 && (
            <g pointerEvents="none">
              <line
                x1={borrowBlockCenterX}
                y1={row1Y + barH}
                x2={borrowBlockCenterX}
                y2={borrowPillY}
                stroke="#4f46e5"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />
              <rect
                x={borrowPillX}
                y={borrowPillY}
                width={borrowPillW}
                height={20}
                rx="6"
                fill="#eef2ff"
                stroke="#4f46e5"
                strokeWidth="1.4"
                strokeDasharray="4 2"
              />
              <text
                x={borrowPillX + borrowPillW / 2}
                y={borrowPillY + 13.5}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="800"
                fill="#312e81"
              >
                1 whole → ?/{den}
              </text>
            </g>
          )}
        </>
      ) : (
        <>
          <text x={startX} y={row1Y - 8} fontSize="10.5" fontWeight="700" fill="#475569">
            {a.whole} {a.whole === 1 ? 'whole' : 'wholes'} + {a.num}/{den}
          </text>
          {renderWholeRow(a.whole, a.num, row1Y, '#cbd5e1', '#475569', {
            prefix: 'add-a',
          })}
        </>
      )}

      {/* Row 2 for Addition */}
      {op === 'add' && showSecondOperand && (
        <g>
          <text x={labelX} y={row2Y + 17} fontSize="13" fontWeight="900" fill="#92400e">
            + {solution.bLabel}
          </text>
          <text x={startX} y={row2Y - 8} fontSize="10.5" fontWeight="700" fill="#92400e">
            {b.whole} {b.whole === 1 ? 'whole' : 'wholes'} + {b.num}/{den}
            {needsRegroup && showRegroup
              ? ` · Regroup ${den}/${den} → +1 whole!`
              : ''}
          </text>
          {renderWholeRow(b.whole, b.num, row2Y, '#fde68a', '#d97706', {
            prefix: 'add-b',
          })}
        </g>
      )}

      {/* Result Row */}
      <g>
        <line
          x1={startX}
          y1={rowResY - 20}
          x2={svgW - 16}
          y2={rowResY - 20}
          stroke="#cbd5e1"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        {showResult ? (
          <>
            <text x={labelX} y={rowResY + 17} fontSize="13" fontWeight="900" fill="#065f46">
              = {formatMixedLike(resultLike)}
            </text>
            <text x={startX} y={rowResY - 6} fontSize="10.5" fontWeight="800" fill="#065f46">
              Result: {formatMixedLike(resultLike)}
              {solution.formattedSimplified !== solution.formattedLike
                ? ` (simplifies to ${solution.formattedSimplified})`
                : ''}
            </text>
            {renderWholeRow(resultLike.whole, resultLike.num, rowResY, '#a7f3d0', '#059669', {
              prefix: 'res',
            })}
          </>
        ) : (
          <>
            <text x={labelX} y={rowResY + 17} fontSize="13" fontWeight="900" fill="#065f46">
              = ?
            </text>
            <text x={startX} y={rowResY - 6} fontSize="10.5" fontWeight="800" fill="#065f46">
              Result: ?
            </text>
            <rect
              x={startX}
              y={rowResY}
              width={200}
              height={barH}
              rx="6"
              fill="#ecfdf5"
              stroke="#10b981"
              strokeWidth="1.6"
              strokeDasharray="5 3"
            />
            <text
              x={startX + 100}
              y={rowResY + 17}
              textAnchor="middle"
              fontSize="13"
              fontWeight="900"
              fill="#065f46"
            >
              ?
            </text>
          </>
        )}
      </g>
    </svg>
    </div>
  );
}

export interface WholeTimesBarsProps {
  solution: WholeTimesSolution;
  revealedCopies?: number;
  showResult?: boolean;
}

export function WholeTimesBarsSvg({
  solution,
  revealedCopies,
  showResult = true,
}: WholeTimesBarsProps) {
  const { k, num, den, totalNum } = solution;
  const shownCopies = Math.max(1, Math.min(k, revealedCopies ?? k));

  const svgW = 560;
  const labelX = 12;
  const barX = 96;
  const barW = 240;
  const barH = 18;
  const barGap = 6;

  const stackTopY = 22;
  const stackBottomY = stackTopY + shownCopies * (barH + barGap);

  // Number line below stacked bars
  const maxWhole = Math.max(1, Math.ceil(totalNum / den));
  const nlY = stackBottomY + 46;
  const nlX0 = 48;
  const nlX1 = 500;
  const nlW = nlX1 - nlX0;
  const totalTicks = maxWhole * den;
  const stepX = nlW / totalTicks;
  const showPerHopLabel = num * stepX >= 30;

  const svgH = nlY + 44;

  return (
    <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="block h-auto w-full min-w-[480px] max-w-[540px] shrink-0 select-none rounded-2xl border border-[var(--border-warm)] bg-white p-2"
        role="img"
        aria-label={`Stacked fraction bars and number line hops for ${solution.equationLabel}`}
      >
      <text x={barX} y={14} fontSize="11" fontWeight="800" fill="#3730a3">
        {shownCopies} {shownCopies === 1 ? 'copy' : 'copies'} of {num}/{den}
      </text>

      {Array.from({ length: shownCopies }, (_, idx) => {
        const y = stackTopY + idx * (barH + barGap);
        return (
          <g key={`copy-${idx}`}>
            <text x={labelX} y={y + 13} fontSize="11" fontWeight="800" fill="#475569">
              Copy {idx + 1}: {num}/{den}
            </text>
            {renderPartitionedBar(barX, y, barW, barH, den, num, '#c7d2fe', '#4f46e5', undefined, undefined, `wt-${idx}`)}
          </g>
        );
      })}

      {/* Summary badge beside stacked bars */}
      {showResult && (
        <g>
          <rect
            x={barX + barW + 16}
            y={stackTopY}
            width={172}
            height={Math.max(46, shownCopies * (barH + barGap) - barGap)}
            rx="10"
            fill="#d1fae5"
            stroke="#10b981"
            strokeWidth="1.5"
          />
          <text
            x={barX + barW + 102}
            y={stackTopY + Math.max(46, shownCopies * (barH + barGap) - barGap) / 2 - 4}
            textAnchor="middle"
            fontSize="12"
            fontWeight="900"
            fill="#065f46"
          >
            {k} × {num}/{den} = {totalNum}/{den}
          </text>
          <text
            x={barX + barW + 102}
            y={stackTopY + Math.max(46, shownCopies * (barH + barGap) - barGap) / 2 + 13}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="800"
            fill="#047857"
          >
            = {solution.formattedLike}
            {solution.formattedSimplified !== solution.formattedLike
              ? ` (${solution.formattedSimplified})`
              : ''}
          </text>
        </g>
      )}

      {/* Number Line */}
      <line x1={nlX0} y1={nlY} x2={nlX1} y2={nlY} stroke="#334155" strokeWidth="2" />

      {Array.from({ length: totalTicks + 1 }, (_, tIdx) => {
        const tx = nlX0 + tIdx * stepX;
        const isWhole = tIdx % den === 0;
        const wholeNum = tIdx / den;
        return (
          <g key={`tick-${tIdx}`}>
            <line
              x1={tx}
              y1={isWhole ? nlY - 8 : nlY - 4}
              x2={tx}
              y2={isWhole ? nlY + 8 : nlY + 4}
              stroke={isWhole ? '#0f172a' : '#94a3b8'}
              strokeWidth={isWhole ? '2' : '1'}
            />
            {isWhole && (
              <text x={tx} y={nlY + 23} textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0f172a">
                {wholeNum}
              </text>
            )}
          </g>
        );
      })}

      {/* Number line hops */}
      {!showPerHopLabel && (
        <text x={nlX0} y={nlY - 34} fontSize="11" fontWeight="800" fill="#3730a3">
          {shownCopies} hops of +{num}/{den}
        </text>
      )}
      {Array.from({ length: shownCopies }, (_, hIdx) => {
        const xStart = nlX0 + hIdx * num * stepX;
        const xEnd = nlX0 + (hIdx + 1) * num * stepX;
        const xMid = (xStart + xEnd) / 2;
        const arcPeakY = nlY - 30;
        return (
          <g key={`hop-${hIdx}`}>
            <path
              d={`M ${xStart} ${nlY - 3} Q ${xMid} ${arcPeakY} ${xEnd} ${nlY - 3}`}
              fill="none"
              stroke="#4f46e5"
              strokeWidth="2"
            />
            <circle cx={xEnd} cy={nlY} r="3.5" fill="#4f46e5" />
            {showPerHopLabel && (
              <text
                x={xMid}
                y={arcPeakY + 8}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="800"
                fill="#3730a3"
              >
                +{num}/{den}
              </text>
            )}
          </g>
        );
      })}

      {showResult && (
        <g>
          <circle
            cx={nlX0 + totalNum * stepX}
            cy={nlY}
            r="5.5"
            fill="#10b981"
            stroke="#065f46"
            strokeWidth="1.5"
          />
          <text
            x={nlX0 + totalNum * stepX}
            y={nlY + 36}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="900"
            fill="#065f46"
          >
            {totalNum}/{den} ({solution.formattedLike})
          </text>
        </g>
      )}
    </svg>
    </div>
  );
}
