export interface TallyCategory {
  label: string;
  count: number;
}

export interface TallyChartSvgProps {
  title?: string;
  categories: ReadonlyArray<TallyCategory>;
  maxCount?: number;
  hideCounts?: boolean;
  interactive?: boolean;
  onSetCategoryCount?: (index: number, nextCount: number) => void;
  ariaLabel?: string;
  className?: string;
}

function renderTallyGroup(
  groupIndex: number,
  marksInGroup: number,
  startX: number,
  topY: number,
  strokeColor: string
) {
  const gx = startX + groupIndex * 46;
  const verticalCount = Math.min(4, marksInGroup);
  const hasSlash = marksInGroup === 5;

  return (
    <g key={groupIndex}>
      {Array.from({ length: verticalCount }, (_, idx) => {
        const x = gx + idx * 8;
        return (
          <line
            key={idx}
            x1={x}
            y1={topY + 4}
            x2={x}
            y2={topY + 26}
            stroke={strokeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        );
      })}
      {hasSlash && (
        <line
          x1={gx - 4}
          y1={topY + 24}
          x2={gx + 28}
          y2={topY + 6}
          stroke="#0284c7"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

export function TallyChartSvg({
  title = 'Class Tally Chart',
  categories,
  maxCount = 9,
  hideCounts = false,
  interactive = false,
  onSetCategoryCount,
  ariaLabel,
  className = '',
}: TallyChartSvgProps) {
  const safeMax = Math.max(5, maxCount);
  const rowH = 48;
  const topPad = 32;
  const labelW = 108;
  const tallyW = 190;
  const totalColW = 66;
  const vbW = labelW + tallyW + totalColW;
  const vbH = topPad + Math.max(1, categories.length) * rowH + 12;

  const computedAria =
    ariaLabel ??
    `Tally chart titled ${title} with ${categories.length} categories${
      hideCounts ? ', totals hidden' : ''
    }`;

  return (
    <div
      className={`flex w-full max-w-[520px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {title} (Tally Marks)
        </span>
        {hideCounts && (
          <span
            aria-label="Hidden tally totals"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-amber-500 bg-amber-50 px-2.5 py-0.5 text-xs font-black text-amber-950"
          >
            Totals: ?
          </span>
        )}
      </div>

      <div className="min-w-0 overflow-x-auto px-1">
        <div className="flex justify-start sm:justify-center">
          <svg
            viewBox={`0 0 ${vbW} ${vbH}`}
            className="h-auto w-full min-w-[300px] max-w-[440px] select-none"
            aria-hidden={interactive ? true : undefined}
          >
            <rect
              x="4"
              y="4"
              width={vbW - 8}
              height={vbH - 8}
              rx="12"
              fill="#faf7f2"
              stroke="#cbd5e1"
              strokeWidth="2"
            />
            <text x="16" y="23" fontSize="11" fontWeight="800" fill="#475569">
              CATEGORY
            </text>
            <text x={labelW + 10} y="23" fontSize="11" fontWeight="800" fill="#475569">
              TALLIES (5-BUNDLES)
            </text>
            <text
              x={labelW + tallyW + totalColW / 2 - 4}
              y="23"
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill="#475569"
            >
              TOTAL
            </text>

            <line x1="4" y1={topPad} x2={vbW - 4} y2={topPad} stroke="#cbd5e1" strokeWidth="1.5" />
            <line x1={labelW} y1="4" x2={labelW} y2={vbH - 4} stroke="#cbd5e1" strokeWidth="1.5" />
            <line
              x1={labelW + tallyW}
              y1="4"
              x2={labelW + tallyW}
              y2={vbH - 4}
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />

            {categories.map((cat, idx) => {
              const count = Math.max(0, Math.min(safeMax, Math.round(cat.count)));
              const y = topPad + idx * rowH;
              const fullBundles = Math.floor(count / 5);
              const rem = count % 5;
              const totalCenterX = labelW + tallyW + totalColW / 2 - 4;
              const midY = y + rowH / 2;

              return (
                <g key={`${cat.label}-${idx}`}>
                  {idx > 0 && (
                    <line
                      x1="4"
                      y1={y}
                      x2={vbW - 4}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1.2"
                    />
                  )}
                  <text
                    x="16"
                    y={midY + 4}
                    fontSize="13"
                    fontWeight="800"
                    fill="#1e293b"
                  >
                    {cat.label}
                  </text>

                  {Array.from({ length: fullBundles }, (_, gIdx) =>
                    renderTallyGroup(gIdx, 5, labelW + 16, y + 9, '#1e293b')
                  )}
                  {rem > 0 &&
                    renderTallyGroup(fullBundles, rem, labelW + 16, y + 9, '#1e293b')}

                  <rect
                    x={totalCenterX - 18}
                    y={midY - 14}
                    width="36"
                    height="28"
                    rx="7"
                    fill={hideCounts ? '#fef3c7' : '#d1fae5'}
                    stroke={hideCounts ? '#d97706' : '#059669'}
                    strokeWidth="1.8"
                    strokeDasharray={hideCounts ? '4 3' : undefined}
                  />
                  <text
                    x={totalCenterX}
                    y={midY + 5}
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="900"
                    fill={hideCounts ? '#78350f' : '#065f46'}
                  >
                    {hideCounts ? '?' : count}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {interactive && onSetCategoryCount && (
        <div className="flex flex-col gap-1.5">
          {categories.map((cat, idx) => {
            const count = Math.max(0, Math.min(safeMax, Math.round(cat.count)));
            return (
              <div
                key={`${cat.label}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/75 px-2.5 py-1.5"
              >
                <span className="text-xs font-extrabold text-slate-800">
                  {cat.label}: {hideCounts ? '?' : count}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetCategoryCount(idx, Math.max(1, count - 1))}
                    disabled={count <= 1}
                    aria-label={`Remove 1 from ${cat.label}`}
                    className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white text-sm font-black text-slate-900 hover:bg-slate-100 disabled:opacity-45"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetCategoryCount(idx, Math.min(safeMax, count + 1))}
                    disabled={count >= safeMax}
                    aria-label={`Add 1 to ${cat.label}`}
                    className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-sky-400 bg-sky-50 text-sm font-black text-sky-900 hover:bg-sky-100 disabled:opacity-45"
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
