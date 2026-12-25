import {
  buildConversionTableRows,
  type UnitConversionSpec,
} from '../../../math/g4ComparisonMeasurement.ts';

interface ConversionEquivalenceViewProps {
  spec: UnitConversionSpec;
  major: number;
  minor?: number;
  hideTargetResult?: boolean;
  revealTable?: boolean;
  revealIntermediate?: boolean;
}

export function ConversionEquivalenceView({
  spec,
  major,
  minor = 0,
  hideTargetResult = false,
  revealTable = true,
  revealIntermediate = true,
}: ConversionEquivalenceViewProps) {
  const safeMajor = Math.max(1, major);
  const safeMinor = Math.max(0, minor);
  const rows = buildConversionTableRows(spec.id, safeMajor);
  const majorConverted = safeMajor * spec.factor;
  const total = majorConverted + safeMinor;

  return (
    <div className="grid min-w-0 gap-4 @min-[900px]:grid-cols-[1.15fr_1fr]">
      {/* Left: Two-Column Measurement Equivalence Table */}
      <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 @min-[640px]:p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[var(--ink)]">
            Two-Column Equivalence Table
          </h3>
          <span className="role-amber tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-black">
            Rule: × {spec.factor.toLocaleString('en-US')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center text-sm">
            <thead>
              <tr className="bg-[var(--surface-strip)]">
                <th className="border border-[var(--border-warm)] px-3 py-2 text-xs font-black uppercase tracking-wide text-[var(--ink)]">
                  {spec.fromPlural} ({spec.fromUnit})
                </th>
                <th className="border border-[var(--border-warm)] px-2 py-2 text-xs font-black text-amber-800">
                  Rule
                </th>
                <th className="border border-[var(--border-warm)] px-3 py-2 text-xs font-black uppercase tracking-wide text-[var(--ink)]">
                  {spec.toPlural} ({spec.toUnit})
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const maskTarget = row.isTarget && hideTargetResult && (!revealIntermediate || safeMinor === 0);
                const showRowVal = revealTable || row.fromAmount === 1;
                return (
                  <tr
                    key={row.fromAmount}
                    className={row.isTarget ? 'bg-indigo-50/75 font-black' : 'bg-white'}
                  >
                    <td className="tabular-nums border border-[var(--border-warm)] px-3 py-2 font-extrabold text-[var(--ink)]">
                      {row.fromAmount} {spec.fromUnit}
                    </td>
                    <td className="tabular-nums border border-[var(--border-warm)] px-2 py-2 text-xs font-bold text-amber-800">
                      × {spec.factor.toLocaleString('en-US')}
                    </td>
                    <td className="tabular-nums border border-[var(--border-warm)] px-3 py-2">
                      {maskTarget ? (
                        <span className="inline-flex min-w-[54px] items-center justify-center rounded-lg border-2 border-dashed border-emerald-400/80 bg-emerald-50/40 px-2 py-0.5 text-xs font-black text-emerald-800">
                          ? {spec.toUnit}
                        </span>
                      ) : !showRowVal ? (
                        <span className="text-xs font-bold text-[var(--ink-soft)]">…</span>
                      ) : (
                        <span className={row.isTarget ? 'text-indigo-900' : 'font-bold text-[var(--ink)]'}>
                          {row.toAmount.toLocaleString('en-US')} {spec.toUnit}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mixed-unit or pure equation summary */}
        <div className="mt-3 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-2.5 text-center">
          {safeMinor > 0 ? (
            <div className="tabular-nums flex flex-wrap items-center justify-center gap-1.5 text-xs font-extrabold @min-[640px]:text-sm">
              <span className="role-slate rounded-lg border px-2 py-0.5">
                {safeMajor} {spec.fromUnit}
              </span>
              <span>+</span>
              <span className="role-indigo rounded-lg border px-2 py-0.5">
                {safeMinor} {spec.toUnit}
              </span>
              <span>=</span>
              <span className="role-amber rounded-lg border px-2 py-0.5">
                {hideTargetResult && !revealIntermediate
                  ? `${safeMajor} × ${spec.factor}`
                  : `${majorConverted.toLocaleString('en-US')} ${spec.toUnit}`}
              </span>
              <span>+</span>
              <span className="role-indigo rounded-lg border px-2 py-0.5">
                {safeMinor} {spec.toUnit}
              </span>
              <span>=</span>
              {hideTargetResult ? (
                <span className="rounded-lg border-2 border-dashed border-emerald-400/80 bg-emerald-50/50 px-2.5 py-0.5 font-black text-emerald-900">
                  ? {spec.toUnit}
                </span>
              ) : (
                <span className="role-emerald rounded-lg border-2 px-2.5 py-0.5 font-black">
                  {total.toLocaleString('en-US')} {spec.toUnit}
                </span>
              )}
            </div>
          ) : (
            <div className="tabular-nums flex flex-wrap items-center justify-center gap-1.5 text-xs font-extrabold @min-[640px]:text-sm">
              <span className="role-slate rounded-lg border px-2 py-0.5">
                {safeMajor} {spec.fromUnit}
              </span>
              <span>×</span>
              <span className="role-amber rounded-lg border px-2 py-0.5">
                {spec.factor.toLocaleString('en-US')}
              </span>
              <span>=</span>
              {hideTargetResult ? (
                <span className="rounded-lg border-2 border-dashed border-emerald-400/80 bg-emerald-50/50 px-2.5 py-0.5 font-black text-emerald-900">
                  ? {spec.toUnit}
                </span>
              ) : (
                <span className="role-emerald rounded-lg border-2 px-2.5 py-0.5 font-black">
                  {total.toLocaleString('en-US')} {spec.toUnit}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: SVG Conversion Ladder */}
      <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 @min-[640px]:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[var(--ink)]">Conversion Ladder</h3>
          <span className="role-indigo rounded-full border px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide">
            {spec.domain}
          </span>
        </div>

        <div className="flex justify-center">
          <svg
            width={280}
            height={196}
            viewBox="0 0 280 196"
            role="img"
            aria-label={`Conversion ladder: 1 ${spec.fromUnit} times ${spec.factor} equals ${spec.factor} ${spec.toUnit}`}
            className="h-auto w-full max-w-[280px]"
          >
            {/* Top Step: Larger Unit */}
            <rect
              x="24"
              y="14"
              width="232"
              height="48"
              rx="12"
              fill="#eef2f6"
              stroke="#475569"
              strokeWidth="1.75"
            />
            <text x="140" y="34" textAnchor="middle" fontSize="11" fontWeight="800" fill="#475569">
              LARGER UNIT
            </text>
            <text x="140" y="52" textAnchor="middle" fontSize="15" fontWeight="900" fill="#0f172a">
              1 {spec.fromUnit} ({spec.fromPlural})
            </text>

            {/* Down Arrow + Multiply Pill */}
            <line x1="88" y1="62" x2="88" y2="122" stroke="#d97706" strokeWidth="3" />
            <polygon points="88,132 81,119 95,119" fill="#d97706" />

            <rect
              x="104"
              y="78"
              width="144"
              height="34"
              rx="17"
              fill="#fef3c7"
              stroke="#f59e0b"
              strokeWidth="1.75"
            />
            <text x="176" y="99" textAnchor="middle" fontSize="13" fontWeight="900" fill="#92400e">
              Multiply × {spec.factor.toLocaleString('en-US')}
            </text>

            {/* Bottom Step: Smaller Unit */}
            <rect
              x="24"
              y="134"
              width="232"
              height="48"
              rx="12"
              fill="#e0e7ff"
              stroke="#4f46e5"
              strokeWidth="1.75"
            />
            <text x="140" y="154" textAnchor="middle" fontSize="11" fontWeight="800" fill="#3730a3">
              SMALLER UNIT (MORE PIECES)
            </text>
            <text x="140" y="172" textAnchor="middle" fontSize="15" fontWeight="900" fill="#1e1b4b">
              {spec.factor.toLocaleString('en-US')} {spec.toUnit} ({spec.toPlural})
            </text>
          </svg>
        </div>

        <p className="mt-2 rounded-xl border border-indigo-200/70 bg-indigo-50/50 px-3 py-2 text-center text-xs font-bold text-indigo-950">
          Larger unit → Smaller unit means <span className="font-black">MORE</span> smaller pieces, so{' '}
          <span className="font-black">multiply by {spec.factor.toLocaleString('en-US')}</span>!
        </p>
      </div>
    </div>
  );
}
