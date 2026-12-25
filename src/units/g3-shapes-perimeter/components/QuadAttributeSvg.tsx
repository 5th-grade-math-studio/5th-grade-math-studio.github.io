import { CheckCircle2, Minus } from 'lucide-react';
import { getCategoryLabel, type G3QuadSpec } from '../../../math/g3ShapesPerimeter.ts';

interface QuadAttributeSvgProps {
  quad: G3QuadSpec;
  showRightAngles: boolean;
  showParallel: boolean;
  showEqualTicks: boolean;
  showMemberships?: boolean;
  onToggleRightAngles?: () => void;
  onToggleParallel?: () => void;
  onToggleEqualTicks?: () => void;
}

export function QuadAttributeSvg({
  quad,
  showRightAngles,
  showParallel,
  showEqualTicks,
  showMemberships = false,
  onToggleRightAngles,
  onToggleParallel,
  onToggleEqualTicks,
}: QuadAttributeSvgProps) {
  const { vertices } = quad;
  const n = vertices.length;
  const pointsAttr = vertices.map((v) => `${v.x},${v.y}`).join(' ');

  return (
    <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3 @min-[640px]:p-4">
      {/* Toggle chips when interactive */}
      {(onToggleRightAngles || onToggleParallel || onToggleEqualTicks) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {onToggleRightAngles && (
            <button
              type="button"
              aria-pressed={showRightAngles}
              onClick={onToggleRightAngles}
              className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                showRightAngles
                  ? 'border-emerald-600 bg-emerald-100 text-emerald-950'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
              }`}
            >
              Right Angles (90°)
            </button>
          )}
          {onToggleParallel && (
            <button
              type="button"
              aria-pressed={showParallel}
              onClick={onToggleParallel}
              className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                showParallel
                  ? 'border-indigo-600 bg-indigo-100 text-indigo-950'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
              }`}
            >
              Parallel Chevrons
            </button>
          )}
          {onToggleEqualTicks && (
            <button
              type="button"
              aria-pressed={showEqualTicks}
              onClick={onToggleEqualTicks}
              className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                showEqualTicks
                  ? 'border-amber-700 bg-amber-100 text-amber-950'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
              }`}
            >
              Equal-Side Ticks
            </button>
          )}
        </div>
      )}

      {/* SVG Polygon Stage */}
      <div className="flex justify-start overflow-x-auto px-1 @min-[640px]:justify-center">
        <svg
          viewBox="0 0 240 180"
          className="h-auto w-full min-w-[220px] max-w-[340px]"
          role="img"
          aria-label={showMemberships ? `${quad.name} attribute diagram` : 'Quadrilateral attribute diagram'}
        >
          <rect
            x="6"
            y="6"
            width="228"
            height="168"
            rx="14"
            fill="#ffffff"
            stroke="#dfd7cb"
            strokeWidth="1.2"
          />

          <polygon
            points={pointsAttr}
            fill="#fef3c7"
            fillOpacity="0.68"
            stroke="#1e293b"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Corner vertices */}
          {vertices.map((v, idx) => (
            <circle key={`v-${idx}`} cx={v.x} cy={v.y} r="3" fill="#1e293b" />
          ))}

          {/* Right-angle square markers */}
          {showRightAngles &&
            quad.rightAngleVertices.map((vIdx) => {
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
                  strokeWidth="2"
                />
              );
            })}

          {/* Parallel side chevrons */}
          {showParallel &&
            quad.parallelEdges.map(({ edgeIndex, group }) => {
              const a = vertices[edgeIndex];
              const b = vertices[(edgeIndex + 1) % n];
              const t = showEqualTicks ? 0.36 : 0.5;
              const mx = a.x + (b.x - a.x) * t;
              const my = a.y + (b.y - a.y) * t;
              const angDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
              const color = group === 1 ? '#4f46e5' : '#b45309';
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
            quad.equalSides.map(({ edgeIndex, ticks }) => {
              const a = vertices[edgeIndex];
              const b = vertices[(edgeIndex + 1) % n];
              const t = showParallel ? 0.64 : 0.5;
              const mx = a.x + (b.x - a.x) * t;
              const my = a.y + (b.y - a.y) * t;
              const angDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
              return (
                <g key={`eq-${edgeIndex}`} transform={`rotate(${angDeg} ${mx} ${my})`}>
                  {ticks === 1 ? (
                    <line x1={mx} y1={my - 5} x2={mx} y2={my + 5} stroke="#0f172a" strokeWidth="2.1" />
                  ) : (
                    <>
                      <line x1={mx - 2.5} y1={my - 5} x2={mx - 2.5} y2={my + 5} stroke="#0f172a" strokeWidth="2" />
                      <line x1={mx + 2.5} y1={my - 5} x2={mx + 2.5} y2={my + 5} stroke="#0f172a" strokeWidth="2" />
                    </>
                  )}
                </g>
              );
            })}
        </svg>
      </div>

      {/* Attribute Checklist */}
      <div className="grid grid-cols-1 gap-2 @min-[640px]:grid-cols-3">
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-[var(--ink)]">
          {quad.rightAngles === 4 ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          ) : (
            <Minus className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          )}
          <span className="tabular-nums">
            {quad.rightAngles} Right Angles
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs font-bold text-[var(--ink)]">
          {quad.parallelPairs > 0 ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
          ) : (
            <Minus className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          )}
          <span className="tabular-nums">
            {quad.parallelPairs} Parallel {quad.parallelPairs === 1 ? 'Pair' : 'Pairs'}
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-[var(--ink)]">
          {quad.equalSidesCount > 0 ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
          ) : (
            <Minus className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          )}
          <span className="tabular-nums">
            {quad.equalSidesCount === 4
              ? '4 Equal Sides'
              : quad.equalSidesCount === 2
                ? '2 Equal Pairs'
                : '0 Equal Sides'}
          </span>
        </div>
      </div>

      {/* Inclusive Category Memberships */}
      {showMemberships && (
        <div className="rounded-xl border border-amber-300 bg-white p-2.5">
          <div className="mb-1.5 text-[11px] font-black uppercase tracking-wide text-amber-900">
            All Valid Names ({quad.memberships.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quad.memberships.map((cat) => (
              <span
                key={cat}
                className="role-amber rounded-full border px-2.5 py-0.5 text-xs font-extrabold"
              >
                {getCategoryLabel(cat)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
