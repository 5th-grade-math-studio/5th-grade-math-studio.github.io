import { useMemo } from 'react';
import {
  DECIMAL_PLACES,
  decomposeDecimal,
  type DecimalPlaceKey,
} from '../../../math/decimalsPlaceValue.ts';

interface PlaceValueChartProps {
  value: string;
  shiftDirection?: 'left' | 'right' | null;
  highlightPlace?: DecimalPlaceKey | null;
  showForms?: boolean;
  showBlocks?: boolean;
  animationKey?: string | number;
}

const ROLE_BG: Record<string, string> = {
  slate: 'bg-[#eef2f6] border-[#cbd5e1] text-[#1e293b]',
  amber: 'bg-[#fef3c7] border-[#f59e0b] text-[#92400e]',
  emerald: 'bg-[#d1fae5] border-[#10b981] text-[#065f46]',
  rose: 'bg-[#ffe4e6] border-[#fb7185] text-[#9f1239]',
};

const ROLE_HEADER: Record<string, string> = {
  slate: 'text-slate-700',
  amber: 'text-amber-800',
  emerald: 'text-emerald-800',
  rose: 'text-rose-800',
};

export function PlaceValueChart({
  value,
  shiftDirection = null,
  highlightPlace = null,
  showForms = true,
  showBlocks = true,
  animationKey,
}: PlaceValueChartProps) {
  const decomp = useMemo(() => {
    try {
      return decomposeDecimal(value);
    } catch {
      return decomposeDecimal('0');
    }
  }, [value]);

  const animClass =
    shiftDirection === 'left'
      ? 'animate-shift-left'
      : shiftDirection === 'right'
        ? 'animate-shift-right'
        : '';

  const showBlocksEligible = decomp.allDigits.hundreds === 0 && decomp.allDigits.tens === 0;
  const wholeCount = Math.min(decomp.allDigits.ones, 9);
  const tenthsCount = decomp.allDigits.tenths;
  const hundredthsCount = decomp.allDigits.hundredths;
  const thousandthsCount = decomp.allDigits.thousandths;

  return (
    <div className="space-y-4">
      {/* Place-Value Columns with anchored decimal point */}
      <div className="w-full">
        <div className="mx-auto grid grid-cols-[repeat(3,minmax(0,1fr))_12px_repeat(3,minmax(0,1fr))] items-stretch gap-1 @min-[640px]:grid-cols-[repeat(3,minmax(0,88px))_20px_repeat(3,minmax(0,88px))] @min-[640px]:justify-center @min-[640px]:gap-2">
          {DECIMAL_PLACES.map((meta, idx) => {
            const digit = decomp.digits[meta.key];
            const isHighlighted = highlightPlace === meta.key;

            return (
              <div key={meta.key} className="contents">
                {idx === 3 && (
                  <div className="flex flex-col items-center justify-center pt-5 @min-[640px]:pt-8" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-900 shadow-sm ring-2 ring-slate-200 @min-[640px]:h-3.5 @min-[640px]:w-3.5 @min-[640px]:ring-4" />
                    <span className="mt-1 hidden text-[9px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)] @min-[640px]:block">
                      and
                    </span>
                  </div>
                )}

                <div
                  className={`flex min-w-0 flex-col items-center rounded-xl border-2 p-1 transition @min-[640px]:rounded-2xl @min-[640px]:p-2.5 ${
                    isHighlighted
                      ? 'scale-[1.03] border-indigo-600 bg-indigo-50/70 shadow-md ring-2 ring-indigo-300'
                      : ROLE_BG[meta.roleClass]
                  }`}
                >
                  <span
                    className={`text-[10px] font-extrabold tracking-wide ${
                      isHighlighted ? 'text-indigo-800' : ROLE_HEADER[meta.roleClass]
                    }`}
                  >
                    <span className="@min-[640px]:hidden">{meta.shortLabel}</span>
                    <span className="hidden uppercase @min-[640px]:inline">{meta.label}</span>
                  </span>
                  <span className="mb-1 text-[9px] font-bold opacity-75 tabular-nums @min-[640px]:mb-1.5 @min-[640px]:text-[10px]">
                    {meta.fractionLabel}
                  </span>
                  <div
                    key={`${meta.key}-${animationKey ?? decomp.canonical}`}
                    className={`tabular-nums flex h-11 w-full items-center justify-center rounded-lg border border-black/10 bg-white/95 text-xl font-black text-[var(--ink)] shadow-inner @min-[640px]:h-14 @min-[640px]:rounded-xl @min-[640px]:text-3xl ${
                      digit !== null ? animClass : ''
                    }`}
                  >
                    {digit !== null ? (
                      digit
                    ) : (
                      <span className="text-base font-bold text-slate-300">·</span>
                    )}
                  </div>
                  <span className="mt-1 truncate text-[9px] font-bold tabular-nums opacity-70 @min-[640px]:text-[10px]">
                    {digit !== null && digit > 0
                      ? meta.power >= 0
                        ? digit * 10 ** meta.power
                        : (digit * 10 ** (meta.power + 3)) / 1000
                      : '—'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shift Direction Indicator */}
      {shiftDirection && (
        <div className="flex justify-center">
          <span className="role-indigo inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-extrabold">
            {shiftDirection === 'left'
              ? '← Digits shifted LEFT (each place is 10× bigger)'
              : 'Digits shifted RIGHT (each place is 1/10 as big) →'}
          </span>
        </div>
      )}

      {/* Optional Base-10 Decimal Blocks SVG */}
      {showBlocks && (
        <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
              Base-10 Decimal Blocks
            </span>
            <span className="text-[11px] font-semibold text-[var(--ink-soft)]">
              1 flat = 1 whole · rod = 0.1 · small square = 0.01 · sliver = 0.001
            </span>
          </div>

          {!showBlocksEligible ? (
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Try a value under 10 (like <strong>2.345</strong> or <strong>0.47</strong>) to inspect individual whole flats, tenth rods, hundredth squares, and thousandth slivers.
            </p>
          ) : wholeCount + tenthsCount + hundredthsCount + thousandthsCount === 0 ? (
            <p className="text-xs font-medium text-[var(--ink-muted)]">0 — no blocks shown yet.</p>
          ) : (
            <div className="flex flex-wrap items-end gap-4">
              {wholeCount > 0 && (
                <div className="space-y-1">
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: wholeCount }).map((_, i) => (
                      <svg key={i} viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
                        <rect x="1" y="1" width="38" height="38" rx="4" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
                        {Array.from({ length: 4 }).map((__, g) => (
                          <g key={g}>
                            <line x1={(g + 1) * 8} y1="1" x2={(g + 1) * 8} y2="39" stroke="#94a3b8" strokeWidth="0.6" />
                            <line x1="1" y1={(g + 1) * 8} x2="39" y2={(g + 1) * 8} stroke="#94a3b8" strokeWidth="0.6" />
                          </g>
                        ))}
                      </svg>
                    ))}
                  </div>
                  <div className="text-[11px] font-bold text-slate-700">{wholeCount} whole</div>
                </div>
              )}

              {tenthsCount > 0 && (
                <div className="space-y-1">
                  <div className="flex flex-wrap gap-1">
                    {Array.from({ length: tenthsCount }).map((_, i) => (
                      <svg key={i} viewBox="0 0 10 40" className="h-10 w-2.5" aria-hidden="true">
                        <rect x="0.75" y="1" width="8.5" height="38" rx="2" fill="#fcd34d" stroke="#b45309" strokeWidth="1.2" />
                      </svg>
                    ))}
                  </div>
                  <div className="text-[11px] font-bold text-amber-800">{tenthsCount} tenth{tenthsCount === 1 ? '' : 's'}</div>
                </div>
              )}

              {hundredthsCount > 0 && (
                <div className="space-y-1">
                  <div className="flex max-w-[140px] flex-wrap gap-1">
                    {Array.from({ length: hundredthsCount }).map((_, i) => (
                      <svg key={i} viewBox="0 0 12 12" className="h-3.5 w-3.5" aria-hidden="true">
                        <rect x="1" y="1" width="10" height="10" rx="2" fill="#6ee7b7" stroke="#047857" strokeWidth="1.2" />
                      </svg>
                    ))}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-800">{hundredthsCount} hundredth{hundredthsCount === 1 ? '' : 's'}</div>
                </div>
              )}

              {thousandthsCount > 0 && (
                <div className="space-y-1">
                  <div className="flex max-w-[120px] flex-wrap gap-1">
                    {Array.from({ length: thousandthsCount }).map((_, i) => (
                      <svg key={i} viewBox="0 0 6 12" className="h-3.5 w-1.5" aria-hidden="true">
                        <rect x="0.5" y="0.5" width="5" height="11" rx="1" fill="#fda4af" stroke="#be123c" strokeWidth="1" />
                      </svg>
                    ))}
                  </div>
                  <div className="text-[11px] font-bold text-rose-800">{thousandthsCount} thousandth{thousandthsCount === 1 ? '' : 's'}</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Standard / Word / Expanded Form Strip */}
      {showForms && (
        <div className="grid gap-2.5 @min-[640px]:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
              Standard Form
            </div>
            <div className="tabular-nums mt-0.5 text-lg font-black text-[var(--ink)]">
              {decomp.canonical}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
              Expanded Form
            </div>
            <div className="tabular-nums mt-0.5 text-xs font-extrabold text-[var(--ink)] @min-[640px]:text-sm">
              {decomp.expandedDecimal}
            </div>
            <div className="tabular-nums mt-0.5 text-[11px] font-semibold text-[var(--ink-soft)]">
              {decomp.expandedFraction}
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
