import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  getPowerOfTenInfo,
  METRIC_CHART_RULES,
  type MetricFamily,
} from '../../../math/powersOfTen.ts';

export interface PowersChartHelperProps {
  tab: 'exponents' | 'metric';
  exponent: number;
  metricFamily: MetricFamily;
  mode: 'demo' | 'guided' | 'peek';
  activePhase?: 'powerValue' | 'direction' | 'result' | 'factor' | null;
  spotlightKey?: string | null;
  onSelectPower?: (exp: number, valueStr: string) => void;
  onSelectDirection?: (dir: 'left' | 'right') => void;
  onSelectMetricRule?: (exp: number, label: string, ruleId?: string) => void;
  onHide?: () => void;
}

const EXPONENT_ROWS = [1, 2, 3, 4] as const;
const METRIC_FACTOR_EXPS = [1, 2, 3, 4, 5] as const;

export function PowersChartHelper({
  tab,
  exponent,
  metricFamily,
  mode,
  activePhase = null,
  spotlightKey = null,
  onSelectPower,
  onSelectDirection,
  onSelectMetricRule,
  onHide,
}: PowersChartHelperProps) {
  const clickable = mode !== 'peek';

  return (
    <aside
      aria-label={tab === 'exponents' ? 'Powers of 10 Chart' : 'Metric Chart'}
      className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold text-amber-950">
          {tab === 'exponents' ? 'Powers of 10 Chart' : 'Metric Chart'}
        </h2>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="min-h-[44px] rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-950 hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
          >
            Hide
          </button>
        )}
      </div>

      {tab === 'exponents' ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5 @min-[1024px]:grid-cols-1">
            {EXPONENT_ROWS.map((e) => {
              const info = getPowerOfTenInfo(e);
              const rowKey = `pow-${e}`;
              const isSpotlit = spotlightKey === rowKey;
              const isActiveExp = mode === 'demo' && exponent === e && spotlightKey === null;

              return (
                <button
                  key={e}
                  type="button"
                  disabled={!clickable || !onSelectPower}
                  onClick={() => onSelectPower?.(e, String(info.valueNum))}
                  className={`tabular-nums flex min-h-[44px] w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 @min-[1024px]:text-sm ${
                    isSpotlit
                      ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                      : isActiveExp
                        ? 'border-teal-500 bg-teal-50 text-teal-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                  } ${clickable && onSelectPower ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
                >
                  <span className="font-black">{info.symbol}</span>
                  <span className="font-extrabold">= {info.valueStr}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-amber-200/80 pt-2">
            <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-900/80">
              Shift Direction
            </div>
            <div className="grid grid-cols-2 gap-1.5 @min-[1024px]:grid-cols-1">
              <button
                type="button"
                disabled={!clickable || !onSelectDirection}
                onClick={() => onSelectDirection?.('left')}
                className={`flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-extrabold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  spotlightKey === 'dir-left'
                    ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                    : 'border-amber-300 bg-amber-50/70 text-amber-950'
                } ${clickable && onSelectDirection ? 'cursor-pointer hover:border-amber-500 hover:bg-amber-100' : 'cursor-default'}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Shift LEFT (×)
              </button>
              <button
                type="button"
                disabled={!clickable || !onSelectDirection}
                onClick={() => onSelectDirection?.('right')}
                className={`flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-extrabold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  spotlightKey === 'dir-right'
                    ? 'border-indigo-500 bg-indigo-200/80 text-indigo-950 ring-2 ring-indigo-300'
                    : 'border-indigo-300 bg-indigo-50/70 text-indigo-950'
                } ${clickable && onSelectDirection ? 'cursor-pointer hover:border-indigo-500 hover:bg-indigo-100' : 'cursor-default'}`}
              >
                Shift RIGHT (÷)
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="text-[11px] font-medium leading-snug text-amber-950/90">
            {mode === 'guided'
              ? activePhase === 'powerValue'
                ? 'Tap a power row to fill its value, then press Check.'
                : activePhase === 'direction'
                  ? 'Tap Shift LEFT or Shift RIGHT, then press Check.'
                  : 'Use the chart to check your shift.'
              : mode === 'demo'
                ? 'Tap a power or direction to spotlight it.'
                : 'Quick reference chart while you sprint.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 gap-1.5 @min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-1">
            {METRIC_CHART_RULES.map((rule) => {
              const isSpotlit = spotlightKey === `rule-${rule.id}`;
              const sameFamily = rule.family === metricFamily;
              const labelWithPow = `${rule.label} (${rule.valueLabel})`;

              return (
                <button
                  key={rule.id}
                  type="button"
                  disabled={!clickable || !onSelectMetricRule}
                  onClick={() => onSelectMetricRule?.(rule.exponent, labelWithPow, rule.id)}
                  className={`tabular-nums flex min-h-[44px] w-full items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 @min-[640px]:text-xs ${
                    isSpotlit
                      ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                      : sameFamily
                        ? 'border-teal-300 bg-teal-50/50 text-[var(--ink)]'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  } ${clickable && onSelectMetricRule ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/80' : 'cursor-default'}`}
                >
                  <span>{rule.label}</span>
                  <span className="shrink-0 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-black text-amber-950">
                    {rule.valueLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-amber-200/80 pt-2">
            <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-900/80">
              Power Factors
            </div>
            <div className="grid grid-cols-3 gap-1 @min-[640px]:grid-cols-5 @min-[1024px]:grid-cols-2">
              {METRIC_FACTOR_EXPS.map((e) => {
                const info = getPowerOfTenInfo(e);
                const factorKey = `mfac-${e}`;
                const isSpotlit = spotlightKey === factorKey;
                return (
                  <button
                    key={e}
                    type="button"
                    disabled={!clickable || !onSelectMetricRule}
                    onClick={() => onSelectMetricRule?.(e, `${info.symbol} (${info.valueStr})`)}
                    className={`tabular-nums flex min-h-[44px] items-center justify-center rounded-xl border px-1.5 py-1 text-[11px] font-extrabold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                      isSpotlit
                        ? 'border-amber-500 bg-amber-200/80 text-amber-950 ring-2 ring-amber-300'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                    } ${clickable && onSelectMetricRule ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
                  >
                    {info.symbol}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] font-medium leading-snug text-amber-950/90">
            {mode === 'guided'
              ? activePhase === 'factor'
                ? 'Tap a rule or power factor to select 10ⁿ, then press Check.'
                : 'Use the chart to check how many places digits shift.'
              : mode === 'demo'
                ? 'Tap any metric rule or factor to spotlight it.'
                : 'Quick reference chart while you sprint.'}
          </p>
        </div>
      )}
    </aside>
  );
}
