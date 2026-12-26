import { useId, type ReactElement } from 'react';
import type { WarmUpVisual, WodbItem } from '../../math/warmUp.ts';

interface WarmUpVisualBoardProps {
  visual?: WarmUpVisual;
  wodbItems?: readonly [WodbItem, WodbItem, WodbItem, WodbItem];
  revealed: boolean;
}

const FRACTION_TONE_COLORS: Record<
  'amber' | 'indigo' | 'teal' | 'rose',
  { fill: string; secondaryFill: string; stroke: string; badge: string }
> = {
  amber: { fill: '#FDE68A', secondaryFill: '#99F6E4', stroke: '#B45309', badge: 'role-amber' },
  indigo: { fill: '#C7D2FE', secondaryFill: '#FDE68A', stroke: '#4338CA', badge: 'role-indigo' },
  teal: { fill: '#99F6E4', secondaryFill: '#C7D2FE', stroke: '#0F766E', badge: 'role-emerald' },
  rose: { fill: '#FECDD3', secondaryFill: '#FDE68A', stroke: '#BE123C', badge: 'role-rose' },
};

function RenderArrayVisual({
  rows,
  cols,
  splitCol,
  caption,
}: Extract<WarmUpVisual, { kind: 'array' }>) {
  const uid = useId().replace(/:/g, '');
  const leftPatId = `wu-arr-l-${uid}`;
  const rightPatId = `wu-arr-r-${uid}`;
  const cell = 28;
  const gap = 4;
  const pad = 16;
  const splitExtra = splitCol && splitCol > 0 && splitCol < cols ? 10 : 0;
  const width = pad * 2 + cols * (cell + gap) - gap + splitExtra;
  const height = pad * 2 + rows * (cell + gap) - gap;

  const rects: ReactElement[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const inRightSplit = splitCol !== undefined && c >= splitCol;
      const x = pad + c * (cell + gap) + (inRightSplit ? splitExtra : 0);
      const y = pad + r * (cell + gap);
      const fill = splitCol !== undefined ? (inRightSplit ? `url(#${rightPatId})` : `url(#${leftPatId})`) : '#EEF2F6';
      const stroke = splitCol !== undefined ? (inRightSplit ? '#0F766E' : '#B45309') : '#64748B';
      rects.push(
        <rect
          key={`${r}-${c}`}
          x={x}
          y={y}
          width={cell}
          height={cell}
          rx={5}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.75}
          strokeDasharray={inRightSplit ? '3 2' : undefined}
        />
      );
    }
  }

  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={caption ?? `${rows} by ${cols} array`}
          className="mx-auto block h-auto max-h-60 w-full max-w-md"
        >
          <defs>
            <pattern id={leftPatId} width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M0 0 H6 V6 H0 Z" fill="#FEF3C7" />
              <circle cx="3" cy="3" r="1.1" fill="#B45309" opacity="0.45" />
            </pattern>
            <pattern id={rightPatId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0 H6 V6 H0 Z" fill="#CCFBF1" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#0F766E" strokeWidth="1.5" opacity="0.4" />
            </pattern>
          </defs>
          {rects}
        </svg>
      </div>
      {caption && (
        <p className="text-center text-xs font-extrabold text-[var(--ink-muted)] sm:text-sm">{caption}</p>
      )}
    </div>
  );
}

function RenderNumberLineVisual({
  min,
  max,
  stepLabel,
  markers,
}: Extract<WarmUpVisual, { kind: 'number-line' }>) {
  const span = max - min || 1;
  const xStart = 44;
  const xEnd = 516;
  const lineW = xEnd - xStart;
  const yAxis = 52;

  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
      <svg
        viewBox="0 0 560 108"
        role="img"
        aria-label={stepLabel ?? `Number line from ${min} to ${max}`}
        className="h-auto w-full max-w-2xl"
      >
        <line x1={xStart - 14} y1={yAxis} x2={xEnd + 14} y2={yAxis} stroke="#1E293B" strokeWidth={3} strokeLinecap="round" />
        <polygon points={`${xStart - 18},${yAxis} ${xStart - 8},${yAxis - 6} ${xStart - 8},${yAxis + 6}`} fill="#1E293B" />
        <polygon points={`${xEnd + 18},${yAxis} ${xEnd + 8},${yAxis - 6} ${xEnd + 8},${yAxis + 6}`} fill="#1E293B" />
        {markers.map((m, idx) => {
          const ratio = Math.max(0, Math.min(1, (m.pos - min) / span));
          const x = Math.round(xStart + ratio * lineW);
          const labelY = idx % 2 === 0 ? yAxis + 26 : yAxis - 18;
          return (
            <g key={`${m.pos}-${idx}`}>
              <line
                x1={x}
                y1={yAxis - 10}
                x2={x}
                y2={yAxis + 10}
                stroke={m.highlight ? '#0F766E' : '#475569'}
                strokeWidth={m.highlight ? 3 : 2}
              />
              {m.highlight && <circle cx={x} cy={yAxis} r={6.5} fill="#14B8A6" stroke="#0F766E" strokeWidth={2} />}
              {m.label && (
                <text
                  x={x}
                  y={labelY}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight={m.highlight ? '800' : '700'}
                  fill={m.highlight ? '#0F766E' : '#1E293B'}
                >
                  {m.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {stepLabel && (
        <p className="text-center text-xs font-extrabold text-[var(--ink-muted)] sm:text-sm">{stepLabel}</p>
      )}
    </div>
  );
}

function RenderFractionBarsVisual({
  bars,
  revealed,
}: Extract<WarmUpVisual, { kind: 'fraction-bars' }> & { revealed: boolean }) {
  const uid = useId().replace(/:/g, '');
  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
      {bars.map((bar, idx) => {
        const colors = FRACTION_TONE_COLORS[bar.tone];
        const primaryPatId = `wu-fb-p-${uid}-${idx}`;
        const secondaryPatId = `wu-fb-s-${uid}-${idx}`;
        const safeDen = Math.max(1, bar.den);
        const safeNum = Math.max(0, bar.num);
        const totalUnits = Math.ceil(Math.max(safeDen, safeNum) / safeDen);
        const totalCells = totalUnits * safeDen;
        const hideShading = Boolean(bar.hideCountBeforeReveal && !revealed);
        const totalW = 360;
        const partW = totalW / totalCells;
        const ariaLabel = hideShading
          ? `${bar.label}: ${totalCells} equal parts (reveal to show shaded amount)`
          : `${bar.label}: ${safeNum} of ${safeDen} parts shaded`;

        return (
          <div key={`${bar.label}-${idx}`} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <span
              className={`inline-flex min-w-[7.5rem] shrink-0 items-center justify-center rounded-xl border px-2.5 py-1 text-xs font-black tabular-nums sm:text-sm ${colors.badge}`}
            >
              {bar.label}
            </span>
            <svg viewBox="0 0 364 34" role="img" aria-label={ariaLabel} className="h-auto w-full max-w-lg">
              <defs>
                <pattern id={primaryPatId} width="6" height="6" patternUnits="userSpaceOnUse">
                  <path d="M0 0 H6 V6 H0 Z" fill={colors.fill} />
                  <circle cx="3" cy="3" r="0.9" fill={colors.stroke} opacity="0.35" />
                </pattern>
                <pattern id={secondaryPatId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <path d="M0 0 H6 V6 H0 Z" fill={colors.secondaryFill} />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#0F766E" strokeWidth="1.5" opacity="0.4" />
                </pattern>
              </defs>
              {Array.from({ length: totalCells }, (_, i) => {
                const isShaded = !hideShading && i < safeNum;
                const isSplitSecond =
                  isShaded && bar.splitAt !== undefined && i >= bar.splitAt;
                return (
                  <rect
                    key={i}
                    x={2 + i * partW}
                    y={2}
                    width={Math.max(2, partW - 2)}
                    height={30}
                    rx={4}
                    fill={
                      isShaded
                        ? isSplitSecond
                          ? `url(#${secondaryPatId})`
                          : `url(#${primaryPatId})`
                        : '#FFFFFF'
                    }
                    stroke={colors.stroke}
                    strokeWidth={2}
                    strokeDasharray={hideShading ? '4 3' : undefined}
                  />
                );
              })}
              {totalUnits > 1 &&
                Array.from({ length: totalUnits - 1 }, (_, uIdx) => {
                  const dividerX = 2 + (uIdx + 1) * safeDen * partW - 1;
                  return (
                    <line
                      key={`unit-${uIdx}`}
                      x1={dividerX}
                      y1={0}
                      x2={dividerX}
                      y2={34}
                      stroke="#1E293B"
                      strokeWidth={3}
                    />
                  );
                })}
            </svg>
          </div>
        );
      })}
    </div>
  );
}

function buildGridSquares(firstCount: number, secondCount = 0, primaryFill = '#FDE68A', secondaryFill = '#99F6E4') {
  const cell = 18;
  const pad = 10;
  const firstLimit = Math.max(0, Math.min(100, firstCount));
  const secondLimit = Math.max(firstLimit, Math.min(100, firstLimit + Math.max(0, secondCount)));

  const cells: ReactElement[] = [];
  for (let col = 0; col < 10; col += 1) {
    for (let row = 0; row < 10; row += 1) {
      const idx = col * 10 + row;
      let fill = '#FFFFFF';
      if (idx < firstLimit) {
        fill = primaryFill;
      } else if (idx < secondLimit) {
        fill = secondaryFill;
      }
      cells.push(
        <rect
          key={idx}
          x={pad + col * cell}
          y={pad + row * cell}
          width={cell}
          height={cell}
          fill={fill}
          stroke="#94A3B8"
          strokeWidth={1}
        />
      );
    }
  }
  return { cells, size: pad * 2 + cell * 10, pad, gridPx: cell * 10 };
}

function RenderDecimalGridVisual({
  shadedHundredths,
  secondaryHundredths,
  mode = 'combine',
  caption,
}: Extract<WarmUpVisual, { kind: 'decimal-grid' }>) {
  const uid = useId().replace(/:/g, '');
  const primaryPatId = `wu-dg-p-${uid}`;
  const secondaryPatId = `wu-dg-s-${uid}`;
  const renderDefs = () => (
    <defs>
      <pattern id={primaryPatId} width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0 H6 V6 H0 Z" fill="#FDE68A" />
        <circle cx="3" cy="3" r="0.9" fill="#B45309" opacity="0.4" />
      </pattern>
      <pattern id={secondaryPatId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0 H6 V6 H0 Z" fill="#99F6E4" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#0F766E" strokeWidth="1.4" opacity="0.4" />
      </pattern>
    </defs>
  );

  if (mode === 'compare' && secondaryHundredths !== undefined) {
    const left = buildGridSquares(shadedHundredths, 0, `url(#${primaryPatId})`);
    const right = buildGridSquares(secondaryHundredths, 0, `url(#${secondaryPatId})`);
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <svg
            viewBox={`0 0 ${left.size} ${left.size}`}
            role="img"
            aria-label={`First 10 by 10 grid with ${shadedHundredths} shaded squares`}
            className="h-auto w-40 sm:w-48"
          >
            {renderDefs()}
            {left.cells}
            <rect x={left.pad} y={left.pad} width={left.gridPx} height={left.gridPx} fill="none" stroke="#B45309" strokeWidth={2.5} />
          </svg>
          <svg
            viewBox={`0 0 ${right.size} ${right.size}`}
            role="img"
            aria-label={`Second 10 by 10 grid with ${secondaryHundredths} shaded squares`}
            className="h-auto w-40 sm:w-48"
          >
            <defs>
              <pattern id={`${secondaryPatId}-cmp`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <path d="M0 0 H6 V6 H0 Z" fill="#99F6E4" />
                <line x1="0" y1="0" x2="0" y2="6" stroke="#0F766E" strokeWidth="1.4" opacity="0.4" />
              </pattern>
            </defs>
            {buildGridSquares(secondaryHundredths, 0, `url(#${secondaryPatId}-cmp)`).cells}
            <rect x={right.pad} y={right.pad} width={right.gridPx} height={right.gridPx} fill="none" stroke="#0F766E" strokeWidth={2.5} strokeDasharray="5 3" />
          </svg>
        </div>
        {caption && (
          <p className="text-center text-xs font-extrabold text-[var(--ink-muted)] sm:text-sm">{caption}</p>
        )}
      </div>
    );
  }

  const combined = buildGridSquares(
    shadedHundredths,
    secondaryHundredths ?? 0,
    `url(#${primaryPatId})`,
    `url(#${secondaryPatId})`
  );
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
      <svg
        viewBox={`0 0 ${combined.size} ${combined.size}`}
        role="img"
        aria-label={caption ?? `10 by 10 hundredths grid with ${shadedHundredths} shaded squares`}
        className="h-auto w-48 sm:w-56"
      >
        {renderDefs()}
        {combined.cells}
        <rect x={combined.pad} y={combined.pad} width={combined.gridPx} height={combined.gridPx} fill="none" stroke="#1E293B" strokeWidth={2.5} />
      </svg>
      {caption && (
        <p className="text-center text-xs font-extrabold text-[var(--ink-muted)] sm:text-sm">{caption}</p>
      )}
    </div>
  );
}

function RenderPrismDimsVisual({ l, w, h, unit }: Extract<WarmUpVisual, { kind: 'prism-dims' }>) {
  const uid = useId().replace(/:/g, '');
  const sideHatchId = `wu-prism-side-${uid}`;
  return (
    <div className="flex flex-col items-center rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
      <svg
        viewBox="0 0 320 190"
        role="img"
        aria-label={`Rectangular prism measuring ${l} ${unit} by ${w} ${unit} by ${h} ${unit}`}
        className="h-auto w-full max-w-xs"
      >
        <defs>
          <pattern id={sideHatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0 H6 V6 H0 Z" fill="#99F6E4" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#0F766E" strokeWidth="1.4" opacity="0.38" />
          </pattern>
        </defs>
        {/* Top face */}
        <polygon points="60,55 180,55 230,25 110,25" fill="#FFFFFF" stroke="#0F766E" strokeWidth={2.2} />
        {/* Front face */}
        <polygon points="60,55 180,55 180,145 60,145" fill="#CCFBF1" stroke="#0F766E" strokeWidth={2.2} />
        {/* Side face */}
        <polygon points="180,55 230,25 230,115 180,145" fill={`url(#${sideHatchId})`} stroke="#0F766E" strokeWidth={2.2} />

        {/* Dimension labels */}
        <text x="120" y="168" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1E293B">
          {l} {unit}
        </text>
        <text x="232" y="142" textAnchor="start" fontSize="15" fontWeight="800" fill="#92400E">
          {w} {unit}
        </text>
        <text x="48" y="104" textAnchor="end" fontSize="15" fontWeight="800" fill="#3730A3">
          {h} {unit}
        </text>
      </svg>
    </div>
  );
}

function RenderCoordinateMiniVisual({ points }: Extract<WarmUpVisual, { kind: 'coordinate-mini' }>) {
  const padL = 36;
  const padT = 18;
  const step = 20;
  const gridMax = 10;
  const gridPx = gridMax * step;
  const vbW = 280;
  const vbH = 245;

  type Box = { left: number; top: number; right: number; bottom: number };
  const makeBox = (x: number, y: number, txt: string, fs: number, anchor: 'start' | 'middle' | 'end'): Box => {
    const w = Math.max(1, txt.length) * fs * 0.62;
    const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    return { left, right: left + w, top: y - fs * 0.9, bottom: y + fs * 0.25 };
  };
  const overlaps = (a: Box, b: Box, pad = 3): boolean =>
    a.left < b.right + pad && a.right + pad > b.left && a.top < b.bottom + pad && a.bottom + pad > b.top;
  const inBounds = (b: Box): boolean =>
    b.left >= 2 && b.right <= vbW - 2 && b.top >= 2 && b.bottom <= vbH - 2;

  const occupied: Box[] = [];
  for (let i = 0; i <= gridMax; i += 2) {
    occupied.push(makeBox(padL + i * step, padT + gridPx + 16, String(i), 11, 'middle'));
    occupied.push(makeBox(padL - 8, padT + (gridMax - i) * step + 4, String(i), 11, 'end'));
  }

  const placedLabels = points.map((pt) => {
    const cx = padL + pt.x * step;
    const cy = padT + (gridMax - pt.y) * step;
    const candidates: Array<{ dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = [
      { dx: 0, dy: pt.y >= 8 ? 18 : -10, anchor: 'middle' },
      { dx: 8, dy: -8, anchor: 'start' },
      { dx: -8, dy: -8, anchor: 'end' },
      { dx: 8, dy: 16, anchor: 'start' },
      { dx: -8, dy: 16, anchor: 'end' },
      { dx: 0, dy: -26, anchor: 'middle' },
      { dx: 0, dy: 34, anchor: 'middle' },
      { dx: 8, dy: -26, anchor: 'start' },
      { dx: -8, dy: -26, anchor: 'end' },
      { dx: 8, dy: 34, anchor: 'start' },
      { dx: -8, dy: 34, anchor: 'end' },
      { dx: 0, dy: -40, anchor: 'middle' },
      { dx: 0, dy: 48, anchor: 'middle' },
    ];
    for (const c of candidates) {
      const lx = Math.min(266, Math.max(14, cx + c.dx));
      const ly = cy + c.dy;
      const box = makeBox(lx, ly, pt.label, 12, c.anchor);
      if (inBounds(box) && !occupied.some((o) => overlaps(box, o))) {
        occupied.push(box);
        return { x: lx, y: ly, anchor: c.anchor };
      }
    }
    const fx = Math.min(242, Math.max(46, cx));
    const fy = cy + (pt.y >= 8 ? 18 : -10);
    occupied.push(makeBox(fx, fy, pt.label, 12, 'middle'));
    return { x: fx, y: fy, anchor: 'middle' as const };
  });

  return (
    <div className="flex flex-col items-center rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        role="img"
        aria-label={`Coordinate grid showing ${points.map((p) => p.label).join(', ')}`}
        className="h-auto w-full max-w-[18rem]"
      >
        {Array.from({ length: gridMax + 1 }, (_, i) => {
          const x = padL + i * step;
          const y = padT + (gridMax - i) * step;
          return (
            <g key={i}>
              <line x1={x} y1={padT} x2={x} y2={padT + gridPx} stroke="#CBD5E1" strokeWidth={1} />
              <line x1={padL} y1={y} x2={padL + gridPx} y2={y} stroke="#CBD5E1" strokeWidth={1} />
              {i % 2 === 0 && (
                <>
                  <text x={x} y={padT + gridPx + 16} textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                    {i}
                  </text>
                  <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fontWeight="700" fill="#475569">
                    {i}
                  </text>
                </>
              )}
            </g>
          );
        })}
        <line x1={padL} y1={padT + gridPx} x2={padL + gridPx + 8} y2={padT + gridPx} stroke="#1E293B" strokeWidth={2.5} />
        <line x1={padL} y1={padT + gridPx} x2={padL} y2={padT - 8} stroke="#1E293B" strokeWidth={2.5} />

        {points.map((pt, idx) => {
          const cx = padL + pt.x * step;
          const cy = padT + (gridMax - pt.y) * step;
          const lp = placedLabels[idx];
          return (
            <g key={`${pt.label}-${idx}`}>
              <circle cx={cx} cy={cy} r={5.5} fill="#0F766E" stroke="#FFFFFF" strokeWidth={2} />
              <text
                x={lp.x}
                y={lp.y}
                textAnchor={lp.anchor}
                fontSize="12"
                fontWeight="800"
                fill="#0F766E"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function RenderAngleSketchVisual({
  degA,
  degB,
  labelA,
  labelB,
}: Extract<WarmUpVisual, { kind: 'angle-sketch' }>) {
  const vx = 160;
  const vy = 150;
  const len = 110;
  const radA = (degA * Math.PI) / 180;
  const ax = Math.round(vx + len * Math.cos(radA));
  const ay = Math.round(vy - len * Math.sin(radA));

  const hasB = degB !== undefined;
  const radB = hasB ? (degB * Math.PI) / 180 : 0;
  const bx = hasB ? Math.round(vx + len * Math.cos(radB)) : 0;
  const by = hasB ? Math.round(vy - len * Math.sin(radB)) : 0;

  const anchorFor = (x: number): 'start' | 'end' | 'middle' =>
    x < 95 ? 'start' : x > 225 ? 'end' : 'middle';
  const clampLabelX = (x: number, anchor: 'start' | 'end' | 'middle'): number => {
    if (anchor === 'start') return Math.max(12, Math.min(200, x - 28));
    if (anchor === 'end') return Math.min(308, Math.max(120, x + 20));
    return Math.min(255, Math.max(65, x));
  };

  const anchorA = anchorFor(ax);
  const anchorB = anchorFor(bx);

  return (
    <div className="flex flex-col items-center rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
      <svg
        viewBox="0 0 320 185"
        role="img"
        aria-label={`Angle diagram showing ${labelA ?? `${degA}°`}${labelB ? ` and ${labelB}` : ''}`}
        className="h-auto w-full max-w-sm"
      >
        {/* Base ray 0° */}
        <line x1={vx} y1={vy} x2={vx + len} y2={vy} stroke="#1E293B" strokeWidth={3} strokeLinecap="round" />
        {/* Ray A */}
        <line x1={vx} y1={vy} x2={ax} y2={ay} stroke="#0F766E" strokeWidth={3.5} strokeLinecap="round" />
        {/* Ray B if present */}
        {hasB && (
          <line x1={vx} y1={vy} x2={bx} y2={by} stroke="#4338CA" strokeWidth={3} strokeDasharray="5 4" strokeLinecap="round" />
        )}
        <circle cx={vx} cy={vy} r={5} fill="#1E293B" />

        {labelA && (
          <text
            x={clampLabelX(ax, anchorA)}
            y={Math.max(22, ay - 10)}
            textAnchor={anchorA}
            fontSize="13"
            fontWeight="800"
            fill="#0F766E"
          >
            {labelA}
          </text>
        )}
        {hasB && labelB && (
          <text
            x={clampLabelX(bx, anchorB)}
            y={Math.max(22, by - 12)}
            textAnchor={anchorB}
            fontSize="13"
            fontWeight="800"
            fill="#3730A3"
          >
            {labelB}
          </text>
        )}
      </svg>
    </div>
  );
}

export function WarmUpVisualBoard({ visual, wodbItems, revealed }: WarmUpVisualBoardProps) {
  if (wodbItems) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Which One Doesn't Belong grid">
        {wodbItems.map((item) => (
          <div
            key={item.label}
            className="flex flex-col justify-between rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--surface-strip)] p-4 sm:p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-base font-black text-white tabular-nums">
                  {item.label}
                </span>
                {item.sublabel && (
                  <span className="rounded-lg border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[var(--ink-muted)]">
                    {item.sublabel}
                  </span>
                )}
              </div>
              <div className="mt-3 text-center text-2xl font-black tracking-tight text-[var(--ink)] tabular-nums sm:text-3xl">
                {item.display}
              </div>
            </div>

            {revealed && (
              <div className="animate-step-pop mt-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950 sm:text-sm">
                <span className="font-black">Why {item.label} is unique:</span> {item.whyUnique}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (!visual) return null;

  if (visual.kind === 'equation-card') {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--surface-strip)] px-4 py-6 text-center sm:px-6 sm:py-8">
        <div className="text-2xl font-black tracking-tight text-[var(--ink)] tabular-nums sm:text-4xl">
          {visual.expression}
        </div>
        {visual.note && (
          <span className="rounded-full border border-teal-300 bg-teal-50 px-3 py-1 text-xs font-extrabold text-teal-900 sm:text-sm">
            {visual.note}
          </span>
        )}
      </div>
    );
  }

  if (visual.kind === 'student-work') {
    return (
      <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/60 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="role-rose rounded-full border px-3 py-0.5 text-xs font-black">
            {visual.studentName}&apos;s Notebook
          </span>
          <span className="text-xs font-extrabold text-rose-900">Spot &amp; explain the error</span>
        </div>
        <div className="mt-2.5 text-lg font-black text-[var(--ink)] tabular-nums sm:text-xl">
          Claim: &ldquo;{visual.claim}&rdquo;
        </div>
        <ol className="mt-2.5 space-y-1.5 text-sm font-bold text-[var(--ink-muted)] tabular-nums">
          {visual.steps.map((step, i) => (
            <li key={i} className="rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2">
              {i + 1}. {step}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (visual.kind === 'data-table') {
    return (
      <div className="overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-white">
        <table className="w-full border-collapse text-left text-sm tabular-nums sm:text-base">
          <thead>
            <tr className="border-b border-[var(--border-warm)] bg-[var(--surface-strip)]">
              {visual.headers.map((header) => (
                <th key={header} className="px-3.5 py-2.5 font-black text-[var(--ink)]">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visual.rows.map((row, rIdx) => (
              <tr key={rIdx} className="border-b border-[var(--border-warm)]/60 last:border-b-0">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3.5 py-2.5 font-bold text-[var(--ink-muted)]">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (visual.kind === 'array') return <RenderArrayVisual {...visual} />;
  if (visual.kind === 'number-line') return <RenderNumberLineVisual {...visual} />;
  if (visual.kind === 'fraction-bars') return <RenderFractionBarsVisual {...visual} revealed={revealed} />;
  if (visual.kind === 'decimal-grid') return <RenderDecimalGridVisual {...visual} />;
  if (visual.kind === 'prism-dims') return <RenderPrismDimsVisual {...visual} />;
  if (visual.kind === 'coordinate-mini') return <RenderCoordinateMiniVisual {...visual} />;
  return <RenderAngleSketchVisual {...visual} />;
}
