import type { FairShareSolution, WholeTimesFractionSolution } from '../../../math/fractionsDivision.ts';

const PERSON_COLORS = ['#6ee7b7', '#fde68a', '#c7d2fe', '#fecdd3', '#99f6e4', '#fed7aa', '#d8b4fe', '#bae6fd'];

interface EqualShareBarsSvgProps {
  fairShare?: FairShareSolution;
  wholeFrac?: WholeTimesFractionSolution;
  showSlices?: boolean;
  highlightPerson?: boolean;
  revealAnswer?: boolean;
  visibleGroups?: number;
  revealedBars?: boolean[];
  onToggleBar?: (idx: number) => void;
  revealedGroups?: boolean[];
  onToggleGroup?: (groupIdx: number) => void;
  spotlightIndex?: number | null;
  captionOverride?: string;
}

export function EqualShareBarsSvg({
  fairShare,
  wholeFrac,
  showSlices = true,
  highlightPerson = true,
  revealAnswer = true,
  visibleGroups,
  revealedBars,
  onToggleBar,
  revealedGroups,
  onToggleGroup,
  spotlightIndex = null,
  captionOverride,
}: EqualShareBarsSvgProps) {
  if (fairShare) {
    const { sandwiches, people } = fairShare;
    const rows = Math.min(sandwiches, 8);
    const barW = 280;
    const barH = 26;
    const gap = 10;
    const startX = 64;
    const startY = 18;
    const svgH = startY + rows * (barH + gap) + 28;
    const fairRaw = `${fairShare.sandwiches}/${people}`;

    const isBarRevealed = (idx: number) => (revealedBars ? Boolean(revealedBars[idx]) : true);
    const revealedCount = revealedBars
      ? Array.from({ length: rows }).filter((_, idx) => Boolean(revealedBars[idx])).length
      : rows;
    const allBarsRevealed = revealedCount === rows;

    const defaultCaption = !allBarsRevealed
      ? revealedCount === 0
        ? showSlices
          ? `Tap any bar to reveal its 1/${people} share`
          : `Tap any bar (or Reveal All) to slice and share`
        : `Revealed ${revealedCount} of ${sandwiches} bar${sandwiches === 1 ? '' : 's'} — tap remaining ${
            sandwiches - revealedCount === 1 ? 'bar' : 'bars'
          }`
      : !showSlices
        ? `${sandwiches} whole bar${sandwiches === 1 ? '' : 's'} ready to share among ${people} people`
        : highlightPerson
          ? `1 person gets green: 1/${people} from each bar = ${fairRaw}${
              fairShare.mixedLabel === fairRaw ? '' : ` (${fairShare.mixedLabel})`
            }`
          : `${sandwiches} whole bar${sandwiches === 1 ? '' : 's'} split into ${people} equal shares`;

    const fairCaption = captionOverride ?? defaultCaption;

    const interactiveAny = Boolean(onToggleBar);
    return (
      <div className="space-y-2.5">
        <svg
          viewBox={`0 0 368 ${svgH}`}
          className="mx-auto w-full max-w-[440px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
          role={interactiveAny ? 'group' : 'img'}
          aria-label={`${sandwiches} sandwiches shared among ${people} people`}
        >
          {Array.from({ length: rows }).map((_, r) => {
            const y = startY + r * (barH + gap);
            const sliceW = barW / people;
            const revealed = isBarRevealed(r);
            const isSpotlit = spotlightIndex === r;
            const interactive = Boolean(onToggleBar);

            return (
              <g
                key={r}
                onClick={interactive ? () => onToggleBar?.(r) : undefined}
                onKeyDown={
                  interactive
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onToggleBar?.(r);
                        }
                      }
                    : undefined
                }
                role={interactive ? 'button' : undefined}
                tabIndex={interactive ? 0 : undefined}
                aria-label={interactive ? `Bar ${r + 1}: ${revealed ? 'revealed' : 'hidden'}, click to toggle` : undefined}
                className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
              >
                <text
                  x="10"
                  y={y + 18}
                  className={`text-[11px] font-extrabold ${isSpotlit ? 'fill-amber-700' : 'fill-slate-600'}`}
                >
                  Bar {r + 1}
                </text>
                {isSpotlit && (
                  <rect
                    x={startX - 3}
                    y={y - 3}
                    width={barW + 6}
                    height={barH + 6}
                    rx="8"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2.4"
                  />
                )}
                <rect
                  x={startX}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="6"
                  fill={revealed ? '#f1f5f9' : '#f8fafc'}
                  stroke={revealed ? '#334155' : '#94a3b8'}
                  strokeWidth="1.6"
                  strokeDasharray={revealed ? undefined : '5 3'}
                />
                {!revealed ? (
                  <text
                    x={startX + barW / 2}
                    y={y + 17}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px] font-extrabold"
                  >
                    ? (tap to reveal)
                  </text>
                ) : (
                  showSlices &&
                  Array.from({ length: people }).map((__, p) => {
                    const fill = highlightPerson && p === 0 ? '#10b981' : PERSON_COLORS[p % PERSON_COLORS.length];
                    return (
                      <rect
                        key={p}
                        x={startX + p * sliceW}
                        y={y}
                        width={sliceW}
                        height={barH}
                        fill={fill}
                        fillOpacity={highlightPerson && p > 0 ? 0.35 : 0.95}
                        stroke="#334155"
                        strokeWidth="1"
                      />
                    );
                  })
                )}
              </g>
            );
          })}
          {sandwiches > rows && (
            <text x="204" y={svgH - 22} textAnchor="middle" className="fill-slate-500 text-[10px] font-bold">
              + {sandwiches - rows} more sandwich{sandwiches - rows === 1 ? '' : 'es'}
            </text>
          )}
          <text x="204" y={svgH - 8} textAnchor="middle" className="fill-emerald-900 text-[11px] font-extrabold">
            {fairCaption}
          </text>
        </svg>
      </div>
    );
  }

  if (wholeFrac) {
    const { whole, frac } = wholeFrac;
    const totalWholes = Math.max(1, Math.ceil((whole * frac.num) / frac.den));
    const shownWholes = Math.min(totalWholes, 6);
    const barW = 280;
    const barH = 30;
    const gap = 12;
    const startX = 56;
    const startY = 18;
    const totalPieces = whole * frac.num;
    const shownGroups = visibleGroups !== undefined ? Math.min(whole, Math.max(0, visibleGroups)) : whole;
    const shadedPieces = shownGroups * frac.num;
    const rawFracLabel = `${totalPieces}/${frac.den}`;

    const isGroupRevealed = (groupIdx: number) =>
      revealedGroups ? Boolean(revealedGroups[groupIdx]) : groupIdx < shownGroups;
    const revealedGroupCount = revealedGroups
      ? Array.from({ length: whole }).filter((_, idx) => Boolean(revealedGroups[idx])).length
      : shownGroups;

    const defaultCaption = !revealAnswer
      ? revealedGroups
        ? revealedGroupCount === 0
          ? `Tap any copy chip below (or Reveal All) to shade ${frac.num}/${frac.den} ${
              whole === 1 ? 'group' : 'groups'
            }`
          : `Shaded ${revealedGroupCount} of ${whole} ${whole === 1 ? 'copy' : 'copies'} of ${frac.num}/${frac.den}`
        : visibleGroups === 1
          ? `1 copy of ${frac.num}/${frac.den} — count the shaded 1/${frac.den} ${
              frac.num === 1 ? 'piece' : 'pieces'
            }`
          : `${whole} ${whole === 1 ? 'copy' : 'copies'} of ${frac.num}/${frac.den} — count the shaded 1/${frac.den} ${
              totalPieces === 1 ? 'piece' : 'pieces'
            }`
      : `${totalPieces} shaded ${totalPieces === 1 ? 'piece' : 'pieces'} of 1/${frac.den} = ${rawFracLabel}${
          wholeFrac.mixedLabel === rawFracLabel ? '' : ` (${wholeFrac.mixedLabel})`
        }`;

    const wholeCaption = captionOverride ?? defaultCaption;

    // Interactive group strip inside SVG when onToggleGroup is provided (e.g., Explore click-to-reveal)
    const showGroupChips = Boolean(onToggleGroup);
    const chipsY = startY + shownWholes * (barH + gap) + 2;
    const svgH = startY + shownWholes * (barH + gap) + (showGroupChips ? 54 : 26);

    return (
      <svg
        viewBox={`0 0 360 ${svgH}`}
        className="mx-auto w-full max-w-[440px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
        role={showGroupChips ? 'group' : 'img'}
        aria-label={`${whole} times ${frac.num}/${frac.den}`}
      >
        {Array.from({ length: shownWholes }).map((_, wIdx) => {
          const y = startY + wIdx * (barH + gap);
          const sliceW = barW / frac.den;
          return (
            <g key={wIdx}>
              <text x="8" y={y + 20} className="fill-slate-600 text-[11px] font-extrabold">
                W {wIdx + 1}
              </text>
              {Array.from({ length: frac.den }).map((__, p) => {
                const globalIdx = wIdx * frac.den + p;
                const copyIdx = Math.floor(globalIdx / frac.num);
                const belongsToShownCopy = globalIdx < shadedPieces && copyIdx < whole;
                const filled = belongsToShownCopy && isGroupRevealed(copyIdx);
                const isSpotlit = belongsToShownCopy && spotlightIndex === copyIdx;
                const canClickPiece = Boolean(onToggleGroup) && belongsToShownCopy;

                return (
                  <rect
                    key={p}
                    x={startX + p * sliceW}
                    y={y}
                    width={sliceW}
                    height={barH}
                    fill={filled ? PERSON_COLORS[copyIdx % PERSON_COLORS.length] : '#f8fafc'}
                    stroke={isSpotlit ? '#d97706' : filled ? '#334155' : '#94a3b8'}
                    strokeWidth={isSpotlit ? '2.4' : '1.2'}
                    strokeDasharray={belongsToShownCopy && !filled ? '3 2' : undefined}
                    onClick={canClickPiece ? () => onToggleGroup?.(copyIdx) : undefined}
                    className={canClickPiece ? 'cursor-pointer' : undefined}
                  />
                );
              })}
            </g>
          );
        })}

        {showGroupChips && (
          <g>
            {Array.from({ length: whole }).map((_, gIdx) => {
              const chipGap = 6;
              const chipW = Math.min(52, (barW - chipGap * (whole - 1)) / whole);
              const totalRowW = whole * chipW + (whole - 1) * chipGap;
              const rowStartX = startX + (barW - totalRowW) / 2;
              const x = rowStartX + gIdx * (chipW + chipGap);
              const revealed = isGroupRevealed(gIdx);
              const isSpotlit = spotlightIndex === gIdx;
              return (
                <g
                  key={gIdx}
                  onClick={() => onToggleGroup?.(gIdx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onToggleGroup?.(gIdx);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Copy ${gIdx + 1} of ${frac.num}/${frac.den}: ${revealed ? 'revealed' : 'hidden'}, click to toggle`}
                  className="cursor-pointer focus:outline-none"
                >
                  <rect
                    x={x}
                    y={chipsY}
                    width={chipW}
                    height={22}
                    rx="6"
                    fill={revealed ? PERSON_COLORS[gIdx % PERSON_COLORS.length] : '#f8fafc'}
                    stroke={isSpotlit ? '#d97706' : revealed ? '#334155' : '#64748b'}
                    strokeWidth={isSpotlit ? '2.2' : '1.3'}
                    strokeDasharray={revealed ? undefined : '4 3'}
                  />
                  <text
                    x={x + chipW / 2}
                    y={chipsY + 14.5}
                    textAnchor="middle"
                    className="fill-slate-800 text-[10px] font-extrabold"
                  >
                    {revealed ? `${frac.num}/${frac.den}` : `? #${gIdx + 1}`}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        <text x="196" y={svgH - 8} textAnchor="middle" className="fill-teal-900 text-[11px] font-extrabold">
          {wholeCaption}
        </text>
      </svg>
    );
  }

  return null;
}
