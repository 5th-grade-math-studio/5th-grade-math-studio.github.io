import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getPowerOfTenInfo, type PowerShiftResult } from '../../../math/powersOfTen.ts';

export type ExponentBoardPart = 'expanded' | 'shift' | 'result';

interface ExponentShiftBoardProps {
  solution: PowerShiftResult;
  revealExpanded?: boolean;
  revealShift?: boolean;
  revealResult?: boolean;
  onTogglePart?: (part: ExponentBoardPart) => void;
  spotlightPart?: ExponentBoardPart | null;
}

export function ExponentShiftBoard({
  solution,
  revealExpanded = true,
  revealShift = true,
  revealResult = true,
  onTogglePart,
  spotlightPart = null,
}: ExponentShiftBoardProps) {
  const info = getPowerOfTenInfo(solution.exponent);
  const isMul = solution.op === 'mul';
  const interactive = Boolean(onTogglePart);

  const expandedContent = (
    <>
      <span className="role-amber rounded-xl border-2 px-3 py-1 text-xl font-black">{info.symbol}</span>{' '}
      <span className="font-black text-[var(--ink-soft)]">=</span>{' '}
      {revealExpanded ? (
        <>
          <span className="tabular-nums text-sm font-extrabold text-amber-950 sm:text-base">{info.expanded}</span>{' '}
          <span className="font-black text-[var(--ink-soft)]">=</span>{' '}
          <span className="role-slate tabular-nums rounded-xl border px-3 py-1 text-lg font-black">{info.valueStr}</span>
        </>
      ) : (
        <span className="tabular-nums rounded-xl border border-dashed border-amber-400 bg-white/70 px-3 py-1 text-sm font-extrabold text-amber-800/80 sm:text-base">
          ?
        </span>
      )}
    </>
  );

  const shiftContent = (
    <>
      <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-white ${isMul ? 'bg-amber-700' : 'bg-indigo-600'}`}>
        {revealShift && isMul ? <ArrowLeft className="h-3.5 w-3.5" /> : null}
        {isMul ? '×' : '÷'} {info.symbol}
        {revealShift && !isMul ? <ArrowRight className="h-3.5 w-3.5" /> : null}
      </span>{' '}
      {revealShift ? (
        <span className="mt-1 text-[10px] font-bold text-[var(--ink-soft)]">
          {isMul ? `digits ← ${info.exponent} bigger` : `digits → ${info.exponent} smaller`}
        </span>
      ) : (
        <span className="mt-1 rounded-md border border-dashed border-indigo-300 bg-indigo-50/40 px-2 py-0.5 text-[10px] font-bold text-indigo-800/80">
          direction ?
        </span>
      )}
    </>
  );

  const resultContent = revealResult ? solution.result : '?';
  const resultClass = `tabular-nums rounded-2xl border-2 px-4 py-2 text-2xl font-black sm:text-3xl ${
    revealResult ? 'role-emerald animate-step-pop' : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
  }`;

  return (
    <div className="space-y-4">
      {/* Exponent Meaning Strip */}
      {interactive ? (
        <button
          type="button"
          onClick={() => onTogglePart?.('expanded')}
          aria-pressed={revealExpanded}
          aria-label={`${info.symbol} = ${revealExpanded ? `${info.expanded} = ${info.valueStr}` : '?'} — exponent meaning (${revealExpanded ? 'revealed' : 'hidden'}, tap to toggle)`}
          className={`flex min-h-[44px] w-full flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50/70 px-4 py-3 text-center transition hover:border-amber-400 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
            spotlightPart === 'expanded' ? 'ring-3 ring-amber-400' : ''
          }`}
        >
          {expandedContent}
        </button>
      ) : (
        <div
          className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50/70 px-4 py-3 text-center transition ${
            spotlightPart === 'expanded' ? 'ring-3 ring-amber-400' : ''
          }`}
        >
          {expandedContent}
        </div>
      )}

      {/* Transformation Visual */}
      <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-[var(--border-warm)] bg-white px-4 py-5">
        <div className="role-slate tabular-nums rounded-2xl border-2 px-4 py-2 text-2xl font-black sm:text-3xl">
          {solution.input}
        </div>

        {interactive ? (
          <button
            type="button"
            onClick={() => onTogglePart?.('shift')}
            aria-pressed={revealShift}
            aria-label={`${isMul ? '×' : '÷'} ${info.symbol} ${revealShift ? (isMul ? `digits ← ${info.exponent} bigger` : `digits → ${info.exponent} smaller`) : 'direction ?'} — shift direction (${revealShift ? 'revealed' : 'hidden'}, tap to toggle)`}
            className={`flex min-h-[44px] flex-col items-center rounded-xl px-2 py-1 transition hover:bg-amber-50/60 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
              spotlightPart === 'shift' ? 'ring-3 ring-amber-400' : ''
            }`}
          >
            {shiftContent}
          </button>
        ) : (
          <div
            className={`flex flex-col items-center rounded-xl px-2 py-1 transition ${
              spotlightPart === 'shift' ? 'ring-3 ring-amber-400' : ''
            }`}
          >
            {shiftContent}
          </div>
        )}

        <span className="text-2xl font-black text-[var(--ink-soft)]" aria-hidden="true">=</span>

        {interactive ? (
          <button
            type="button"
            onClick={() => onTogglePart?.('result')}
            aria-pressed={revealResult}
            aria-label={`Shifted result: ${revealResult ? solution.result : 'hidden'}. Tap to toggle.`}
            className={`${resultClass} min-h-[44px] transition hover:opacity-90 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
              spotlightPart === 'result' ? 'ring-3 ring-teal-500' : ''
            }`}
          >
            {resultContent}
          </button>
        ) : (
          <div
            className={`${resultClass} transition ${
              spotlightPart === 'result' ? 'ring-3 ring-teal-500' : ''
            }`}
          >
            {resultContent}
          </div>
        )}
      </div>

      {revealResult && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-center text-xs font-bold text-teal-950 sm:text-sm">
          {solution.narration}
        </div>
      )}
    </div>
  );
}
