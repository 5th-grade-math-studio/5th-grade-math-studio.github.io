import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getPowerOfTenInfo, type PowerShiftResult } from '../../../math/powersOfTen.ts';

interface ExponentShiftBoardProps {
  solution: PowerShiftResult;
  revealResult?: boolean;
}

export function ExponentShiftBoard({ solution, revealResult = true }: ExponentShiftBoardProps) {
  const info = getPowerOfTenInfo(solution.exponent);
  const isMul = solution.op === 'mul';

  return (
    <div className="space-y-4">
      {/* Exponent Meaning Strip */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50/70 px-4 py-3 text-center">
        <span className="role-amber rounded-xl border-2 px-3 py-1 text-xl font-black">{info.symbol}</span>
        <span className="font-black text-[var(--ink-soft)]">=</span>
        <span className="tabular-nums text-sm font-extrabold text-amber-950 sm:text-base">{info.expanded}</span>
        <span className="font-black text-[var(--ink-soft)]">=</span>
        <span className="role-slate tabular-nums rounded-xl border px-3 py-1 text-lg font-black">{info.valueStr}</span>
      </div>

      {/* Transformation Visual */}
      <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-[var(--border-warm)] bg-white px-4 py-5">
        <div className="role-slate tabular-nums rounded-2xl border-2 px-4 py-2 text-2xl font-black sm:text-3xl">
          {solution.input}
        </div>

        <div className="flex flex-col items-center">
          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-white ${isMul ? 'bg-amber-600' : 'bg-indigo-600'}`}>
            {isMul ? <ArrowLeft className="h-3.5 w-3.5" /> : null}
            {isMul ? '×' : '÷'} {info.symbol}
            {!isMul ? <ArrowRight className="h-3.5 w-3.5" /> : null}
          </span>
          <span className="mt-1 text-[10px] font-bold text-[var(--ink-soft)]">
            {isMul ? `${info.exponent} left (bigger)` : `${info.exponent} right (smaller)`}
          </span>
        </div>

        <div
          className={`tabular-nums rounded-2xl border-2 px-4 py-2 text-2xl font-black sm:text-3xl ${
            revealResult ? 'role-emerald animate-step-pop' : 'border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-soft)]'
          }`}
        >
          {revealResult ? solution.result : '?'}
        </div>
      </div>

      {revealResult && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-center text-xs font-bold text-teal-950 sm:text-sm">
          {solution.narration}
        </div>
      )}
    </div>
  );
}
