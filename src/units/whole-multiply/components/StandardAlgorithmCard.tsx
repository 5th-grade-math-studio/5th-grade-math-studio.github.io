import type { WholeMultiplySolution } from '../../../math/wholeMultiply.ts';

interface StandardAlgorithmCardProps {
  solution: WholeMultiplySolution;
  revealOnesRow?: boolean;
  revealTensRow?: boolean;
  revealSum?: boolean;
  activePhase?: 'ones' | 'tens' | 'sum' | null;
}

export function StandardAlgorithmCard({
  solution,
  revealOnesRow = true,
  revealTensRow = true,
  revealSum = true,
  activePhase,
}: StandardAlgorithmCardProps) {
  const onesDigit = solution.b % 10;
  const tensFormatted = solution.tensRowProduct.toLocaleString('en-US');
  const tensPrefix = tensFormatted.slice(0, -1);
  const activeCarries =
    activePhase === 'tens'
      ? solution.tensCarries
      : activePhase === 'ones'
        ? solution.onesCarries
        : activePhase === undefined && revealOnesRow
          ? solution.onesCarries
          : null;

  return (
    <div className="mx-auto flex w-full max-w-[300px] flex-col rounded-2xl border-2 border-[var(--border-warm)] bg-white p-4 shadow-xs">
      <div className="mb-2 text-center text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
        Standard Algorithm
      </div>

      {/* Top carries hint */}
      {activeCarries && activeCarries.some((c) => c > 0) && (
        <div
          aria-label={activePhase === 'tens' ? 'Tens row carries' : 'Ones row carries'}
          className="mb-0.5 flex justify-end gap-2 pr-1 text-[11px] font-black text-indigo-600 tabular-nums"
        >
          {activeCarries.map((c, idx) => (
            <span key={idx} className="w-5 text-center">{c > 0 ? `+${c}` : ''}</span>
          ))}
        </div>
      )}

      {/* Factors */}
      <div className="tabular-nums text-right text-3xl font-black leading-tight text-slate-900">
        {solution.a.toLocaleString('en-US')}
      </div>
      <div className="tabular-nums border-b-[3px] border-slate-800 pb-1.5 text-right text-3xl font-black leading-tight text-amber-700">
        × {solution.b}
      </div>

      {/* Ones partial product */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="tabular-nums text-[10px] font-bold text-emerald-800">{onesDigit} × {solution.a}</span>
        <span className={`tabular-nums rounded-lg px-2 py-0.5 text-xl font-black ${revealOnesRow ? 'role-emerald border' : 'border border-dashed border-emerald-300 bg-emerald-50/40 text-emerald-700/70'}`}>
          {revealOnesRow ? solution.onesRowProduct.toLocaleString('en-US') : '????'}
        </span>
      </div>

      {/* Tens partial product with highlighted 0 placeholder */}
      <div className="mt-1.5 flex items-center justify-between gap-2 border-b-[3px] border-slate-800 pb-2">
        <span className="tabular-nums text-[10px] font-bold text-amber-800">{solution.tensDigit * 10} × {solution.a}</span>
        {revealTensRow ? (
          <span className="tabular-nums inline-flex items-center rounded-lg border border-amber-400 bg-amber-100 px-2 py-0.5 text-xl font-black text-amber-950">
            <span>+{tensPrefix}</span>
            <span className="ml-0.5 rounded border border-dashed border-indigo-500 bg-indigo-100 px-1 text-indigo-800">0</span>
          </span>
        ) : (
          <span className="tabular-nums rounded-lg border border-dashed border-amber-300 bg-amber-50/40 px-2 py-0.5 text-xl font-black text-amber-700/70">????</span>
        )}
      </div>

      {/* Grand Total */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-extrabold uppercase text-slate-600">Total</span>
        <span className={`tabular-nums rounded-lg px-2 py-0.5 text-2xl font-black ${revealSum ? 'text-emerald-800' : 'border border-dashed border-emerald-300 bg-emerald-50/40 text-emerald-700/70'}`}>
          {revealSum ? solution.product.toLocaleString('en-US') : '????'}
        </span>
      </div>
    </div>
  );
}
