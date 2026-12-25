import { useMemo } from 'react';
import {
  decomposeWhole,
  formatWholeComma,
  G4_WHOLE_PLACES,
  type WholePlaceKey,
} from '../../../math/g4PlaceValueDecimals.ts';

interface SixPlaceChartProps {
  value: number;
  compareValue?: number;
  compareDecidingPlace?: WholePlaceKey | null;
  highlightPlace?: WholePlaceKey | null;
  shiftDirection?: 'mul10' | 'div10' | null;
  interactive?: boolean;
  onStepDigit?: (place: WholePlaceKey, delta: 1 | -1) => void;
  showForms?: boolean;
  hideDigits?: boolean;
}

const ROLE_CARD_CLS: Record<string, string> = {
  indigo: 'role-indigo border-2',
  amber: 'role-amber border-2',
  slate: 'role-slate border-2',
  emerald: 'role-emerald border-2',
};

export function SixPlaceChart({
  value,
  compareValue,
  compareDecidingPlace = null,
  highlightPlace = null,
  shiftDirection = null,
  interactive = false,
  onStepDigit,
  showForms = true,
  hideDigits = false,
}: SixPlaceChartProps) {
  const decomp = useMemo(() => decomposeWhole(value), [value]);
  const compareDecomp = useMemo(
    () => (compareValue !== undefined ? decomposeWhole(compareValue) : null),
    [compareValue]
  );

  const animClass =
    shiftDirection === 'mul10'
      ? 'animate-shift-left'
      : shiftDirection === 'div10'
        ? 'animate-shift-right'
        : '';

  return (
    <div className="min-w-0 space-y-3">
      {/* 6-Column Place-Value Chart inside min-w-0 overflow-x-auto */}
      <div className="min-w-0 overflow-x-auto pb-1">
        <div className="flex min-w-[460px] justify-start px-1 @min-[640px]:justify-center">
          <div className="grid w-full max-w-[680px] grid-cols-6 gap-1.5 @min-[640px]:gap-2">
            {G4_WHOLE_PLACES.map((meta, idx) => {
              const digit = decomp.digits[meta.key];
              const cmpDigit = compareDecomp ? compareDecomp.digits[meta.key] : undefined;
              const isHighlighted = highlightPlace === meta.key || compareDecidingPlace === meta.key;
              const hasCommaAfter = idx === 2; // Thousands | Hundreds boundary

              return (
                <div
                  key={meta.key}
                  className={`relative flex min-w-0 flex-col items-center rounded-2xl p-2 transition @min-[640px]:p-2.5 ${
                    isHighlighted
                      ? 'border-2 border-indigo-700 bg-indigo-50 ring-2 ring-indigo-300'
                      : ROLE_CARD_CLS[meta.roleClass]
                  } ${hasCommaAfter ? 'mr-0.5' : ''}`}
                >
                  <span className="text-[11px] font-black tracking-wide @min-[640px]:text-xs">
                    {meta.shortLabel}
                  </span>
                  <span className="mb-1 hidden text-center text-[10px] font-bold leading-tight text-[var(--ink-muted)] @min-[640px]:block">
                    {meta.label}
                  </span>
                  <span className="tabular-nums mb-1.5 text-[10px] font-bold text-[var(--ink-muted)]">
                    {formatWholeComma(meta.unitValue)}
                  </span>

                  {interactive && onStepDigit && (
                    <button
                      type="button"
                      aria-label={`Increase ${meta.label} digit`}
                      onClick={() => onStepDigit(meta.key, 1)}
                      className="mb-1 flex min-h-[44px] min-w-[44px] w-full items-center justify-center rounded-lg border border-black/15 bg-white/90 text-sm font-black text-[var(--ink)] hover:bg-white"
                    >
                      +
                    </button>
                  )}

                  <div
                    className={`tabular-nums flex h-11 w-full items-center justify-center rounded-xl border text-xl font-black shadow-inner @min-[640px]:h-13 @min-[640px]:text-2xl ${
                      hideDigits
                        ? 'border-dashed border-indigo-300 bg-indigo-50/60 text-indigo-800'
                        : 'border-black/10 bg-white/95 text-[var(--ink)]'
                    } ${digit !== null && !hideDigits ? animClass : ''}`}
                  >
                    {hideDigits ? '?' : digit !== null ? digit : <span className="text-sm text-slate-400">·</span>}
                  </div>

                  {compareDecomp && (
                    <div
                      className={`tabular-nums mt-1.5 flex h-10 w-full items-center justify-center rounded-xl border bg-white/95 text-lg font-black text-[var(--ink)] @min-[640px]:h-11 @min-[640px]:text-xl ${
                        compareDecidingPlace === meta.key
                          ? 'border-indigo-600 ring-1 ring-indigo-300'
                          : 'border-black/10'
                      }`}
                    >
                      {cmpDigit !== null && cmpDigit !== undefined ? (
                        cmpDigit
                      ) : (
                        <span className="text-sm text-slate-300">·</span>
                      )}
                    </div>
                  )}

                  {interactive && onStepDigit && (
                    <button
                      type="button"
                      aria-label={`Decrease ${meta.label} digit`}
                      onClick={() => onStepDigit(meta.key, -1)}
                      className="mt-1 flex min-h-[44px] min-w-[44px] w-full items-center justify-center rounded-lg border border-black/15 bg-white/90 text-sm font-black text-[var(--ink)] hover:bg-white"
                    >
                      −
                    </button>
                  )}

                  {!compareDecomp && !hideDigits && (
                    <span className="tabular-nums mt-1 truncate text-[10px] font-bold text-[var(--ink-muted)]">
                      {digit !== null && digit > 0 ? formatWholeComma(decomp.digitValues[meta.key]) : '—'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {shiftDirection && (
        <div className="flex justify-center">
          <span className="role-indigo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold">
            {shiftDirection === 'mul10'
              ? '← Digits shifted LEFT (× 10: each column is 10 times as much)'
              : 'Digits shifted RIGHT (÷ 10: each column is 1/10 as much) →'}
          </span>
        </div>
      )}

      {showForms && !compareDecomp && !hideDigits && (
        <div className="grid gap-2.5 @min-[640px]:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
              Standard Form
            </div>
            <div className="tabular-nums mt-0.5 text-lg font-black text-[var(--ink)]">
              {decomp.formatted}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
              Expanded Form
            </div>
            <div className="tabular-nums mt-0.5 text-xs font-extrabold leading-snug text-[var(--ink)] @min-[640px]:text-sm">
              {decomp.expandedForm}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
              Word Form
            </div>
            <div className="mt-0.5 text-xs font-bold capitalize leading-snug text-[var(--ink)] @min-[640px]:text-sm">
              {decomp.wordForm}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
