import { useId } from 'react';

export interface UnscaledGraphSvgProps {
  graphType: 'picture' | 'bar';
  title?: string;
  categories: ReadonlyArray<{ label: string; count: number }>;
  maxCount?: number;
  hideCounts?: boolean;
  interactive?: boolean;
  onSetCategoryCount?: (index: number, count: number) => void;
  ariaLabel?: string;
  className?: string;
}

export function UnscaledGraphSvg({
  graphType,
  title = 'Class Data Graph',
  categories,
  maxCount,
  hideCounts = false,
  interactive = false,
  onSetCategoryCount,
  ariaLabel,
  className = '',
}: UnscaledGraphSvgProps) {
  const uid = useId().replace(/:/g, '');
  const barHatchId = `ug-bar-${uid}`;
  const ceiling = Math.max(
    5,
    maxCount ?? categories.reduce((m, c) => Math.max(m, Math.round(c.count)), 0)
  );
  const rowH = 38;
  const labelW = 104;
  const plotW = 260;
  const rightPad = 48;
  const topPad = 24;
  const vbW = labelW + plotW + rightPad;
  const vbH = topPad + Math.max(1, categories.length) * rowH + 28;
  const stepW = plotW / ceiling;

  const computedAria =
    ariaLabel ??
    `Unscaled ${graphType} graph titled ${title} with ${categories.length} categories`;

  return (
    <div
      className={`flex w-full max-w-[540px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {title} (1 = 1 item)
        </span>
        {hideCounts && (
          <span
            aria-label="Hidden category counts"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-amber-500 bg-amber-50 px-2.5 py-0.5 text-xs font-black text-amber-950"
          >
            Counts: ?
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="h-auto w-full select-none"
        aria-hidden={interactive ? true : undefined}
      >
        <defs>
          <pattern
            id={barHatchId}
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="7" height="7" fill="#14b8a6" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="#0f766e" strokeWidth="2" opacity="0.45" />
          </pattern>
        </defs>
        {/* Grid lines */}
        {Array.from({ length: ceiling + 1 }, (_, tick) => {
          const x = labelW + tick * stepW;
          return (
            <g key={tick}>
              <line
                x1={x}
                y1={topPad}
                x2={x}
                y2={vbH - 22}
                stroke={tick === 0 ? '#1e293b' : '#cbd5e1'}
                strokeWidth={tick === 0 ? '2.2' : '1.2'}
              />
              <text x={x} y={vbH - 6} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#334155">
                {tick}
              </text>
            </g>
          );
        })}

        {categories.map((cat, idx) => {
          const safeCount = Math.max(0, Math.min(ceiling, Math.round(cat.count)));
          const y = topPad + idx * rowH;
          const cy = y + rowH / 2;
          return (
            <g key={`${cat.label}-${idx}`}>
              <text
                x={labelW - 8}
                y={cy + 4}
                textAnchor="end"
                fontSize="12"
                fontWeight="800"
                fill="#1e293b"
              >
                {cat.label}
              </text>

              {graphType === 'bar' ? (
                safeCount > 0 && (
                  <rect
                    x={labelW + 1}
                    y={y + 6}
                    width={Math.max(0, safeCount * stepW - 2)}
                    height={rowH - 12}
                    rx="6"
                    fill={`url(#${barHatchId})`}
                    stroke="#0f766e"
                    strokeWidth="2.2"
                  />
                )
              ) : (
                Array.from({ length: safeCount }, (_, cIdx) => {
                  const cx = labelW + cIdx * stepW + stepW / 2;
                  const r = Math.min(11, stepW * 0.36);
                  return (
                    <g key={cIdx}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill="#f59e0b"
                        stroke="#78350f"
                        strokeWidth="2"
                      />
                      <path
                        d={`M ${cx} ${cy - Math.max(2.5, r * 0.35)} L ${cx + Math.max(2.5, r * 0.35)} ${cy} L ${cx} ${cy + Math.max(2.5, r * 0.35)} L ${cx - Math.max(2.5, r * 0.35)} ${cy} Z`}
                        fill="#fef3c7"
                      />
                    </g>
                  );
                })
              )}

              <text
                x={labelW + plotW + 12}
                y={cy + 4}
                fontSize="12"
                fontWeight="800"
                fill="#1e293b"
              >
                {hideCounts ? '?' : safeCount}
              </text>
            </g>
          );
        })}
      </svg>

      {interactive && onSetCategoryCount && (
        <div className="flex flex-col gap-1.5">
          {categories.map((cat, idx) => {
            const safeCount = Math.max(0, Math.min(ceiling, Math.round(cat.count)));
            return (
              <div
                key={`${cat.label}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5"
              >
                <span className="text-xs font-extrabold text-slate-800">
                  {cat.label}: {hideCounts ? '?' : safeCount}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeCount <= 0}
                    onClick={() => onSetCategoryCount(idx, Math.max(0, safeCount - 1))}
                    aria-label={`Decrease ${cat.label}`}
                    className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-black text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    disabled={safeCount >= ceiling}
                    onClick={() => onSetCategoryCount(idx, Math.min(ceiling, safeCount + 1))}
                    aria-label={`Increase ${cat.label}`}
                    className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-teal-600 bg-teal-50 px-3 text-sm font-black text-teal-950 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    +1
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface RulerMeasureSvgProps {
  unit: 'cm' | 'in';
  maxUnits: number;
  objectUnits?: number;
  objectLabel?: string;
  hideMeasurement?: boolean;
  interactive?: boolean;
  onChangeUnits?: (units: number) => void;
  ariaLabel?: string;
  className?: string;
}

export function RulerMeasureSvg({
  unit,
  maxUnits,
  objectUnits = 0,
  objectLabel = 'Ribbon',
  hideMeasurement = false,
  interactive = false,
  onChangeUnits,
  ariaLabel,
  className = '',
}: RulerMeasureSvgProps) {
  const uid = useId().replace(/:/g, '');
  const objHatchId = `rm-obj-${uid}`;
  const safeMax = Math.max(1, Math.min(30, Math.round(maxUnits)));
  const safeObj = Math.max(0, Math.min(safeMax, Math.round(objectUnits)));

  const leftPad = 24;
  const rightPad = 24;
  const rulerW = 460;
  const vbW = leftPad + rulerW + rightPad;
  const vbH = 128;
  const stepW = rulerW / safeMax;

  const computedAria =
    ariaLabel ??
    `${unit} ruler from 0 to ${safeMax} ${unit} measuring ${objectLabel}${
      hideMeasurement ? '' : ` at ${safeObj} ${unit}`
    }`;

  return (
    <div
      className={`flex w-full max-w-[580px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Ruler ({unit})
        </span>
        {hideMeasurement ? (
          <span
            aria-label="Unknown measurement"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Length: ? {unit}
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            {objectLabel}: {safeObj} {unit}
          </span>
        )}
      </div>

      <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="h-auto w-full min-w-[400px] max-w-[508px] shrink-0 select-none"
          aria-hidden={interactive ? true : undefined}
        >
          <defs>
            <pattern
              id={objHatchId}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-45)"
            >
              <rect width="8" height="8" fill="#d1fae5" />
              <line x1="0" y1="0" x2="0" y2="8" stroke="#047857" strokeWidth="1.8" opacity="0.3" />
            </pattern>
          </defs>
          {/* Object being measured aligned at 0 */}
          {safeObj > 0 && (
            <g>
              <rect
                x={leftPad}
                y="18"
                width={safeObj * stepW}
                height="26"
                rx="6"
                fill={`url(#${objHatchId})`}
                stroke="#047857"
                strokeWidth="2.4"
              />
              <text
                x={leftPad + (safeObj * stepW) / 2}
                y="35"
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="800"
                fill="#065f46"
              >
                {hideMeasurement ? `${objectLabel}: ?` : `${objectLabel} (${safeObj} ${unit})`}
              </text>
            </g>
          )}

          {/* Ruler body */}
          <rect
            x={leftPad - 8}
            y="58"
            width={rulerW + 16}
            height="50"
            rx="6"
            fill="#fef3c7"
            stroke="#78350f"
            strokeWidth="2.4"
          />

          {Array.from({ length: safeMax + 1 }, (_, i) => {
            const x = leftPad + i * stepW;
            return (
              <g key={i}>
                <line x1={x} y1="58" x2={x} y2="79" stroke="#1e293b" strokeWidth="2.2" />
                {i < safeMax && (
                  <line
                    x1={x + stepW / 2}
                    y1="58"
                    x2={x + stepW / 2}
                    y2="71"
                    stroke="#78350f"
                    strokeWidth="1.3"
                  />
                )}
                <text x={x} y="97" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#1e293b">
                  {i}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {interactive && onChangeUnits && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={safeObj <= 0}
            onClick={() => onChangeUnits(Math.max(0, safeObj - 1))}
            aria-label={`Shorten ${objectLabel} by 1 ${unit}`}
            className="inline-flex min-h-[48px] min-w-[64px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            −1 {unit}
          </button>
          <button
            type="button"
            disabled={safeObj >= safeMax}
            onClick={() => onChangeUnits(Math.min(safeMax, safeObj + 1))}
            aria-label={`Lengthen ${objectLabel} by 1 ${unit}`}
            className="inline-flex min-h-[48px] min-w-[64px] cursor-pointer items-center justify-center rounded-xl border border-emerald-500 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-950 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            +1 {unit}
          </button>
        </div>
      )}
    </div>
  );
}

export type Shape2DKind = 'circle' | 'rectangle' | 'square';
export type Shape3DKind = 'cube' | 'rectangular-prism' | 'cylinder' | 'cone' | 'sphere';

export interface ShapePartitionSvgProps {
  shape: Shape2DKind | Shape3DKind;
  parts?: 1 | 2 | 3 | 4;
  shadedParts?: number;
  highlightFaces?: boolean;
  hideFraction?: boolean;
  interactive?: boolean;
  onTogglePart?: (partIndex: number) => void;
  ariaLabel?: string;
  className?: string;
}

const SHAPE_3D_ATTRS: Record<
  Shape3DKind,
  { title: string; flatFaces: number; curvedSurfaces: number }
> = {
  cube: { title: 'Cube', flatFaces: 6, curvedSurfaces: 0 },
  'rectangular-prism': { title: 'Rectangular Prism', flatFaces: 6, curvedSurfaces: 0 },
  cylinder: { title: 'Cylinder', flatFaces: 2, curvedSurfaces: 1 },
  cone: { title: 'Cone', flatFaces: 1, curvedSurfaces: 1 },
  sphere: { title: 'Sphere', flatFaces: 0, curvedSurfaces: 1 },
};

function isShape3D(shape: Shape2DKind | Shape3DKind): shape is Shape3DKind {
  return shape in SHAPE_3D_ATTRS;
}

function renderCirclePartPath(partIdx: number, totalParts: 1 | 2 | 3 | 4): string {
  const cx = 110;
  const cy = 90;
  const r = 68;
  const startAngle = -Math.PI / 2 + (partIdx * 2 * Math.PI) / totalParts;
  const endAngle = -Math.PI / 2 + ((partIdx + 1) * 2 * Math.PI) / totalParts;
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = totalParts === 1 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

export function ShapePartitionSvg({
  shape,
  parts = 2,
  shadedParts = 0,
  highlightFaces = false,
  hideFraction = false,
  interactive = false,
  onTogglePart,
  ariaLabel,
  className = '',
}: ShapePartitionSvgProps) {
  const uid = useId().replace(/:/g, '');
  const shadePatternId = `sp-shade-${uid}`;
  const flatPatternId = `sp-flat-${uid}`;
  const curvedPatternId = `sp-curved-${uid}`;

  if (isShape3D(shape)) {
    const attr = SHAPE_3D_ATTRS[shape];
    const faceFill = highlightFaces ? `url(#${flatPatternId})` : '#ffffff';
    const faceStroke = highlightFaces ? '#92400e' : '#1e293b';
    const curvedFill = highlightFaces ? `url(#${curvedPatternId})` : '#eef2f6';
    const curvedStroke = highlightFaces ? '#3730a3' : '#1e293b';

    const computedAria =
      ariaLabel ??
      `3D shape ${attr.title}${
        hideFraction
          ? ' with hidden face attributes'
          : `: ${attr.flatFaces} flat faces, ${attr.curvedSurfaces} curved surfaces`
      }`;

    return (
      <div
        className={`inline-flex w-full max-w-[320px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
        role="img"
        aria-label={computedAria}
      >
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
            {attr.title}
          </span>
          {hideFraction ? (
            <span
              aria-label="Unknown shape attributes"
              className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-950"
            >
              Faces: ?
            </span>
          ) : (
            <span className="inline-flex min-h-[28px] items-center rounded-lg border border-indigo-400 bg-indigo-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-indigo-950">
              {attr.flatFaces} flat · {attr.curvedSurfaces} curved
            </span>
          )}
        </div>

        <svg viewBox="0 0 220 180" className="h-40 w-48 select-none" aria-hidden="true">
          <defs>
            <pattern id={flatPatternId} width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="#fef3c7" />
              <circle cx="4" cy="4" r="1.3" fill="#b45309" opacity="0.45" />
            </pattern>
            <pattern
              id={curvedPatternId}
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="7" height="7" fill="#e0e7ff" />
              <line x1="0" y1="0" x2="0" y2="7" stroke="#4338ca" strokeWidth="1.8" opacity="0.35" />
            </pattern>
          </defs>
          {shape === 'cube' && (
            <g>
              <polygon points="55,60 125,60 125,130 55,130" fill={faceFill} stroke={faceStroke} strokeWidth="2.5" />
              <polygon points="55,60 85,35 155,35 125,60" fill={faceFill} stroke={faceStroke} strokeWidth="2.5" />
              <polygon points="125,60 155,35 155,105 125,130" fill={faceFill} stroke={faceStroke} strokeWidth="2.5" />
            </g>
          )}
          {shape === 'rectangular-prism' && (
            <g>
              <polygon points="35,70 135,70 135,130 35,130" fill={faceFill} stroke={faceStroke} strokeWidth="2.5" />
              <polygon points="35,70 70,42 170,42 135,70" fill={faceFill} stroke={faceStroke} strokeWidth="2.5" />
              <polygon points="135,70 170,42 170,102 135,130" fill={faceFill} stroke={faceStroke} strokeWidth="2.5" />
            </g>
          )}
          {shape === 'cylinder' && (
            <g>
              <path
                d="M65 50 L65 130 A45 16 0 0 0 155 130 L155 50 Z"
                fill={curvedFill}
                stroke={curvedStroke}
                strokeWidth="2.5"
              />
              <ellipse cx="110" cy="50" rx="45" ry="16" fill={faceFill} stroke={faceStroke} strokeWidth="2.5" />
              <path
                d="M65 130 A45 16 0 0 1 155 130"
                fill="none"
                stroke={faceStroke}
                strokeWidth="1.6"
                strokeDasharray="4 3"
              />
            </g>
          )}
          {shape === 'cone' && (
            <g>
              <path
                d="M110 26 L62 132 A48 15 0 0 0 158 132 Z"
                fill={curvedFill}
                stroke={curvedStroke}
                strokeWidth="2.5"
              />
              <ellipse cx="110" cy="132" rx="48" ry="15" fill={faceFill} stroke={faceStroke} strokeWidth="2.5" />
            </g>
          )}
          {shape === 'sphere' && (
            <g>
              <circle cx="110" cy="90" r="56" fill={curvedFill} stroke={curvedStroke} strokeWidth="2.8" />
              <ellipse
                cx="110"
                cy="90"
                rx="56"
                ry="18"
                fill="none"
                stroke={curvedStroke}
                strokeWidth="1.6"
                strokeDasharray="5 4"
              />
            </g>
          )}
        </svg>
      </div>
    );
  }

  const safeParts: 1 | 2 | 3 | 4 = parts === 1 || parts === 2 || parts === 3 || parts === 4 ? parts : 2;
  const safeShaded = Math.max(0, Math.min(safeParts, Math.round(shadedParts)));
  const partName =
    safeParts === 1 ? 'Whole' : safeParts === 2 ? 'Halves' : safeParts === 3 ? 'Thirds' : 'Fourths';

  const computedAria =
    ariaLabel ??
    (hideFraction
      ? `${shape} partitioned into ${safeParts} equal ${safeParts === 1 ? 'share' : 'shares'}`
      : `${shape} partitioned into ${safeParts} equal ${partName.toLowerCase()}, ${safeShaded} of ${safeParts} shaded`);

  const rectBounds =
    shape === 'square'
      ? { x: 45, y: 25, w: 130, h: 130 }
      : { x: 24, y: 40, w: 172, h: 100 };

  return (
    <div
      className={`inline-flex w-full max-w-[340px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {hideFraction
            ? `${shape} · ${safeParts} equal ${safeParts === 1 ? 'share' : 'shares'}`
            : `${shape} · ${partName}`}
        </span>
        {hideFraction ? (
          <span
            aria-label="Unknown shaded share"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-rose-400 bg-rose-50 px-2.5 py-0.5 text-xs font-black text-rose-900"
          >
            Shaded: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-rose-400 bg-rose-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-rose-950">
            {safeShaded}/{safeParts}
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 220 180"
        className="h-40 w-48 select-none"
        aria-hidden={interactive ? true : undefined}
      >
        <defs>
          <pattern
            id={shadePatternId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill="#fb7185" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#881337" strokeWidth="2.2" opacity="0.55" />
          </pattern>
        </defs>
        {shape === 'circle' ? (
          safeParts === 1 ? (
            <circle
              cx="110"
              cy="90"
              r="68"
              fill={safeShaded >= 1 ? `url(#${shadePatternId})` : '#ffffff'}
              stroke="#1e293b"
              strokeWidth="2.6"
            />
          ) : (
            Array.from({ length: safeParts }, (_, idx) => {
              const isShaded = idx < safeShaded;
              return (
                <path
                  key={idx}
                  d={renderCirclePartPath(idx, safeParts)}
                  fill={isShaded ? `url(#${shadePatternId})` : '#ffffff'}
                  stroke="#1e293b"
                  strokeWidth="2.6"
                />
              );
            })
          )
        ) : (
          Array.from({ length: safeParts }, (_, idx) => {
            const isShaded = idx < safeShaded;
            if (shape === 'square' && safeParts === 4) {
              const col = idx % 2;
              const row = Math.floor(idx / 2);
              const pw = rectBounds.w / 2;
              const ph = rectBounds.h / 2;
              return (
                <rect
                  key={idx}
                  x={rectBounds.x + col * pw}
                  y={rectBounds.y + row * ph}
                  width={pw}
                  height={ph}
                  fill={isShaded ? `url(#${shadePatternId})` : '#ffffff'}
                  stroke="#1e293b"
                  strokeWidth="2.6"
                />
              );
            }
            const pw = rectBounds.w / safeParts;
            return (
              <rect
                key={idx}
                x={rectBounds.x + idx * pw}
                y={rectBounds.y}
                width={pw}
                height={rectBounds.h}
                fill={isShaded ? `url(#${shadePatternId})` : '#ffffff'}
                stroke="#1e293b"
                strokeWidth="2.6"
              />
            );
          })
        )}
      </svg>

      {interactive && onTogglePart && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {Array.from({ length: safeParts }, (_, idx) => {
            const isShaded = idx < safeShaded;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onTogglePart(idx)}
                aria-pressed={isShaded}
                aria-label={`Part ${idx + 1} of ${safeParts}`}
                className={`inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border-2 px-3 text-xs font-extrabold transition ${
                  isShaded
                    ? 'border-rose-500 bg-rose-100 text-rose-950 hover:bg-rose-200'
                    : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                }`}
              >
                Part {idx + 1}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export type PictureBarRulerSvgProps =
  | ({ kind: 'graph' } & UnscaledGraphSvgProps)
  | ({ kind: 'ruler' } & RulerMeasureSvgProps)
  | ({ kind: 'shape-partition' } & ShapePartitionSvgProps);

export function PictureBarRulerSvg(props: PictureBarRulerSvgProps) {
  if (props.kind === 'graph') {
    const { kind: _kind, ...rest } = props;
    return <UnscaledGraphSvg {...rest} />;
  }
  if (props.kind === 'ruler') {
    const { kind: _kind, ...rest } = props;
    return <RulerMeasureSvg {...rest} />;
  }
  const { kind: _kind, ...rest } = props;
  return <ShapePartitionSvg {...rest} />;
}
