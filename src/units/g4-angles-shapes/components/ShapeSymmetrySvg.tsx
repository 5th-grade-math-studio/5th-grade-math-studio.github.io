import { type G4ShapeSpec, type ShapeFoldLine } from '../../../math/g4AnglesShapes.ts';

interface ShapeSymmetrySvgProps {
  shape: G4ShapeSpec;
  showParallel: boolean;
  showRightAngles: boolean;
  showEqualTicks: boolean;
  showFoldLines: boolean;
  testedFoldIds?: string[];
  revealAllTrueSymmetries?: boolean;
  onSelectFoldLine?: (line: ShapeFoldLine) => void;
}

export function ShapeSymmetrySvg({
  shape,
  showParallel,
  showRightAngles,
  showEqualTicks,
  showFoldLines,
  testedFoldIds = [],
  revealAllTrueSymmetries = false,
  onSelectFoldLine,
}: ShapeSymmetrySvgProps) {
  const { vertices } = shape;
  const n = vertices.length;
  const pointsAttr = vertices.map((v) => `${v.x},${v.y}`).join(' ');
  const testedSet = new Set(testedFoldIds);

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/50 p-2 sm:p-3">
      <svg
        viewBox="0 0 240 180"
        className="h-auto w-full max-w-[340px]"
        role={onSelectFoldLine ? 'group' : 'img'}
        aria-label={`${shape.name} geometry and symmetry canvas`}
      >
        {/* Subtle notebook grid backdrop inside shape stage */}
        <rect x="6" y="6" width="228" height="168" rx="14" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />

        {/* Polygon body */}
        <polygon
          points={pointsAttr}
          fill="#eef2ff"
          fillOpacity="0.72"
          stroke="#1e293b"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Right-angle square markers */}
        {showRightAngles &&
          shape.rightAngleVertices.map((vIdx) => {
            const v = vertices[vIdx];
            const prev = vertices[(vIdx - 1 + n) % n];
            const next = vertices[(vIdx + 1) % n];
            const d1 = Math.hypot(prev.x - v.x, prev.y - v.y) || 1;
            const d2 = Math.hypot(next.x - v.x, next.y - v.y) || 1;
            const s = 12;
            const u1x = ((prev.x - v.x) / d1) * s;
            const u1y = ((prev.y - v.y) / d1) * s;
            const u2x = ((next.x - v.x) / d2) * s;
            const u2y = ((next.y - v.y) / d2) * s;
            const p1 = `${v.x + u1x},${v.y + u1y}`;
            const p2 = `${v.x + u1x + u2x},${v.y + u1y + u2y}`;
            const p3 = `${v.x + u2x},${v.y + u2y}`;
            return (
              <polyline
                key={`ra-${vIdx}`}
                points={`${p1} ${p2} ${p3}`}
                fill="none"
                stroke="#059669"
                strokeWidth="1.8"
              />
            );
          })}

        {/* Parallel side chevrons */}
        {showParallel &&
          shape.parallelEdges.map(({ edgeIndex, group }) => {
            const a = vertices[edgeIndex];
            const b = vertices[(edgeIndex + 1) % n];
            const t = showEqualTicks ? 0.38 : 0.5;
            const mx = a.x + (b.x - a.x) * t;
            const my = a.y + (b.y - a.y) * t;
            const angDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
            const color = group === 1 ? '#4f46e5' : '#d97706';
            return (
              <g key={`par-${edgeIndex}`} transform={`rotate(${angDeg} ${mx} ${my})`}>
                <polyline
                  points={`${mx - 3},${my - 4} ${mx + 2},${my} ${mx - 3},${my + 4}`}
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {group === 2 && (
                  <polyline
                    points={`${mx + 2},${my - 4} ${mx + 7},${my} ${mx + 2},${my + 4}`}
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            );
          })}

        {/* Equal-side tick marks */}
        {showEqualTicks &&
          shape.equalSides.map(({ edgeIndex, ticks }) => {
            const a = vertices[edgeIndex];
            const b = vertices[(edgeIndex + 1) % n];
            const t = showParallel ? 0.64 : 0.5;
            const mx = a.x + (b.x - a.x) * t;
            const my = a.y + (b.y - a.y) * t;
            const angDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
            return (
              <g key={`eq-${edgeIndex}`} transform={`rotate(${angDeg} ${mx} ${my})`}>
                {ticks === 1 ? (
                  <line x1={mx} y1={my - 5} x2={mx} y2={my + 5} stroke="#0f172a" strokeWidth="2" />
                ) : (
                  <>
                    <line x1={mx - 2.5} y1={my - 5} x2={mx - 2.5} y2={my + 5} stroke="#0f172a" strokeWidth="1.9" />
                    <line x1={mx + 2.5} y1={my - 5} x2={mx + 2.5} y2={my + 5} stroke="#0f172a" strokeWidth="1.9" />
                  </>
                )}
              </g>
            );
          })}

        {/* Interactive Fold / Symmetry Lines */}
        {showFoldLines &&
          shape.foldLines.map((line) => {
            const isTested = testedSet.has(line.id);
            const showAsTrue = line.isSymmetry && (isTested || revealAllTrueSymmetries);
            const showAsFalse = !line.isSymmetry && isTested;

            // If revealAllTrueSymmetries is on in Demo, hide non-tested false lines unless tested
            if (revealAllTrueSymmetries && !line.isSymmetry && !isTested) {
              return null;
            }

            const stroke = showAsTrue ? '#059669' : showAsFalse ? '#e11d48' : '#6366f1';
            const strokeOpacity = showAsTrue || showAsFalse ? '1' : '0.45';
            const dash = showAsTrue ? '6 4' : showAsFalse ? '4 4' : '3 4';

            return (
              <g
                key={line.id}
                role={onSelectFoldLine ? 'button' : undefined}
                tabIndex={onSelectFoldLine ? 0 : undefined}
                aria-label={`Test fold line: ${line.label}`}
                onClick={onSelectFoldLine ? () => onSelectFoldLine(line) : undefined}
                onKeyDown={
                  onSelectFoldLine
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectFoldLine(line);
                        }
                      }
                    : undefined
                }
                className={onSelectFoldLine ? 'cursor-pointer' : undefined}
              >
                <line
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={stroke}
                  strokeOpacity={strokeOpacity}
                  strokeWidth={showAsTrue || showAsFalse ? '2.6' : '1.8'}
                  strokeDasharray={dash}
                  strokeLinecap="round"
                />
                {onSelectFoldLine && (
                  <line
                    x1={line.x1}
                    y1={line.y1}
                    x2={line.x2}
                    y2={line.y2}
                    stroke="#000000"
                    strokeOpacity="0"
                    strokeWidth="16"
                  />
                )}
              </g>
            );
          })}
      </svg>
    </div>
  );
}
