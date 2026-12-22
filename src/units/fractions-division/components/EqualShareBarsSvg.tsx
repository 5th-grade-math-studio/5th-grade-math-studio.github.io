import type { FairShareSolution, WholeTimesFractionSolution } from '../../../math/fractionsDivision.ts';

const PERSON_COLORS = ['#6ee7b7', '#fde68a', '#c7d2fe', '#fecdd3', '#99f6e4', '#fed7aa', '#d8b4fe', '#bae6fd'];

interface EqualShareBarsSvgProps {
  fairShare?: FairShareSolution;
  wholeFrac?: WholeTimesFractionSolution;
  showSlices?: boolean;
  highlightPerson?: boolean;
  revealAnswer?: boolean;
  visibleGroups?: number;
}

export function EqualShareBarsSvg({
  fairShare,
  wholeFrac,
  showSlices = true,
  highlightPerson = true,
  revealAnswer = true,
  visibleGroups,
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
    const fairCaption = !showSlices
      ? `${sandwiches} whole bar${sandwiches === 1 ? '' : 's'} ready to share among ${people} people`
      : highlightPerson
        ? `1 person gets green: 1/${people} from each bar = ${fairRaw}${
            fairShare.mixedLabel === fairRaw ? '' : ` (${fairShare.mixedLabel})`
          }`
        : `${sandwiches} whole bar${sandwiches === 1 ? '' : 's'} split into ${people} equal shares`;

    return (
      <div className="space-y-2.5">
        <svg
          viewBox={`0 0 368 ${svgH}`}
          className="mx-auto w-full max-w-[440px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
          role="img"
          aria-label={`${sandwiches} sandwiches shared among ${people} people`}
        >
          {Array.from({ length: rows }).map((_, r) => {
            const y = startY + r * (barH + gap);
            const sliceW = barW / people;
            return (
              <g key={r}>
                <text x="10" y={y + 18} className="fill-slate-600 text-[11px] font-extrabold">
                  Bar {r + 1}
                </text>
                <rect x={startX} y={y} width={barW} height={barH} rx="6" fill="#f1f5f9" stroke="#334155" strokeWidth="1.6" />
                {showSlices &&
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
                  })}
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
    const wholeCaption = !revealAnswer
      ? visibleGroups === 1
        ? `1 copy of ${frac.num}/${frac.den} — count the shaded 1/${frac.den} pieces`
        : `${whole} copies of ${frac.num}/${frac.den} — count the shaded 1/${frac.den} pieces`
      : `${totalPieces} shaded pieces of 1/${frac.den} = ${rawFracLabel}${
          wholeFrac.mixedLabel === rawFracLabel ? '' : ` (${wholeFrac.mixedLabel})`
        }`;
    const svgH = startY + shownWholes * (barH + gap) + 26;

    return (
      <svg
        viewBox={`0 0 360 ${svgH}`}
        className="mx-auto w-full max-w-[440px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
        role="img"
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
                const filled = globalIdx < shadedPieces;
                const copyIdx = Math.floor(globalIdx / frac.num);
                return (
                  <rect
                    key={p}
                    x={startX + p * sliceW}
                    y={y}
                    width={sliceW}
                    height={barH}
                    fill={filled ? PERSON_COLORS[copyIdx % PERSON_COLORS.length] : '#f8fafc'}
                    stroke="#334155"
                    strokeWidth="1.2"
                  />
                );
              })}
            </g>
          );
        })}
        <text x="196" y={svgH - 8} textAnchor="middle" className="fill-teal-900 text-[11px] font-extrabold">
          {wholeCaption}
        </text>
      </svg>
    );
  }

  return null;
}
