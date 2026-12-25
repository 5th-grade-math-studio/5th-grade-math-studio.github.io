import {
  computePerimeter,
  computeRectMetrics,
  POLYGON_TEMPLATES,
  type PolygonKind,
} from '../../../math/g3ShapesPerimeter.ts';

interface PerimeterPolygonSvgProps {
  kind: PolygonKind;
  sides: readonly number[];
  missingIndex?: number;
  revealMissing?: boolean;
  highlightCount?: number;
  knownPerimeter?: number;
  showPerimeterBadge?: boolean;
}

export function PerimeterPolygonSvg({
  kind,
  sides,
  missingIndex,
  revealMissing = false,
  highlightCount = 0,
  knownPerimeter,
  showPerimeterBadge = true,
}: PerimeterPolygonSvgProps) {
  const template = POLYGON_TEMPLATES[kind];
  const pts = template.vertices;
  const cx = pts.reduce((acc, v) => acc + v.x, 0) / pts.length;
  const cy = pts.reduce((acc, v) => acc + v.y, 0) / pts.length;
  const perimResult = computePerimeter(sides);
  const displayPerim = knownPerimeter ?? (perimResult.valid ? perimResult.perimeter : '?');

  return (
    <div className="min-w-0 space-y-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3 @min-[640px]:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
          {template.name} ({sides.length} sides)
        </span>
        {showPerimeterBadge && (
          <span className="role-emerald tabular-nums rounded-full border px-3 py-0.5 text-xs font-black">
            Perimeter = {displayPerim} units
          </span>
        )}
      </div>

      <div className="flex justify-start overflow-x-auto px-1 @min-[640px]:justify-center">
        <svg
          viewBox="0 0 260 194"
          className="h-auto w-full min-w-[230px] max-w-[360px]"
          role="img"
          aria-label={`${template.name} with sides ${sides
            .map((s, i) => (i === missingIndex && !revealMissing ? 'unknown' : s))
            .join(', ')}`}
        >
          <rect
            x="6"
            y="6"
            width="248"
            height="182"
            rx="14"
            fill="#ffffff"
            stroke="#dfd7cb"
            strokeWidth="1.2"
          />

          {/* Shaded interior polygon (shifted +10x, +7y to center in 260x194) */}
          <polygon
            points={pts.map((p) => `${p.x + 10},${p.y + 7}`).join(' ')}
            fill="#fef9c3"
            fillOpacity="0.45"
            stroke="#cbd5e1"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Individual edges so traced/missing edges can be emphasized */}
          {pts.map((p, idx) => {
            const next = pts[(idx + 1) % pts.length];
            const x1 = p.x + 10;
            const y1 = p.y + 7;
            const x2 = next.x + 10;
            const y2 = next.y + 7;

            const isMissing = missingIndex === idx;
            const isHighlighted = idx < highlightCount;

            const stroke = isMissing
              ? revealMissing
                ? '#059669'
                : '#e11d48'
              : isHighlighted
                ? '#d97706'
                : '#1e293b';

            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const vx = mx - (cx + 10);
            const vy = my - (cy + 7);
            const dist = Math.hypot(vx, vy) || 1;
            const lx = mx + (vx / dist) * 18;
            const ly = my + (vy / dist) * 18;

            const val = sides[idx];
            const labelText = isMissing && !revealMissing ? '?' : String(val ?? '');

            return (
              <g key={`edge-${idx}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={stroke}
                  strokeWidth={isMissing || isHighlighted ? '3.4' : '2.4'}
                  strokeDasharray={isMissing && !revealMissing ? '6 4' : undefined}
                  strokeLinecap="round"
                />
                <circle cx={x1} cy={y1} r="3" fill="#1e293b" />
                <rect
                  x={lx - 14}
                  y={ly - 10}
                  width="28"
                  height="20"
                  rx="6"
                  fill={
                    isMissing
                      ? revealMissing
                        ? '#d1fae5'
                        : '#ffe4e6'
                      : isHighlighted
                        ? '#fef3c7'
                        : '#eef2f6'
                  }
                  stroke={
                    isMissing
                      ? revealMissing
                        ? '#10b981'
                        : '#fb7185'
                      : isHighlighted
                        ? '#f59e0b'
                        : '#cbd5e1'
                  }
                  strokeWidth="1.2"
                />
                <text
                  x={lx}
                  y={ly + 4}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="900"
                  fill={
                    isMissing
                      ? revealMissing
                        ? '#065f46'
                        : '#9f1239'
                      : isHighlighted
                        ? '#92400e'
                        : '#1e293b'
                  }
                >
                  {labelText}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface RectCompareGridSvgProps {
  rowsA: number;
  colsA: number;
  rowsB: number;
  colsB: number;
  hideMetricB?: 'area' | 'perimeter' | 'none';
  revealMetricB?: boolean;
}

function SingleRectGridCard({
  label,
  rows,
  cols,
  role,
  hideMetric = 'none',
  revealHidden = true,
}: {
  label: string;
  rows: number;
  cols: number;
  role: 'amber' | 'indigo';
  hideMetric?: 'area' | 'perimeter' | 'none';
  revealHidden?: boolean;
}) {
  const metrics = computeRectMetrics(rows, cols);
  const maxDim = Math.max(rows, cols, 4);
  const cell = Math.max(14, Math.min(24, Math.floor(200 / maxDim)));
  const leftPad = 34;
  const topPad = 26;
  const gridW = cols * cell;
  const gridH = rows * cell;
  const svgW = leftPad + gridW + 16;
  const svgH = topPad + gridH + 16;

  const fill = role === 'amber' ? '#fef3c7' : '#e0e7ff';
  const cellStroke = role === 'amber' ? '#f59e0b' : '#818cf8';
  const borderStroke = role === 'amber' ? '#92400e' : '#3730a3';
  const cardCls =
    role === 'amber'
      ? 'border-amber-300 bg-amber-50/40'
      : 'border-indigo-300 bg-indigo-50/40';
  const badgeCls = role === 'amber' ? 'role-amber' : 'role-indigo';

  const showArea = hideMetric !== 'area' || revealHidden;
  const showPerim = hideMetric !== 'perimeter' || revealHidden;

  return (
    <div className={`min-w-0 rounded-2xl border-2 p-3 ${cardCls}`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
        <span className={`tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-black ${badgeCls}`}>
          {label}: {rows} × {cols}
        </span>
        <div className="flex flex-wrap gap-1.5 text-xs font-extrabold">
          <span
            className={`tabular-nums rounded-lg border px-2 py-0.5 ${
              showArea
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-dashed border-emerald-400/80 bg-white text-emerald-900'
            }`}
          >
            A = {showArea && metrics.valid ? `${metrics.area} sq` : '?'}
          </span>
          <span
            className={`tabular-nums rounded-lg border px-2 py-0.5 ${
              showPerim
                ? 'border-slate-300 bg-white text-slate-900'
                : 'border-dashed border-rose-400/80 bg-white text-rose-900'
            }`}
          >
            P = {showPerim && metrics.valid ? metrics.perimeter : '?'}
          </span>
        </div>
      </div>

      <div className="flex justify-start overflow-x-auto px-1 @min-[640px]:justify-center">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-auto max-h-[210px] w-auto max-w-full"
          role="img"
          aria-label={`${label}, ${rows} rows by ${cols} columns`}
        >
          {/* Top dimension */}
          <text
            x={leftPad + gridW / 2}
            y={17}
            textAnchor="middle"
            fontSize="12"
            fontWeight="900"
            fill={borderStroke}
          >
            {cols}
          </text>
          {/* Left dimension */}
          <text
            x={leftPad - 10}
            y={topPad + gridH / 2 + 4}
            textAnchor="end"
            fontSize="12"
            fontWeight="900"
            fill={borderStroke}
          >
            {rows}
          </text>

          {/* Unit squares */}
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => (
              <rect
                key={`c-${r}-${c}`}
                x={leftPad + c * cell}
                y={topPad + r * cell}
                width={cell}
                height={cell}
                fill={fill}
                stroke={cellStroke}
                strokeWidth="1"
              />
            ))
          )}

          {/* Outer perimeter frame */}
          <rect
            x={leftPad}
            y={topPad}
            width={gridW}
            height={gridH}
            fill="none"
            stroke={borderStroke}
            strokeWidth="2.4"
          />
        </svg>
      </div>
    </div>
  );
}

export function RectCompareGridSvg({
  rowsA,
  colsA,
  rowsB,
  colsB,
  hideMetricB = 'none',
  revealMetricB = true,
}: RectCompareGridSvgProps) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 @min-[768px]:grid-cols-2">
      <SingleRectGridCard label="Rect A" rows={rowsA} cols={colsA} role="amber" />
      <SingleRectGridCard
        label="Rect B"
        rows={rowsB}
        cols={colsB}
        role="indigo"
        hideMetric={hideMetricB}
        revealHidden={revealMetricB}
      />
    </div>
  );
}
