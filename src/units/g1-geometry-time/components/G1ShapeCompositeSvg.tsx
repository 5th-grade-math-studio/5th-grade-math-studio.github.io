import {
  formatG1AttributeWord,
  type G1CompositeShapeSpec,
  type G1Shape2DSpec,
} from '../../../math/g1GeometryTime.ts';

export type G1ShapeColorTheme = 'emerald' | 'amber' | 'indigo' | 'rose';
export type G1ShapeRotation = 0 | 45 | 90 | 180;

const SHAPE_PALETTES: Record<G1ShapeColorTheme, { fill: string; stroke: string }> = {
  emerald: { fill: '#d1fae5', stroke: '#047857' },
  amber: { fill: '#fef3c7', stroke: '#b45309' },
  indigo: { fill: '#e0e7ff', stroke: '#4338ca' },
  rose: { fill: '#ffe4e6', stroke: '#be123c' },
};

export interface G1ShapeAttributeSvgProps {
  shape: G1Shape2DSpec;
  rotationDeg?: G1ShapeRotation;
  colorTheme?: G1ShapeColorTheme;
  hideAttributes?: boolean;
  showCornerDots?: boolean;
  className?: string;
}

export function G1ShapeAttributeSvg({
  shape,
  rotationDeg = 0,
  colorTheme = 'emerald',
  hideAttributes = false,
  showCornerDots = true,
  className = '',
}: G1ShapeAttributeSvgProps) {
  const pal = SHAPE_PALETTES[colorTheme];

  const corners: ReadonlyArray<[number, number]> =
    shape.id === 'triangle'
      ? [
          [110, 30],
          [50, 140],
          [170, 140],
        ]
      : shape.id === 'rectangle'
        ? [
            [40, 46],
            [180, 46],
            [180, 130],
            [40, 130],
          ]
        : shape.id === 'square'
          ? [
              [62, 40],
              [158, 40],
              [158, 136],
              [62, 136],
            ]
          : shape.id === 'trapezoid'
            ? [
                [68, 44],
                [152, 44],
                [180, 132],
                [40, 132],
              ]
            : shape.id === 'half-circle'
              ? [
                  [46, 118],
                  [174, 118],
                ]
              : [
                  [68, 132],
                  [68, 44],
                  [156, 132],
                ];

  return (
    <div
      className={`inline-flex min-w-0 w-full max-w-[360px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role="img"
      aria-label={`${shape.name}${
        hideAttributes
          ? ' with hidden side and corner counts'
          : `: ${formatG1AttributeWord(shape.straightSides, 'straight side')}, ${formatG1AttributeWord(shape.curvedSides, 'curved edge')}, ${formatG1AttributeWord(shape.corners, 'corner')}`
      }`}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {shape.name}
        </span>
        {hideAttributes ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
            Attributes: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            {shape.straightSides} straight · {shape.curvedSides} curved · {shape.corners} corners
          </span>
        )}
      </div>

      <svg viewBox="0 0 220 176" className="h-40 w-48 select-none" aria-hidden="true">
        <g transform={`rotate(${rotationDeg} 110 88)`}>
          {shape.id === 'triangle' && (
            <polygon
              points="110,30 50,140 170,140"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
          {shape.id === 'rectangle' && (
            <rect
              x="40"
              y="46"
              width="140"
              height="84"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
          {shape.id === 'square' && (
            <rect
              x="62"
              y="40"
              width="96"
              height="96"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
          {shape.id === 'trapezoid' && (
            <polygon
              points="68,44 152,44 180,132 40,132"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
          {shape.id === 'half-circle' && (
            <path
              d="M 46 118 A 64 64 0 0 1 174 118 Z"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
          {shape.id === 'quarter-circle' && (
            <g>
              <path
                d="M 68 132 L 68 44 A 88 88 0 0 1 156 132 Z"
                fill={pal.fill}
                stroke={pal.stroke}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Right-angle square corner cue */}
              <polyline
                points="68,118 82,118 82,132"
                fill="none"
                stroke={pal.stroke}
                strokeWidth="2"
              />
            </g>
          )}

          {showCornerDots &&
            corners.map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r="4.2"
                fill="#ffffff"
                stroke={pal.stroke}
                strokeWidth="2"
              />
            ))}
        </g>
      </svg>

      {!hideAttributes && (
        <p className="text-center text-[11px] font-bold text-slate-700">
          {shape.nonDefiningNote}
        </p>
      )}
    </div>
  );
}

export interface G1CompositeShapeSvgProps {
  composite: G1CompositeShapeSpec;
  assembled: boolean;
  hideTargetName?: boolean;
  className?: string;
}

export function G1CompositeShapeSvg({
  composite,
  assembled,
  hideTargetName = false,
  className = '',
}: G1CompositeShapeSvgProps) {
  const gap = assembled ? 0 : 12;

  return (
    <div
      className={`inline-flex min-w-0 w-full max-w-[360px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role="img"
      aria-label={`Composite shape: ${composite.pieceCount} ${composite.pieceShape} pieces ${
        assembled ? `composed into ${composite.targetName}` : 'ready to compose'
      }`}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Compose Shapes
        </span>
        {hideTargetName ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-950">
            New Shape: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-indigo-400 bg-indigo-100 px-2.5 py-0.5 text-xs font-black text-indigo-950">
            Makes: {composite.targetName}
          </span>
        )}
      </div>

      <svg viewBox="0 0 240 164" className="h-36 w-52 select-none" aria-hidden="true">
        {composite.id === 'comp-2-squares-rect' && (
          <g>
            <rect
              x={56 - gap / 2}
              y="46"
              width="64"
              height="64"
              fill="#d1fae5"
              stroke="#047857"
              strokeWidth="2.8"
            />
            <rect
              x={120 + gap / 2}
              y="46"
              width="64"
              height="64"
              fill="#fef3c7"
              stroke="#b45309"
              strokeWidth="2.8"
            />
          </g>
        )}

        {composite.id === 'comp-2-halves-circle' && (
          <g>
            <path
              d={`M 68 ${82 - gap / 2} A 52 52 0 0 1 172 ${82 - gap / 2} Z`}
              fill="#d1fae5"
              stroke="#047857"
              strokeWidth="2.8"
            />
            <path
              d={`M 68 ${82 + gap / 2} A 52 52 0 0 0 172 ${82 + gap / 2} Z`}
              fill="#e0e7ff"
              stroke="#4338ca"
              strokeWidth="2.8"
            />
          </g>
        )}

        {composite.id === 'comp-4-quarters-circle' && (
          <g>
            {/* Top-right */}
            <path
              d={`M ${120 + gap / 2} ${82 - gap / 2} L ${120 + gap / 2} ${30 - gap / 2} A 52 52 0 0 1 ${172 + gap / 2} ${82 - gap / 2} Z`}
              fill="#d1fae5"
              stroke="#047857"
              strokeWidth="2.6"
            />
            {/* Bottom-right */}
            <path
              d={`M ${120 + gap / 2} ${82 + gap / 2} L ${172 + gap / 2} ${82 + gap / 2} A 52 52 0 0 1 ${120 + gap / 2} ${134 + gap / 2} Z`}
              fill="#fef3c7"
              stroke="#b45309"
              strokeWidth="2.6"
            />
            {/* Bottom-left */}
            <path
              d={`M ${120 - gap / 2} ${82 + gap / 2} L ${120 - gap / 2} ${134 + gap / 2} A 52 52 0 0 1 ${68 - gap / 2} ${82 + gap / 2} Z`}
              fill="#e0e7ff"
              stroke="#4338ca"
              strokeWidth="2.6"
            />
            {/* Top-left */}
            <path
              d={`M ${120 - gap / 2} ${82 - gap / 2} L ${68 - gap / 2} ${82 - gap / 2} A 52 52 0 0 1 ${120 - gap / 2} ${30 - gap / 2} Z`}
              fill="#ffe4e6"
              stroke="#be123c"
              strokeWidth="2.6"
            />
          </g>
        )}

        {composite.id === 'comp-3-triangles-trapezoid' && (
          <g>
            {/* Left up triangle */}
            <polygon
              points={`${62 - gap},118 ${92 - gap},58 ${122 - gap},118`}
              fill="#d1fae5"
              stroke="#047857"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Middle inverted triangle */}
            <polygon
              points="92,58 152,58 122,118"
              fill="#fef3c7"
              stroke="#b45309"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Right up triangle */}
            <polygon
              points={`${122 + gap},118 ${152 + gap},58 ${182 + gap},118`}
              fill="#e0e7ff"
              stroke="#4338ca"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>

      <p className="text-center text-[11px] font-bold text-slate-700">{composite.description}</p>
    </div>
  );
}
