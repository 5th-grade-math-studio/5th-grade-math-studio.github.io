import type { CoordPoint } from '../../../math/coordinatePlane.ts';

interface CoordinateGridSvgProps {
  points: CoordPoint[];
  connectPolygon?: boolean;
  connectPolyline?: boolean;
  tracePoint?: CoordPoint | null;
  highlightPoint?: CoordPoint | null;
  spotlightPoint?: CoordPoint | null;
  spotlightX?: number | null;
  spotlightY?: number | null;
  xGuideOnly?: number | null;
  yGuidePoint?: CoordPoint | null;
  showPointLabels?: boolean;
  revealedPointIndices?: Set<number>;
  revealedLabelIndices?: Set<number>;
  onPointClick?: (idx: number) => void;
  onGridClick?: (pt: CoordPoint) => void;
}

export function CoordinateGridSvg({
  points,
  connectPolygon = false,
  connectPolyline = false,
  tracePoint = null,
  highlightPoint = null,
  spotlightPoint = null,
  spotlightX = null,
  spotlightY = null,
  xGuideOnly = null,
  yGuidePoint = null,
  showPointLabels = true,
  revealedPointIndices,
  revealedLabelIndices,
  onPointClick,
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

  const visiblePoints = revealedPointIndices
    ? points.filter((_, idx) => revealedPointIndices.has(idx))
    : points;
  const polyStr = visiblePoints.map((p) => `${toX(p.x)},${toY(p.y)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      className="mx-auto w-full max-w-[400px] select-none rounded-2xl border-2 border-[var(--border-warm)] bg-white p-1 shadow-xs"
      role={onGridClick || onPointClick ? 'group' : 'img'}
      aria-label="First-quadrant coordinate plane 0 to 10"
    >
      {/* Grid lines */}
      {Array.from({ length: maxVal + 1 }).map((_, i) => (
        <g key={i}>
          <line x1={toX(i)} y1={toY(0)} x2={toX(i)} y2={toY(maxVal)} stroke="#e2e8f0" strokeWidth={i === 0 ? 0 : 1.2} />
          <line x1={toX(0)} y1={toY(i)} x2={toX(maxVal)} y2={toY(i)} stroke="#e2e8f0" strokeWidth={i === 0 ? 0 : 1.2} />
          {/* X labels */}
          {spotlightX === i && (
            <circle cx={toX(i)} cy={toY(0) + 13} r="8" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
          )}
          <text x={toX(i)} y={toY(0) + 17} textAnchor="middle" className="tabular-nums fill-amber-900 text-[10px] font-bold">
            {i}
          </text>
          {/* Y labels */}
          {i > 0 && spotlightY === i && (
            <circle cx={toX(0) - 14} cy={toY(i)} r="8" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="1.5" />
          )}
          {i > 0 && (
            <text x={toX(0) - 10} y={toY(i) + 4} textAnchor="end" className="tabular-nums fill-indigo-900 text-[10px] font-bold">
              {i}
            </text>
          )}
        </g>
      ))}

      {/* Spotlight axis bands */}
      {spotlightX !== null && spotlightX !== undefined && (
        <line
          x1={toX(spotlightX)}
          y1={toY(0)}
          x2={toX(spotlightX)}
          y2={toY(maxVal)}
          stroke="#f59e0b"
          strokeWidth="6"
          strokeOpacity="0.22"
          strokeLinecap="round"
        />
      )}
      {spotlightY !== null && spotlightY !== undefined && (
        <line
          x1={toX(0)}
          y1={toY(spotlightY)}
          x2={toX(maxVal)}
          y2={toY(spotlightY)}
          stroke="#6366f1"
          strokeWidth="6"
          strokeOpacity="0.22"
          strokeLinecap="round"
        />
      )}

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
      {connectPolygon && visiblePoints.length >= 3 && (
        <polygon points={polyStr} fill="#a7f3d0" fillOpacity="0.45" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {connectPolyline && visiblePoints.length >= 2 && (
        <polyline points={polyStr} fill="none" stroke="#0f766e" strokeWidth="2.5" strokeDasharray="5 3" strokeLinecap="round" />
      )}

      {/* Trace lines (right x, then up y) */}
      {tracePoint && (
        <g className="pointer-events-none">
          <line x1={toX(0)} y1={toY(0)} x2={toX(tracePoint.x)} y2={toY(0)} stroke="#d97706" strokeWidth="3.5" strokeDasharray="6 3" />
          <line x1={toX(tracePoint.x)} y1={toY(0)} x2={toX(tracePoint.x)} y2={toY(tracePoint.y)} stroke="#4f46e5" strokeWidth="3.5" strokeDasharray="6 3" />
        </g>
      )}

      {/* Step 1 Guided horizontal x-only ray */}
      {xGuideOnly !== null && xGuideOnly !== undefined && !yGuidePoint && (
        <g className="pointer-events-none">
          <line x1={toX(0)} y1={toY(0)} x2={toX(xGuideOnly)} y2={toY(0)} stroke="#d97706" strokeWidth="4" strokeDasharray="6 3" />
          <circle cx={toX(xGuideOnly)} cy={toY(0)} r="5.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
        </g>
      )}

      {/* Step 2 Guided horizontal x + vertical y ray + target ring */}
      {yGuidePoint && (
        <g className="pointer-events-none">
          <line x1={toX(0)} y1={toY(0)} x2={toX(yGuidePoint.x)} y2={toY(0)} stroke="#d97706" strokeWidth="3.5" strokeDasharray="6 3" />
          <line x1={toX(yGuidePoint.x)} y1={toY(0)} x2={toX(yGuidePoint.x)} y2={toY(yGuidePoint.y)} stroke="#4f46e5" strokeWidth="3.5" strokeDasharray="6 3" />
          <circle
            cx={toX(yGuidePoint.x)}
            cy={toY(yGuidePoint.y)}
            r="9.5"
            fill="#e0e7ff"
            fillOpacity="0.45"
            stroke="#4f46e5"
            strokeWidth="2.2"
            strokeDasharray="4 3"
          />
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
          className="pointer-events-none"
        />
      )}

      {/* Spotlight point halo */}
      {spotlightPoint && (
        <circle
          cx={toX(spotlightPoint.x)}
          cy={toY(spotlightPoint.y)}
          r="12"
          fill="#fef3c7"
          fillOpacity="0.5"
          stroke="#d97706"
          strokeWidth="2.5"
          className="pointer-events-none"
        />
      )}

      {/* Plotted points and clickable dashed '?' placeholders */}
      {points.map((p, idx) => {
        const isPointRevealed = revealedPointIndices ? revealedPointIndices.has(idx) : true;
        if (!isPointRevealed) {
          return (
            <g
              key={`hidden-${p.x}-${p.y}-${idx}`}
              role="button"
              tabIndex={0}
              aria-label={`Reveal hidden point ${p.label ?? idx + 1}`}
              className="cursor-pointer focus:outline-none"
              onClick={() => onPointClick?.(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPointClick?.(idx);
                }
              }}
            >
              <circle
                cx={toX(p.x)}
                cy={toY(p.y)}
                r="10.5"
                fill="#f8fafc"
                stroke="#0f766e"
                strokeWidth="2.2"
                strokeDasharray="4 3"
                className="hover:fill-teal-50"
              />
              <text
                x={toX(p.x)}
                y={toY(p.y) + 4}
                textAnchor="middle"
                className="fill-teal-800 text-[11px] font-black"
              >
                ?
              </text>
            </g>
          );
        }

        const isLabelVisible = revealedLabelIndices ? revealedLabelIndices.has(idx) : showPointLabels;
        const canDirectClickPoint = Boolean(onPointClick) && !onGridClick;

        return (
          <g
            key={`${p.x}-${p.y}-${idx}`}
            role={canDirectClickPoint ? 'button' : undefined}
            tabIndex={canDirectClickPoint ? 0 : undefined}
            aria-label={
              canDirectClickPoint
                ? `Point ${p.label ?? idx + 1} (${p.x}, ${p.y})`
                : undefined
            }
            className={canDirectClickPoint ? 'cursor-pointer focus:outline-none' : 'pointer-events-none'}
            onClick={canDirectClickPoint ? () => onPointClick?.(idx) : undefined}
            onKeyDown={
              canDirectClickPoint
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPointClick?.(idx);
                    }
                  }
                : undefined
            }
          >
            <circle
              cx={toX(p.x)}
              cy={toY(p.y)}
              r={isLabelVisible ? '6.5' : '8'}
              fill={isLabelVisible ? '#059669' : '#d1fae5'}
              stroke={isLabelVisible ? '#ffffff' : '#059669'}
              strokeWidth="2"
              strokeDasharray={isLabelVisible ? undefined : '4 3'}
            />
            <text
              x={toX(p.x) + (p.x >= 8 ? -9 : 9)}
              y={toY(p.y) + (p.y >= 9 ? 15 : -8)}
              textAnchor={p.x >= 8 ? 'end' : 'start'}
              className="tabular-nums fill-slate-900 text-[10px] font-black"
            >
              {isLabelVisible
                ? p.label
                  ? `${p.label}(${p.x},${p.y})`
                  : `(${p.x},${p.y})`
                : p.label
                  ? `${p.label}(?, ?)`
                  : '(?, ?)'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
