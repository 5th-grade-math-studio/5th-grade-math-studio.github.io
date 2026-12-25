import type { KeyboardEvent } from 'react';
import type { UnitFractionDivSolution } from '../../../math/fractionsOps.ts';

export type UnitDivSvgPart = 'slices' | 'answer';

interface UnitFractionDivSvgProps {
  solution: UnitFractionDivSolution;
  showSlices?: boolean;
  revealAnswer?: boolean;
  spotlightRow?: number | null;
  spotlightPart?: UnitDivSvgPart | null;
  onTogglePart?: (part: UnitDivSvgPart) => void;
}

function handleSvgKey(e: KeyboardEvent<SVGGElement>, fn?: () => void) {
  if (!fn) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fn();
  }
}

export function UnitFractionDivSvg({
  solution,
  showSlices = true,
  revealAnswer = true,
  spotlightRow = null,
  spotlightPart = null,
  onTogglePart,
}: UnitFractionDivSvgProps) {
  const { kind, whole, unitDen } = solution;
  const interactive = Boolean(onTogglePart);

  if (kind === 'whole-by-unit') {
    const barW = 280;
    const barH = 26;
    const gap = 8;
    const startY = 14;
    const svgH = startY + whole * (barH + gap) + 32;
    const sliceW = barW / unitDen;
    const captionY = svgH - 22;

    return (
      <svg
        viewBox={`0 0 360 ${svgH}`}
        className="mx-auto w-full max-w-[430px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
        role="img"
        aria-label={`${whole} divided by 1/${unitDen}`}
      >
        <g
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? (showSlices ? 'Hide bar slices' : `Slice each whole into 1/${unitDen} pieces`) : undefined}
          onClick={interactive ? () => onTogglePart?.('slices') : undefined}
          onKeyDown={interactive ? (e) => handleSvgKey(e, () => onTogglePart?.('slices')) : undefined}
          className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
        >
          {Array.from({ length: whole }).map((_, r) => {
            const y = startY + r * (barH + gap);
            const isSpotlit = spotlightRow !== null && r < spotlightRow;
            return (
              <g key={r}>
                <text x="10" y={y + 18} className="fill-slate-600 text-[11px] font-extrabold">
                  W {r + 1}
                </text>
                {showSlices ? (
                  Array.from({ length: unitDen }).map((__, c) => (
                    <g key={c}>
                      <rect
                        x={52 + c * sliceW}
                        y={y}
                        width={sliceW}
                        height={barH}
                        fill={revealAnswer ? '#a7f3d0' : isSpotlit ? '#fef3c7' : '#f1f5f9'}
                        stroke={isSpotlit ? '#b45309' : '#047857'}
                        strokeWidth={isSpotlit ? '1.8' : '1.2'}
                      />
                      {revealAnswer && (
                        <text
                          x={52 + c * sliceW + sliceW / 2}
                          y={y + 17}
                          textAnchor="middle"
                          className="fill-emerald-950 text-[10px] font-black"
                        >
                          {r * unitDen + c + 1}
                        </text>
                      )}
                    </g>
                  ))
                ) : (
                  <rect
                    x={52}
                    y={y}
                    width={barW}
                    height={barH}
                    fill={isSpotlit ? '#fef3c7' : '#f1f5f9'}
                    stroke={isSpotlit || spotlightPart === 'slices' ? '#b45309' : '#334155'}
                    strokeWidth={isSpotlit || spotlightPart === 'slices' ? '2.2' : '1.4'}
                  />
                )}
                {isSpotlit && (
                  <rect
                    x={50}
                    y={y - 2}
                    width={barW + 4}
                    height={barH + 4}
                    rx={4}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="2"
                  />
                )}
              </g>
            );
          })}
        </g>

        {interactive ? (
          <g
            role="button"
            tabIndex={0}
            aria-label={revealAnswer ? 'Hide answer count' : 'Reveal answer count'}
            onClick={() => onTogglePart?.('answer')}
            onKeyDown={(e) => handleSvgKey(e, () => onTogglePart?.('answer'))}
            className="cursor-pointer focus:outline-none"
          >
            <rect
              x="24"
              y={captionY - 6}
              width="312"
              height="22"
              rx="8"
              fill={revealAnswer ? '#ecfdf5' : '#f8fafc'}
              stroke={spotlightPart === 'answer' || revealAnswer ? '#10b981' : '#94a3b8'}
              strokeWidth="1.3"
              strokeDasharray={revealAnswer ? undefined : '4 3'}
            />
            <text
              x="180"
              y={captionY + 9}
              textAnchor="middle"
              className={revealAnswer ? 'fill-emerald-900 text-[11px] font-extrabold' : 'fill-slate-600 text-[10px] font-bold'}
            >
              {revealAnswer
                ? `${whole} × ${unitDen} = ${whole * unitDen} pieces of size 1/${unitDen}`
                : 'Total pieces: ? (tap to reveal)'}
            </text>
          </g>
        ) : (
          <text x="192" y={svgH - 8} textAnchor="middle" className="fill-emerald-900 text-[11px] font-extrabold">
            {revealAnswer
              ? `${whole} × ${unitDen} = ${whole * unitDen} pieces of size 1/${unitDen}`
              : showSlices
                ? `Count how many 1/${unitDen} pieces fit inside ${whole} wholes`
                : `${whole} uncut whole bars — slice each into 1/${unitDen} pieces`}
          </text>
        )}
      </svg>
    );
  }

  // unit-by-whole: 1/unitDen split into `whole` pieces
  const barW = 280;
  const partW = barW / unitDen;
  const subW = partW / whole;
  return (
    <svg
      viewBox="0 0 360 106"
      className="mx-auto w-full max-w-[430px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
      role="img"
      aria-label={`1/${unitDen} divided by ${whole}`}
    >
      <text x="180" y="18" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">
        1 Whole (amber piece = 1/{unitDen})
      </text>
      <g
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? (showSlices ? 'Hide equal shares' : `Split 1/${unitDen} into ${whole} shares`) : undefined}
        onClick={interactive ? () => onTogglePart?.('slices') : undefined}
        onKeyDown={interactive ? (e) => handleSvgKey(e, () => onTogglePart?.('slices')) : undefined}
        className={interactive ? 'cursor-pointer focus:outline-none' : undefined}
      >
        {Array.from({ length: unitDen }).map((_, i) => (
          <rect
            key={i}
            x={40 + i * partW}
            y="28"
            width={partW}
            height="36"
            fill={i === 0 ? '#fde68a' : '#f1f5f9'}
            stroke={i === 0 && spotlightPart === 'slices' ? '#b45309' : '#334155'}
            strokeWidth={i === 0 && spotlightPart === 'slices' ? '2.4' : '1.5'}
          />
        ))}
        {showSlices &&
          Array.from({ length: whole }).map((_, s) => {
            const isSpotlit = spotlightRow !== null && s < spotlightRow;
            return (
              <rect
                key={s}
                x={40 + s * subW}
                y="28"
                width={subW}
                height="36"
                fill={revealAnswer && s === 0 ? '#10b981' : isSpotlit ? '#fed7aa' : 'none'}
                stroke={isSpotlit ? '#b45309' : '#047857'}
                strokeWidth={isSpotlit ? '1.8' : '1.2'}
                strokeDasharray={s > 0 ? '3 2' : undefined}
              />
            );
          })}
      </g>

      {interactive ? (
        <g
          role="button"
          tabIndex={0}
          aria-label={revealAnswer ? 'Hide slice fraction answer' : 'Reveal slice fraction answer'}
          onClick={() => onTogglePart?.('answer')}
          onKeyDown={(e) => handleSvgKey(e, () => onTogglePart?.('answer'))}
          className="cursor-pointer focus:outline-none"
        >
          <rect
            x="24"
            y="72"
            width="312"
            height="22"
            rx="8"
            fill={revealAnswer ? '#ecfdf5' : '#f8fafc'}
            stroke={spotlightPart === 'answer' || revealAnswer ? '#10b981' : '#94a3b8'}
            strokeWidth="1.3"
            strokeDasharray={revealAnswer ? undefined : '4 3'}
          />
          <text
            x="180"
            y="87"
            textAnchor="middle"
            className={revealAnswer ? 'fill-emerald-900 text-[11px] font-extrabold' : 'fill-slate-600 text-[10px] font-bold'}
          >
            {revealAnswer
              ? `1 green slice = 1/(${unitDen}×${whole}) = 1/${unitDen * whole} of the whole`
              : '1 slice = ? (tap to reveal)'}
          </text>
        </g>
      ) : (
        <text x="180" y="88" textAnchor="middle" className="fill-emerald-900 text-[11px] font-extrabold">
          {revealAnswer
            ? `1 green slice = 1/(${unitDen}×${whole}) = 1/${unitDen * whole} of the whole`
            : showSlices
              ? `Split 1/${unitDen} into ${whole} equal slices`
              : `Start with 1/${unitDen} of the whole bar`}
        </text>
      )}
    </svg>
  );
}
