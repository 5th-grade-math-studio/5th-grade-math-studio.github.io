import type { G2ShapeSpec } from '../../../math/g2GeometryTimeMoney.ts';

interface PolygonAttributeSvgProps {
  shape: G2ShapeSpec;
  hideCounts?: boolean;
}

export function PolygonAttributeSvg({ shape, hideCounts = false }: PolygonAttributeSvgProps) {
  const polygonPoints: Record<G2ShapeSpec['id'], string> = {
    triangle: '110,24 44,142 176,142',
    quadrilateral: '46,38 174,38 158,140 62,140',
    pentagon: '110,22 174,68 150,142 70,142 46,68',
    hexagon: '110,20 166,52 166,118 110,150 54,118 54,52',
    cube: '55,60 125,60 125,130 55,130',
  };

  return (
    <div
      className="inline-flex w-full max-w-[340px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role="img"
      aria-label={`${shape.name} shape${hideCounts ? '' : ` with ${shape.sides} sides and ${shape.angles} angles`}`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {shape.name}
        </span>
        {hideCounts ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-amber-500 bg-amber-50 px-2.5 py-0.5 text-xs font-black text-amber-950">
            Sides: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-amber-950">
            {shape.is3D ? `${shape.faces} faces` : `${shape.sides} sides · ${shape.angles} angles`}
          </span>
        )}
      </div>

      <svg viewBox="0 0 220 170" className="h-40 w-48 select-none" aria-hidden="true">
        {shape.is3D ? (
          <g>
            <polygon points="55,60 125,60 125,130 55,130" fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" />
            <polygon points="55,60 85,35 155,35 125,60" fill="#fde68a" stroke="#b45309" strokeWidth="2.5" />
            <polygon points="125,60 155,35 155,105 125,130" fill="#fcd34d" stroke="#b45309" strokeWidth="2.5" />
          </g>
        ) : (
          <polygon
            points={polygonPoints[shape.id]}
            fill="#d1fae5"
            stroke="#047857"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <p className="text-center text-xs font-semibold text-slate-700">{shape.description}</p>
    </div>
  );
}
