import { ArrowRight } from 'lucide-react';
import type { DecimalDivisionSolution } from '../../../math/decimalsDivide.ts';

interface DivisorShiftBannerProps {
  solution: DecimalDivisionSolution;
  shifted: boolean;
}

export function DivisorShiftBanner({ solution, shifted }: DivisorShiftBannerProps) {
  if (!solution.needsShift) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-indigo-200 bg-indigo-50/80 px-4 py-3 text-sm font-black">
      <div className="flex items-center gap-1.5">
        <span className="role-slate tabular-nums rounded-lg border px-2.5 py-1">{solution.originalDividendStr}</span>
        <span className="text-[var(--ink-soft)]">÷</span>
        <span className="role-amber tabular-nums rounded-lg border px-2.5 py-1">{solution.originalDivisorStr}</span>
      </div>

      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-extrabold text-white">
        {shifted ? `×${solution.shiftFactor} both` : '×? both'}
        <ArrowRight className="h-3.5 w-3.5" />
      </span>

      <div className="flex items-center gap-1.5">
        <span
          className={`tabular-nums rounded-lg border px-2.5 py-1 ${
            shifted ? 'role-slate' : 'border-dashed border-indigo-300 bg-white text-indigo-400'
          }`}
        >
          {shifted ? solution.shiftedDividendStr : '?'}
        </span>
        <span className="text-[var(--ink-soft)]">÷</span>
        <span
          className={`tabular-nums rounded-lg border px-2.5 py-1 ${
            shifted ? 'role-emerald' : 'border-dashed border-indigo-300 bg-white text-indigo-400'
          }`}
        >
          {shifted ? solution.shiftedDivisor : '?'}
        </span>
      </div>
    </div>
  );
}
