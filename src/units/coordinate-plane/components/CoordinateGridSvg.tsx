import type { CoordPoint } from '../../../math/coordinatePlane.ts';

interface CoordinateGridSvgProps {
  points: CoordPoint[];
  connectPolygon?: boolean;
  connectPolyline?: boolean;
  tracePoint?: CoordPoint | null;
  highlightPoint?: CoordPoint | null;
  onGridClick?: (pt: CoordPoint) => void;
}

export function CoordinateGridSvg({
  points,
  connectPolygon = false,
  connectPolyline = false,
  tracePoint = null,
  highlightPoint = null,
  onGridClick,
}: CoordinateGridSvgProps) {
  const step = 30;
  const maxVal = 10;
  const padL = 38;
  const padB = 34;
  const padT = 18;
  const padR = 18;
  const size = maxVal * step;
  const svgW = padL + size + padR;
  const svgH = padT + size + padB;

  const toX = (x: number) => padL + x * step;
  const toY = (y: number) => padT + (maxVal - y) * step;

  const polyStr = points.map((p) => `${toX(p.x)},${toY(p.y)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      className="mx-auto w-full max-w-[400px] select-none rounded-2xl border-2 border-[var(--border-warm)] bg-white p-1 shadow-xs"
      role={onGridClick ? 'group' : 'img'}
      aria-label="First-quadrant coordinate plane 0 to 10"
    >
      {/* Grid lines */}
      {Array.from({ length: maxVal + 1 }).map((_, i) => (
        <g key={i}>
          <line x1={toX(i)} y1={toY(0)} x2={toX(i)} y2={toY(maxVal)} stroke="#e2e8f0" strokeWidth={i === 0 ? 0 : 1.2} />
          <line x1={toX(0)} y1={toY(i)} x2={toX(maxVal)} y2={toY(i)} stroke="#e2e8f0" strokeWidth={i === 0 ? 0 : 1.2} />
          {/* X labels */}
          <text x={toX(i)} y={toY(0) + 17} textAnchor="middle" className="tabular-nums fill-amber-900 text-[10px] font-bold">
            {i}
          </text>
          {/* Y labels */}
          {i > 0 && (
            <text x={toX(0) - 10} y={toY(i) + 4} textAnchor="end" className="tabular-nums fill-indigo-900 text-[10px] font-bold">
              {i}
            </text>
          )}
        </g>
      ))}

      {/* Bold axes */}
      <line x1={toX(0)} y1={toY(0)} x2={toX(maxVal) + 8} y2={toY(0)} stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
      <line x1={toX(0)} y1={toY(0)} x2={toX(0)} y2={toY(maxVal) - 8} stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" />
      <text x={toX(maxVal / 2)} y={svgH - 4} textAnchor="middle" className="fill-amber-800 text-[10px] font-extrabold uppercase tracking-wider">
        x-axis (across →)
      </text>
      <text
        x="11"
        y={toY(maxVal / 2)}
        textAnchor="middle"
        transform={`rotate(-90 11 ${toY(maxVal / 2)})`}
        className="fill-indigo-800 text-[10px] font-extrabold uppercase tracking-wider"
      >
        y-axis (up ↑)
      </text>

      {/* Polygon / Polyline connection */}
      {connectPolygon && points.length >= 3 && (
        <polygon points={polyStr} fill="#a7f3d0" fillOpacity="0.45" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {connectPolyline && points.length >= 2 && (
        <polyline points={polyStr} fill="none" stroke="#0f766e" strokeWidth="2.5" strokeDasharray="5 3" strokeLinecap="round" />
      )}

      {/* Trace lines (right x, then up y) */}
      {tracePoint && (
        <g>
          <line x1={toX(0)} y1={toY(0)} x2={toX(tracePoint.x)} y2={toY(0)} stroke="#d97706" strokeWidth="3.5" strokeDasharray="6 3" />
          <line x1={toX(tracePoint.x)} y1={toY(0)} x2={toX(tracePoint.x)} y2={toY(tracePoint.y)} stroke="#4f46e5" strokeWidth="3.5" strokeDasharray="6 3" />
        </g>
      )}

      {/* Clickable integer intersections */}
      {onGridClick &&
        Array.from({ length: maxVal + 1 }).map((_, x) =>
          Array.from({ length: maxVal + 1 }).map((__, y) => (
            <circle
              key={`hit-${x}-${y}`}
              cx={toX(x)}
              cy={toY(y)}
              r="12"
              fill="transparent"
              role="button"
              tabIndex={0}
              aria-label={`Plot point (${x}, ${y})`}
              className="cursor-pointer hover:fill-teal-500/20 focus:fill-teal-500/25 focus-visible:stroke-teal-700 focus-visible:stroke-2"
              onClick={() => onGridClick({ x, y })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onGridClick({ x, y });
                }
              }}
            />
          ))
        )}

      {/* Highlight point (e.g., user guess or target) */}
      {highlightPoint && (
        <circle
          cx={toX(highlightPoint.x)}
          cy={toY(highlightPoint.y)}
          r="9"
          fill="#fb7185"
          stroke="#9f1239"
          strokeWidth="2.2"
        />
      )}

      {/* Plotted points */}
      {points.map((p, idx) => (
        <g key={`${p.x}-${p.y}-${idx}`} className="pointer-events-none">
          <circle cx={toX(p.x)} cy={toY(p.y)} r="6.5" fill="#059669" stroke="#ffffff" strokeWidth="2" />
          <text
            x={toX(p.x) + (p.x >= 8 ? -9 : 9)}
            y={toY(p.y) + (p.y >= 9 ? 15 : -8)}
            textAnchor={p.x >= 8 ? 'end' : 'start'}
            className="tabular-nums fill-slate-900 text-[10px] font-black"
          >
            {p.label ? `${p.label}(${p.x},${p.y})` : `(${p.x},${p.y})`}
          </text>
        </g>
      ))}
    </svg>
  );
}
