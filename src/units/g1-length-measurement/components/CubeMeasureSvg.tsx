import {
  formatCubesWord,
  type CubeAlignErrorKind,
  type LengthOrderItem,
} from '../../../math/g1LengthMeasurement.ts';

export interface OrderThreeBarsSvgProps {
  items: readonly [LengthOrderItem, LengthOrderItem, LengthOrderItem];
  hideLengths?: boolean;
  highlightIds?: readonly string[];
  ariaLabel?: string;
  className?: string;
}

const BAR_COLORS = [
  { fill: '#eef2f6', stroke: '#334155', text: '#0f172a', badge: 'border-slate-300 bg-slate-100 text-slate-900' },
  { fill: '#fef3c7', stroke: '#b45309', text: '#78350f', badge: 'border-amber-400 bg-amber-100 text-amber-950' },
  { fill: '#e0e7ff', stroke: '#4338ca', text: '#312e81', badge: 'border-indigo-400 bg-indigo-100 text-indigo-950' },
] as const;

export function OrderThreeBarsSvg({
  items,
  hideLengths = false,
  highlightIds = [],
  ariaLabel,
  className = '',
}: OrderThreeBarsSvgProps) {
  const maxLen = Math.max(12, ...items.map((it) => it.lengthCubes));
  const labelW = 92;
  const startX = 104;
  const barAreaW = 356;
  const rightPad = 76;
  const vbW = startX + barAreaW + rightPad;
  const rowH = 44;
  const topPad = 26;
  const vbH = topPad + items.length * rowH + 18;
  const unitW = barAreaW / maxLen;

  const computedAria =
    ariaLabel ??
    `Three objects lined up at the same start mark: ${items
      .map((i) => (hideLengths ? i.label : `${i.label} (${formatCubesWord(i.lengthCubes)})`))
      .join(', ')}`;

  return (
    <div
      className={`min-w-0 w-full max-w-[580px] rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role="img"
      aria-label={computedAria}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Same Start Line Comparison
        </span>
        {hideLengths ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-950">
            Order: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-950">
            3 Distinct Lengths
          </span>
        )}
      </div>

      <div className="min-w-0 overflow-x-auto px-1">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="mx-auto h-auto min-w-[420px] w-full select-none"
          aria-hidden="true"
        >
          {/* Start line guide */}
          <line
            x1={startX}
            y1={topPad - 10}
            x2={startX}
            y2={vbH - 10}
            stroke="#0284c7"
            strokeWidth="2.5"
            strokeDasharray="5 3"
          />
          <text
            x={startX}
            y="14"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="900"
            fill="#0369a1"
          >
            START
          </text>

          {items.map((item, idx) => {
            const palette = BAR_COLORS[idx % BAR_COLORS.length];
            const y = topPad + idx * rowH;
            const barW = Math.max(18, item.lengthCubes * unitW);
            const isHighlighted = highlightIds.includes(item.id);
            return (
              <g key={item.id}>
                <text
                  x={labelW}
                  y={y + 24}
                  textAnchor="end"
                  fontSize="12"
                  fontWeight="800"
                  fill="#1e293b"
                >
                  {item.label}
                </text>
                <rect
                  x={startX}
                  y={y + 7}
                  width={barW}
                  height="26"
                  rx="7"
                  fill={palette.fill}
                  stroke={isHighlighted ? '#047857' : palette.stroke}
                  strokeWidth={isHighlighted ? '3' : '2.2'}
                />
                <text
                  x={startX + barW + 10}
                  y={y + 24}
                  fontSize="11.5"
                  fontWeight="800"
                  fill={palette.text}
                >
                  {hideLengths ? '?' : formatCubesWord(item.lengthCubes)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export interface CubeMeasureSvgProps {
  objectLabel: string;
  objectCubes: number;
  placedCubes: number;
  alignment: CubeAlignErrorKind;
  hideMeasurement?: boolean;
  interactive?: boolean;
  onChangePlacedCubes?: (count: number) => void;
  onChangeAlignment?: (next: CubeAlignErrorKind) => void;
  ariaLabel?: string;
  className?: string;
}

export function CubeMeasureSvg({
  objectLabel,
  objectCubes,
  placedCubes,
  alignment,
  hideMeasurement = false,
  interactive = false,
  onChangePlacedCubes,
  onChangeAlignment,
  ariaLabel,
  className = '',
}: CubeMeasureSvgProps) {
  const safeObj = Math.max(1, Math.min(20, Math.round(objectCubes)));
  const safePlaced = Math.max(0, Math.min(20, Math.round(placedCubes)));
  const maxCols = Math.max(14, safeObj + 2, safePlaced + 2);
  const leftPad = 24;
  const rightPad = 24;
  const cubeW = 30;
  const vbW = leftPad + maxCols * cubeW + rightPad;
  const vbH = 132;

  const isAccurate = alignment === 'aligned' && safePlaced === safeObj;

  const computedAria =
    ariaLabel ??
    `Unit cube measurement of ${objectLabel}: ${safePlaced} cubes placed (${alignment})${
      hideMeasurement ? ', measurement hidden' : `, object is ${formatCubesWord(safeObj)} long`
    }`;

  return (
    <div
      className={`flex min-w-0 w-full max-w-[600px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Unit Cubes End-to-End
        </span>
        {hideMeasurement ? (
          <span
            aria-label="Unknown cube length"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Length: ? cubes
          </span>
        ) : alignment !== 'aligned' ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-rose-400 bg-rose-100 px-2.5 py-0.5 text-xs font-black text-rose-950">
            {alignment === 'gap' ? 'Gaps Between Cubes!' : 'Overlapping Cubes!'}
          </span>
        ) : (
          <span
            className={`inline-flex min-h-[28px] items-center rounded-lg border px-2.5 py-0.5 text-xs font-black tabular-nums ${
              isAccurate
                ? 'border-emerald-400 bg-emerald-100 text-emerald-950'
                : 'border-amber-400 bg-amber-100 text-amber-950'
            }`}
          >
            {objectLabel}: {formatCubesWord(safeObj)} ({safePlaced} placed)
          </span>
        )}
      </div>

      <div className="min-w-0 overflow-x-auto px-1">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="mx-auto h-auto min-w-[420px] w-full select-none"
          aria-hidden={interactive ? true : undefined}
        >
          {/* Start and end alignment guides */}
          <line
            x1={leftPad}
            y1="14"
            x2={leftPad}
            y2="112"
            stroke="#0284c7"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <line
            x1={leftPad + safeObj * cubeW}
            y1="14"
            x2={leftPad + safeObj * cubeW}
            y2="112"
            stroke="#047857"
            strokeWidth="2"
            strokeDasharray="4 3"
          />

          {/* Object bar */}
          <rect
            x={leftPad}
            y="20"
            width={safeObj * cubeW}
            height="28"
            rx="7"
            fill="#d1fae5"
            stroke="#047857"
            strokeWidth="2.2"
          />
          <text
            x={leftPad + (safeObj * cubeW) / 2}
            y="38"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="800"
            fill="#065f46"
          >
            {hideMeasurement ? `${objectLabel}: ?` : `${objectLabel} (${formatCubesWord(safeObj)})`}
          </text>

          {/* Placed cubes */}
          {Array.from({ length: safePlaced }, (_, i) => {
            const stepX =
              alignment === 'gap'
                ? cubeW + 7
                : alignment === 'overlap'
                  ? cubeW - 7
                  : cubeW;
            const x = leftPad + i * stepX;
            const isMisaligned = alignment !== 'aligned';
            const fill = isMisaligned ? '#ffe4e6' : '#fef3c7';
            const stroke = isMisaligned ? '#e11d48' : '#b45309';
            const textColor = isMisaligned ? '#9f1239' : '#78350f';

            return (
              <g key={i}>
                {alignment === 'gap' && i > 0 && (
                  <line
                    x1={x - 5}
                    y1="78"
                    x2={x - 1}
                    y2="78"
                    stroke="#e11d48"
                    strokeWidth="2.4"
                    strokeDasharray="2 2"
                  />
                )}
                <rect
                  x={x}
                  y="64"
                  width={cubeW - 1}
                  height="28"
                  rx="4"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="2"
                />
                <text
                  x={x + (cubeW - 1) / 2}
                  y="82"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="800"
                  fill={textColor}
                >
                  {hideMeasurement ? '' : i + 1}
                </text>
              </g>
            );
          })}

          {safePlaced === 0 && (
            <g>
              <rect
                x={leftPad}
                y="64"
                width={cubeW * 3}
                height="28"
                rx="6"
                fill="#fef3c7"
                stroke="#f59e0b"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
              <text
                x={leftPad + (cubeW * 3) / 2}
                y="82"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="800"
                fill="#92400e"
              >
                Place cubes here
              </text>
            </g>
          )}

          {/* Bottom ruler guide label */}
          <text x={leftPad} y="114" fontSize="10" fontWeight="700" fill="#475569">
            Start at left edge · No gaps · No overlaps
          </text>
        </svg>
      </div>

      {interactive && (onChangePlacedCubes || onChangeAlignment) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {onChangePlacedCubes && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={safePlaced <= 0}
                onClick={() => onChangePlacedCubes(Math.max(0, safePlaced - 1))}
                aria-label="Remove 1 unit cube"
                className="inline-flex min-h-[48px] min-w-[68px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-extrabold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
              >
                −1 Cube
              </button>
              <button
                type="button"
                disabled={safePlaced >= 20}
                onClick={() => onChangePlacedCubes(Math.min(20, safePlaced + 1))}
                aria-label="Add 1 unit cube"
                className="inline-flex min-h-[48px] min-w-[68px] cursor-pointer items-center justify-center rounded-xl border border-amber-500 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
              >
                +1 Cube
              </button>
            </div>
          )}

          {onChangeAlignment && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'aligned', label: 'End-to-End' },
                  { id: 'gap', label: 'Show Gaps' },
                  { id: 'overlap', label: 'Show Overlaps' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeAlignment(opt.id)}
                  aria-pressed={alignment === opt.id}
                  className={`inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-extrabold transition ${
                    alignment === opt.id
                      ? opt.id === 'aligned'
                        ? 'border-sky-700 bg-sky-700 text-white'
                        : 'border-rose-600 bg-rose-600 text-white'
                      : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
