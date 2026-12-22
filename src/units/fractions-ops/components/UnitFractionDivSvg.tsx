import type { UnitFractionDivSolution } from '../../../math/fractionsOps.ts';

interface UnitFractionDivSvgProps {
  solution: UnitFractionDivSolution;
  showSlices?: boolean;
  revealAnswer?: boolean;
}

export function UnitFractionDivSvg({
  solution,
  showSlices = true,
  revealAnswer = true,
}: UnitFractionDivSvgProps) {
  const { kind, whole, unitDen } = solution;

  if (kind === 'whole-by-unit') {
    const barW = 280;
    const barH = 26;
    const gap = 8;
    const startY = 14;
    const svgH = startY + whole * (barH + gap) + 24;
    const sliceW = barW / unitDen;

    return (
      <svg
        viewBox={`0 0 360 ${svgH}`}
        className="mx-auto w-full max-w-[430px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
        role="img"
        aria-label={`${whole} divided by 1/${unitDen}`}
      >
        {Array.from({ length: whole }).map((_, r) => {
          const y = startY + r * (barH + gap);
          return (
            <g key={r}>
              <text x="10" y={y + 18} className="fill-slate-600 text-[11px] font-extrabold">W {r + 1}</text>
              {showSlices ? (
                Array.from({ length: unitDen }).map((__, c) => (
                  <g key={c}>
                    <rect
                      x={52 + c * sliceW}
                      y={y}
                      width={sliceW}
                      height={barH}
                      fill={revealAnswer ? '#a7f3d0' : '#f1f5f9'}
                      stroke="#047857"
                      strokeWidth="1.2"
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
                  fill="#f1f5f9"
                  stroke="#334155"
                  strokeWidth="1.4"
                />
              )}
            </g>
          );
        })}
        <text x="192" y={svgH - 7} textAnchor="middle" className="fill-emerald-900 text-[11px] font-extrabold">
          {revealAnswer
            ? `${whole} × ${unitDen} = ${whole * unitDen} pieces of size 1/${unitDen}`
            : showSlices
              ? `Count how many 1/${unitDen} pieces fit inside ${whole} wholes`
              : `${whole} uncut whole bars — slice each into 1/${unitDen} pieces`}
        </text>
      </svg>
    );
  }

  // unit-by-whole: 1/unitDen split into `whole` pieces
  const barW = 280;
  const partW = barW / unitDen;
  const subW = partW / whole;
  return (
    <svg
      viewBox="0 0 360 98"
      className="mx-auto w-full max-w-[430px] select-none rounded-2xl border border-[var(--border-warm)] bg-white p-1"
      role="img"
      aria-label={`1/${unitDen} divided by ${whole}`}
    >
      <text x="180" y="18" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">
        1 Whole (amber piece = 1/{unitDen})
      </text>
      {Array.from({ length: unitDen }).map((_, i) => (
        <rect
          key={i}
          x={40 + i * partW}
          y="28"
          width={partW}
          height="36"
          fill={i === 0 ? '#fde68a' : '#f1f5f9'}
          stroke="#334155"
          strokeWidth="1.5"
        />
      ))}
      {showSlices &&
        Array.from({ length: whole }).map((_, s) => (
          <rect
            key={s}
            x={40 + s * subW}
            y="28"
            width={subW}
            height="36"
            fill={revealAnswer && s === 0 ? '#10b981' : 'none'}
            stroke="#047857"
            strokeWidth="1.2"
            strokeDasharray={s > 0 ? '3 2' : undefined}
          />
        ))}
      <text x="180" y="84" textAnchor="middle" className="fill-emerald-900 text-[11px] font-extrabold">
        {revealAnswer
          ? `1 green slice = 1/(${unitDen}×${whole}) = 1/${unitDen * whole} of the whole`
          : showSlices
            ? `Split 1/${unitDen} into ${whole} equal slices`
            : `Start with 1/${unitDen} of the whole bar`}
      </text>
    </svg>
  );
}
