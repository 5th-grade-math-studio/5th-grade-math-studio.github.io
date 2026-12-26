import { singularizeLengthItem } from '../../../math/g2MeasuringLength.ts';

interface LengthLinePlotSvgProps {
  title: string;
  unit: 'in' | 'cm';
  itemLabel: string;
  values: number[];
  hideSummary?: boolean;
  interactive?: boolean;
  onAddValue?: (val: number) => void;
  onRemoveValue?: (val: number) => void;
}

export function LengthLinePlotSvg({
  title,
  unit,
  itemLabel,
  values,
  hideSummary = false,
  interactive = false,
  onAddValue,
  onRemoveValue,
}: LengthLinePlotSvgProps) {
  const minVal = values.length > 0 ? Math.max(0, Math.min(...values) - 1) : 1;
  const maxVal = values.length > 0 ? Math.max(...values) + 1 : 10;
  const ticks: number[] = [];
  for (let v = minVal; v <= maxVal; v++) ticks.push(v);

  const counts: Record<number, number> = {};
  let maxStack = 3;
  for (const v of values) {
    counts[v] = (counts[v] ?? 0) + 1;
    if (counts[v] > maxStack) maxStack = counts[v];
  }

  const leftPad = 32;
  const rightPad = 32;
  const lineW = 456;
  const stepW = ticks.length > 1 ? lineW / (ticks.length - 1) : lineW;
  const xStepH = 20;
  const axisY = 26 + maxStack * xStepH + 14;
  const vbW = leftPad + lineW + rightPad;
  const vbH = axisY + 42;

  return (
    <div
      className="flex w-full max-w-[580px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role={interactive ? 'group' : 'img'}
      aria-label={`Line plot titled ${title} in ${unit} with ${values.length} ${itemLabel}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {title} ({unit})
        </span>
        {hideSummary ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
            Count the X marks
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            {values.length} {itemLabel}
          </span>
        )}
      </div>

      <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
        <svg viewBox={`0 0 ${vbW} ${vbH}`} className="h-auto w-full min-w-[420px] max-w-[520px] shrink-0 select-none" aria-hidden={interactive ? true : undefined}>
          <line x1={leftPad - 12} y1={axisY} x2={leftPad + lineW + 12} y2={axisY} stroke="#334155" strokeWidth="2.8" />
          <polygon points={`${leftPad - 18},${axisY} ${leftPad - 9},${axisY - 4} ${leftPad - 9},${axisY + 4}`} fill="#334155" />
          <polygon
            points={`${leftPad + lineW + 18},${axisY} ${leftPad + lineW + 9},${axisY - 4} ${leftPad + lineW + 9},${axisY + 4}`}
            fill="#334155"
          />

          {ticks.map((v, idx) => {
            const x = leftPad + idx * stepW;
            const cnt = counts[v] ?? 0;
            return (
              <g key={v}>
                <line x1={x} y1={axisY - 6} x2={x} y2={axisY + 6} stroke="#475569" strokeWidth="2" />
                <text x={x} y={axisY + 21} textAnchor="middle" fontSize="13" fontWeight="800" fill="#1e293b">
                  {v}
                </text>
                {Array.from({ length: cnt }, (_, k) => {
                  const cy = axisY - 16 - k * xStepH;
                  return (
                    <g key={k}>
                      <line x1={x - 5} y1={cy - 5} x2={x + 5} y2={cy + 5} stroke="#047857" strokeWidth="2.4" strokeLinecap="round" />
                      <line x1={x + 5} y1={cy - 5} x2={x - 5} y2={cy + 5} stroke="#047857" strokeWidth="2.4" strokeLinecap="round" />
                    </g>
                  );
                })}
              </g>
            );
          })}

          <text x={leftPad + lineW / 2} y={vbH - 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#475569">
            Length ({unit === 'in' ? 'inches' : 'centimeters'}) · Each X = 1 {singularizeLengthItem(itemLabel)}
          </text>
        </svg>
      </div>

      {interactive && onAddValue && onRemoveValue && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {ticks.slice(1, -1).map((v) => {
            const cnt = counts[v] ?? 0;
            return (
              <div
                key={v}
                className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1"
              >
                <span className="text-xs font-extrabold tabular-nums text-slate-800">
                  {v} {unit}: {cnt}
                </span>
                <button
                  type="button"
                  disabled={cnt <= 0}
                  onClick={() => onRemoveValue(v)}
                  aria-label={`Remove X at ${v} ${unit}`}
                  className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-xs font-black text-slate-800 disabled:opacity-40"
                >
                  −
                </button>
                <button
                  type="button"
                  disabled={cnt >= 6}
                  onClick={() => onAddValue(v)}
                  aria-label={`Add X at ${v} ${unit}`}
                  className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-lg border border-emerald-500 bg-emerald-50 text-xs font-black text-emerald-950 disabled:opacity-40"
                >
                  +
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
