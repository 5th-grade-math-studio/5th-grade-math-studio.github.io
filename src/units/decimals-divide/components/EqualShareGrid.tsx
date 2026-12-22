import type { DecimalDivisionSolution } from '../../../math/decimalsDivide.ts';

interface EqualShareGridProps {
  solution: DecimalDivisionSolution;
}

const GROUP_COLORS = ['#34d399', '#fbbf24', '#818cf8', '#fb7185', '#2dd4bf'];
const GROUP_BG_CLASS = ['bg-[#34d399]', 'bg-[#fbbf24]', 'bg-[#818cf8]', 'bg-[#fb7185]', 'bg-[#2dd4bf]'];
const GROUP_TEXT = ['text-emerald-900', 'text-amber-900', 'text-indigo-900', 'text-rose-900', 'text-teal-900'];

export function EqualShareGrid({ solution }: EqualShareGridProps) {
  if (!solution.equalShareEligible) return null;

  const { shiftedDivisor: groups, dividendHundredths, shareSizeHundredths } = solution;
  const flatCount = dividendHundredths > 100 ? 2 : 1;

  return (
    <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
          Equal-Sharing Hundredths Model
        </span>
        <span className="tabular-nums text-xs font-bold text-teal-900">
          {dividendHundredths} hundredths ÷ {groups} equal groups = {shareSizeHundredths} hundredths (
          {solution.quotientCompact}) each
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        {Array.from({ length: flatCount }).map((_, flatIdx) => {
          const offset = flatIdx * 100;
          return (
            <svg
              key={flatIdx}
              viewBox="0 0 180 180"
              className="h-[154px] w-[154px] rounded-xl border-2 border-slate-300 bg-white shadow-xs sm:h-[172px] sm:w-[172px]"
              role="img"
              aria-label={`Equal sharing grid flat ${flatIdx + 1}`}
            >
              {Array.from({ length: 100 }).map((_, idx) => {
                const globalIdx = offset + idx;
                const col = Math.floor(idx / 10);
                const row = idx % 10;
                const groupIdx = globalIdx < dividendHundredths ? Math.floor(globalIdx / shareSizeHundredths) : -1;
                const fill = groupIdx >= 0 ? GROUP_COLORS[groupIdx % GROUP_COLORS.length] : '#f8fafc';
                return (
                  <rect
                    key={idx}
                    x={col * 18}
                    y={row * 18}
                    width="18"
                    height="18"
                    fill={fill}
                    stroke="#cbd5e1"
                    strokeWidth="0.7"
                  />
                );
              })}
            </svg>
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5">
        {Array.from({ length: groups }).map((_, g) => (
          <span key={g} className={`inline-flex items-center gap-1.5 text-xs font-bold ${GROUP_TEXT[g % GROUP_TEXT.length]}`}>
            <span
              className={`h-3.5 w-3.5 rounded border border-black/20 ${GROUP_BG_CLASS[g % GROUP_BG_CLASS.length]}`}
            />
            Group {g + 1}: {solution.quotientCompact}
          </span>
        ))}
      </div>
    </div>
  );
}
