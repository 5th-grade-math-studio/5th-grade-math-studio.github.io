import type { ReactElement } from 'react';
import type { K2WorksheetVisual } from './types.ts';

function PrintTenFrame({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'ten-frame' }>;
}) {
  const maxSlots = visual.frameSize;
  const safeA = Math.max(0, Math.min(maxSlots, Math.round(visual.filledA)));
  const safeB = Math.max(0, Math.min(maxSlots - safeA, Math.round(visual.filledB ?? 0)));
  const hideCount = visual.hideCount ?? true;
  const total = safeA + safeB;

  const renderFrame = (offset: number, rows: number) => (
    <div className="grid grid-cols-5 gap-1 rounded-lg border-2 border-slate-700 bg-white p-1.5 print-swatch">
      {Array.from({ length: rows * 5 }, (_, localIdx) => {
        const idx = offset + localIdx;
        const isA = idx < safeA;
        const isB = !isA && idx < safeA + safeB;
        return (
          <div
            key={idx}
            className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-50/70"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
              {isA ? (
                <circle cx="10" cy="10" r="7" fill="#f59e0b" stroke="#92400e" strokeWidth="1.4" />
              ) : isB ? (
                <g>
                  <circle cx="10" cy="10" r="7" fill="#fb7185" stroke="#9f1239" strokeWidth="1.4" />
                  <path d="M7 10h6M10 7v6" stroke="#fff1f2" strokeWidth="1.4" strokeLinecap="round" />
                </g>
              ) : (
                <circle
                  cx="10"
                  cy="10"
                  r="6"
                  fill="#ffffff"
                  stroke="#cbd5e1"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              )}
            </svg>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="mt-1.5 flex items-center justify-between gap-2.5">
      <div className="flex flex-col gap-1">
        {visual.frameSize === 5 && renderFrame(0, 1)}
        {visual.frameSize === 10 && renderFrame(0, 2)}
        {visual.frameSize === 20 && (
          <>
            {renderFrame(0, 2)}
            {renderFrame(10, 2)}
          </>
        )}
      </div>
      <div className="tabular-nums flex flex-1 flex-col items-end gap-1.5 text-[10px] font-bold text-slate-700">
        {hideCount ? (
          <span className="rounded border border-dashed border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-900 print-swatch">
            Total: ?
          </span>
        ) : (
          <span className="rounded border border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-950 print-swatch">
            Total: {total}
          </span>
        )}
        <div>
          Count: <span className="inline-block w-10 border-b border-slate-700" />
        </div>
      </div>
    </div>
  );
}

function PrintNumberBond({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'number-bond' }>;
}) {
  const isUnknown = (slot: 'whole' | 'partA' | 'partB', val: number | null | undefined) =>
    visual.unknown === slot || val === null || val === undefined;

  const wholeMissing = isUnknown('whole', visual.whole);
  const partAMissing = isUnknown('partA', visual.partA);
  const partBMissing = isUnknown('partB', visual.partB);

  const wholeLabel = wholeMissing ? '?' : String(visual.whole);
  const partALabel = partAMissing ? '?' : String(visual.partA);
  const partBLabel = partBMissing ? '?' : String(visual.partB);

  return (
    <div className="mt-1.5 flex items-center gap-3">
      <svg viewBox="0 0 130 96" className="h-22 w-28 shrink-0 print-swatch" role="img" aria-label="Number bond diagram">
        <line x1="65" y1="22" x2="32" y2="72" stroke="#475569" strokeWidth="1.8" />
        <line x1="65" y1="22" x2="98" y2="72" stroke="#475569" strokeWidth="1.8" />

        <circle
          cx="65"
          cy="22"
          r="15"
          fill="#eef2f6"
          stroke="#334155"
          strokeWidth="1.5"
          strokeDasharray={wholeMissing ? '3 2' : undefined}
        />
        <text x="65" y="26" textAnchor="middle" fontSize="10" fontWeight="900" fill="#0f172a">
          {wholeLabel}
        </text>

        <circle
          cx="32"
          cy="72"
          r="14"
          fill="#fef3c7"
          stroke="#b45309"
          strokeWidth="1.5"
          strokeDasharray={partAMissing ? '3 2' : undefined}
        />
        <text x="32" y="76" textAnchor="middle" fontSize="10" fontWeight="900" fill="#78350f">
          {partALabel}
        </text>

        <circle
          cx="98"
          cy="72"
          r="14"
          fill="#e0e7ff"
          stroke="#4338ca"
          strokeWidth="1.5"
          strokeDasharray={partBMissing ? '3 2' : undefined}
        />
        <text x="98" y="76" textAnchor="middle" fontSize="10" fontWeight="900" fill="#312e81">
          {partBLabel}
        </text>
      </svg>
      <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
        <div>___ + ___ = ___</div>
        <div>
          Missing: <span className="inline-block w-10 border-b border-slate-700" />
        </div>
      </div>
    </div>
  );
}

function PrintBaseTenChart({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'base-ten-chart' }>;
}) {
  const safeH = Math.max(0, Math.min(10, Math.round(visual.hundreds ?? 0)));
  const safeT = Math.max(0, Math.min(20, Math.round(visual.tens ?? 0)));
  const safeO = Math.max(0, Math.min(20, Math.round(visual.ones ?? 0)));
  const showHundreds = safeH > 0;
  const hideTotal = visual.hideTotal ?? true;
  const total = safeH * 100 + safeT * 10 + safeO;
  const hCols = safeH > 9 ? 5 : 3;
  const hX0 = safeH > 9 ? 3 : 4;
  const hY0 = safeH > 9 ? 4 : 2;
  const hXStep = safeH > 9 ? 13.5 : 22;
  const hYStep = safeH > 9 ? 14 : 11;
  const hFlatW = safeH > 9 ? 11.5 : 18;
  const hFlatH = safeH > 9 ? 11 : 9;

  return (
    <div className="mt-1.5 space-y-1.5">
      <div className={`grid gap-1.5 ${showHundreds ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {showHundreds && (
          <div className="rounded border border-slate-400 bg-slate-50 p-1 print-swatch">
            <div className="text-center text-[8.5px] font-extrabold text-slate-700">Hundreds</div>
            <svg viewBox="0 0 72 34" className="h-8 w-full" aria-hidden="true">
              {Array.from({ length: safeH }, (_, i) => {
                const col = i % hCols;
                const row = Math.floor(i / hCols);
                const x = hX0 + col * hXStep;
                const y = hY0 + row * hYStep;
                return (
                  <rect
                    key={i}
                    x={x}
                    y={y}
                    width={hFlatW}
                    height={hFlatH}
                    rx="1.5"
                    fill="#eef2f6"
                    stroke="#334155"
                    strokeWidth="0.9"
                  />
                );
              })}
            </svg>
            {visual.showValueBoxes && (
              <div className="mx-auto mt-0.5 h-5 w-8 rounded border border-dashed border-slate-500 bg-white" />
            )}
          </div>
        )}
        <div className="rounded border border-amber-400 bg-amber-50/60 p-1 print-swatch">
          <div className="text-center text-[8.5px] font-extrabold text-amber-950">Tens</div>
          <svg viewBox="0 0 72 34" className="h-8 w-full" aria-hidden="true">
            {safeT === 0 ? (
              <rect
                x="14"
                y="6"
                width="44"
                height="22"
                rx="3"
                fill="#ffffff"
                stroke="#f59e0b"
                strokeWidth="0.9"
                strokeDasharray="3 2"
              />
            ) : (
              Array.from({ length: safeT }, (_, i) => {
                const col = i % 10;
                const row = Math.floor(i / 10);
                return (
                  <rect
                    key={i}
                    x={4 + col * 6.5}
                    y={2 + row * 16}
                    width="4.5"
                    height="14"
                    rx="1"
                    fill="#f59e0b"
                    stroke="#92400e"
                    strokeWidth="0.7"
                  />
                );
              })
            )}
          </svg>
          {visual.showValueBoxes && (
            <div className="mx-auto mt-0.5 h-5 w-8 rounded border border-dashed border-amber-500 bg-white" />
          )}
        </div>
        <div className="rounded border border-emerald-400 bg-emerald-50/60 p-1 print-swatch">
          <div className="text-center text-[8.5px] font-extrabold text-emerald-950">Ones</div>
          <svg viewBox="0 0 72 34" className="h-8 w-full" aria-hidden="true">
            {safeO === 0 ? (
              <rect
                x="14"
                y="6"
                width="44"
                height="22"
                rx="3"
                fill="#ffffff"
                stroke="#10b981"
                strokeWidth="0.9"
                strokeDasharray="3 2"
              />
            ) : (
              Array.from({ length: safeO }, (_, i) => {
                const col = i % 5;
                const row = Math.floor(i / 5);
                return (
                  <rect
                    key={i}
                    x={7 + col * 12}
                    y={2 + row * 8}
                    width="7"
                    height="6"
                    rx="1"
                    fill="#10b981"
                    stroke="#065f46"
                    strokeWidth="0.7"
                  />
                );
              })
            )}
          </svg>
          {visual.showValueBoxes && (
            <div className="mx-auto mt-0.5 h-5 w-8 rounded border border-dashed border-emerald-500 bg-white" />
          )}
        </div>
      </div>
      <div className="tabular-nums flex items-center justify-between text-[10px] font-bold text-slate-700">
        {hideTotal ? (
          <span className="rounded border border-dashed border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-900 print-swatch">
            Total: ?
          </span>
        ) : (
          <span className="rounded border border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-950 print-swatch">
            Total: {total}
          </span>
        )}
        <span>
          Number: <span className="inline-block w-14 border-b border-slate-700" />
        </span>
      </div>
    </div>
  );
}

function PrintOpenNumberLine({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'open-number-line' }>;
}) {
  const minVal = visual.min;
  const maxVal = visual.max > minVal ? visual.max : minVal + 10;
  const span = maxVal - minVal;
  const start = visual.start ?? minVal;
  const jumps = visual.jumps ?? [];
  const hideEnd = visual.hideEnd ?? true;

  const leftPad = 16;
  const lineW = 208;
  const axisY = 34;
  const toX = (val: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    return leftPad + ((clamped - minVal) / span) * lineW;
  };

  let cursor = start;
  const arcs = jumps.map((delta, idx) => {
    const from = cursor;
    const to = cursor + delta;
    cursor = to;
    return { idx, from, to, delta };
  });
  const endVal = cursor;

  return (
    <div className="mt-1.5 space-y-1">
      <svg viewBox="0 0 240 54" className="h-14 w-full print-swatch" role="img" aria-label={`Open number line ${minVal} to ${maxVal}`}>
        <line x1={leftPad - 6} y1={axisY} x2={leftPad + lineW + 6} y2={axisY} stroke="#334155" strokeWidth="1.4" />
        <line x1={leftPad} y1={axisY - 4} x2={leftPad} y2={axisY + 4} stroke="#334155" strokeWidth="1.2" />
        <line x1={leftPad + lineW} y1={axisY - 4} x2={leftPad + lineW} y2={axisY + 4} stroke="#334155" strokeWidth="1.2" />
        <text x={leftPad} y={axisY + 13} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
          {minVal}
        </text>
        <text x={leftPad + lineW} y={axisY + 13} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
          {maxVal}
        </text>

        {arcs.map((arc) => {
          const x1 = toX(arc.from);
          const x2 = toX(arc.to);
          const midX = (x1 + x2) / 2;
          const ctrlY = Math.abs(arc.delta) >= 10 ? 6 : 14;
          const isLast = arc.idx === arcs.length - 1;
          const stroke = arc.delta >= 0 ? '#059669' : '#e11d48';
          const label = arc.delta >= 0 ? `+${arc.delta}` : String(arc.delta);
          return (
            <g key={arc.idx}>
              <path
                d={`M ${x1} ${axisY - 2} Q ${midX} ${ctrlY} ${x2} ${axisY - 2}`}
                fill="none"
                stroke={stroke}
                strokeWidth="1.3"
              />
              <text x={midX} y={ctrlY + 5} textAnchor="middle" fontSize="7" fontWeight="800" fill={stroke}>
                {label}
              </text>
              <circle
                cx={x2}
                cy={axisY}
                r="3.2"
                fill={isLast && hideEnd ? '#ecfdf5' : stroke}
                stroke={stroke}
                strokeWidth="1.2"
                strokeDasharray={isLast && hideEnd ? '2 1.5' : undefined}
              />
              {isLast && (
                <text x={x2} y={axisY + 14} textAnchor="middle" fontSize="8" fontWeight="900" fill={stroke}>
                  {hideEnd ? '?' : endVal}
                </text>
              )}
            </g>
          );
        })}

        <circle cx={toX(start)} cy={axisY} r="3.4" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
        {start !== minVal && start !== maxVal && (
          <text x={toX(start)} y={axisY + 14} textAnchor="middle" fontSize="8" fontWeight="800" fill="#92400e">
            {start}
          </text>
        )}
      </svg>
      <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
        {hideEnd ? (
          <>
            Landing: <span className="inline-block w-12 border-b border-slate-700" />
          </>
        ) : (
          <span>Landing: {endVal}</span>
        )}
      </div>
    </div>
  );
}

const PRINT_COIN_STYLE: Record<
  'penny' | 'nickel' | 'dime' | 'quarter',
  { value: number; short: string; r: number; fill: string; stroke: string; text: string }
> = {
  penny: { value: 1, short: '1¢', r: 9, fill: '#f5d0b5', stroke: '#9a3412', text: '#7c2d12' },
  nickel: { value: 5, short: '5¢', r: 10.5, fill: '#e2e8f0', stroke: '#475569', text: '#1e293b' },
  dime: { value: 10, short: '10¢', r: 8, fill: '#f1f5f9', stroke: '#334155', text: '#0f172a' },
  quarter: { value: 25, short: '25¢', r: 12.5, fill: '#cbd5e1', stroke: '#1e293b', text: '#0f172a' },
};

function PrintCoinTray({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'coin-tray' }>;
}) {
  const coins = visual.coins.slice(0, 20);
  const hideTotal = visual.hideTotal ?? true;
  const totalCents = coins.reduce((sum, c) => sum + PRINT_COIN_STYLE[c].value, 0);

  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-400 bg-slate-50 p-1.5 print-swatch">
        {coins.map((coin, idx) => {
          const meta = PRINT_COIN_STYLE[coin];
          return (
            <svg key={`${coin}-${idx}`} viewBox="0 0 30 30" className="h-7 w-7 shrink-0" aria-hidden="true">
              <circle cx="15" cy="15" r={meta.r} fill={meta.fill} stroke={meta.stroke} strokeWidth="1.4" />
              <text x="15" y="18" textAnchor="middle" fontSize="7" fontWeight="800" fill={meta.text}>
                {meta.short}
              </text>
            </svg>
          );
        })}
      </div>
      <div className="tabular-nums flex items-center justify-between text-[10px] font-bold text-slate-700">
        {hideTotal ? (
          <span className="rounded border border-dashed border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-900 print-swatch">
            Total: ?¢
          </span>
        ) : (
          <span className="rounded border border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-950 print-swatch">
            Total: {totalCents}¢
          </span>
        )}
        <span>
          Amount: <span className="inline-block w-12 border-b border-slate-700" /> ¢
        </span>
      </div>
    </div>
  );
}

function PrintClockFace({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'clock-face' }>;
}) {
  const rawHour = Number.isFinite(visual.hour) ? Math.round(visual.hour) : 12;
  const h = ((((rawHour - 1) % 12) + 12) % 12) + 1;
  const m = Number.isFinite(visual.minute)
    ? Math.max(0, Math.min(59, Math.round(visual.minute)))
    : 0;
  const precision = visual.precision ?? '5-min';
  const hideDigital = visual.hideDigital ?? true;
  const minDeg = m * 6 - 90;
  const hourDeg = ((h % 12) + m / 60) * 30 - 90;
  const minRad = (minDeg * Math.PI) / 180;
  const hourRad = (hourDeg * Math.PI) / 180;
  const cx = 50;
  const cy = 50;

  return (
    <div className="mt-1.5 flex items-center gap-3">
      <svg viewBox="0 0 100 100" className="h-22 w-22 shrink-0 print-swatch" role="img" aria-label="Analog clock face">
        <circle cx={cx} cy={cy} r="44" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
        {Array.from({ length: 60 }, (_, idx) => {
          if (precision === 'hour' && idx !== 0) return null;
          if (precision === 'half-hour' && idx !== 0 && idx !== 30) return null;
          const ang = ((idx * 6 - 90) * Math.PI) / 180;
          const isMajor = idx % 5 === 0;
          const rIn = isMajor ? 37.5 : 40.5;
          return (
            <line
              key={idx}
              x1={cx + rIn * Math.cos(ang)}
              y1={cy + rIn * Math.sin(ang)}
              x2={cx + 43 * Math.cos(ang)}
              y2={cy + 43 * Math.sin(ang)}
              stroke={isMajor ? '#0f172a' : '#94a3b8'}
              strokeWidth={isMajor ? '1.3' : '0.7'}
            />
          );
        })}
        {Array.from({ length: 12 }, (_, idx) => {
          const num = idx + 1;
          const ang = ((num * 30 - 90) * Math.PI) / 180;
          return (
            <text
              key={num}
              x={cx + 30.5 * Math.cos(ang)}
              y={cy + 30.5 * Math.sin(ang) + 2.8}
              textAnchor="middle"
              fontSize="8"
              fontWeight="800"
              fill="#0f172a"
            >
              {num}
            </text>
          );
        })}
        <line
          x1={cx}
          y1={cy}
          x2={cx + 21 * Math.cos(hourRad)}
          y2={cy + 21 * Math.sin(hourRad)}
          stroke="#b45309"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1={cx}
          y1={cy}
          x2={cx + 33 * Math.cos(minRad)}
          y2={cy + 33 * Math.sin(minRad)}
          stroke="#4338ca"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="2.4" fill="#0f172a" />
      </svg>
      <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
        {hideDigital ? (
          <>
            <span className="inline-block rounded border border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-extrabold text-indigo-950 print-swatch">
              ?:??
            </span>
            <div>
              Time: <span className="inline-block w-6 border-b border-slate-700" /> :{' '}
              <span className="inline-block w-6 border-b border-slate-700" />
            </div>
          </>
        ) : (
          <div className="font-extrabold text-indigo-950">
            Time: {h}:{String(m).padStart(2, '0')}
          </div>
        )}
      </div>
    </div>
  );
}

function PrintRulerMeasure({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'ruler-measure' }>;
}) {
  const maxUnits = Math.max(1, Math.min(30, Math.round(visual.maxUnits)));
  const objUnits = Math.max(0, Math.min(maxUnits, Math.round(visual.objectUnits ?? 0)));
  const label = visual.objectLabel ?? 'Ribbon';
  const hideMeasurement = visual.hideMeasurement ?? true;
  const leftPad = 14;
  const rulerW = 212;
  const stepW = rulerW / maxUnits;

  return (
    <div className="mt-1.5 space-y-1">
      <svg viewBox="0 0 240 54" className="h-14 w-full print-swatch" role="img" aria-label={`${visual.unit} ruler`}>
        {objUnits > 0 && (
          <g>
            <rect
              x={leftPad}
              y="4"
              width={objUnits * stepW}
              height="12"
              rx="2"
              fill="#d1fae5"
              stroke="#047857"
              strokeWidth="1.2"
            />
            <text
              x={leftPad + (objUnits * stepW) / 2}
              y="12.5"
              textAnchor="middle"
              fontSize="7"
              fontWeight="800"
              fill="#065f46"
            >
              {hideMeasurement ? `${label}: ?` : `${label} (${objUnits} ${visual.unit})`}
            </text>
          </g>
        )}
        <rect x={leftPad} y="20" width={rulerW} height="28" fill="#fef3c7" stroke="#92400e" strokeWidth="1.2" />
        {Array.from({ length: maxUnits + 1 }, (_, i) => {
          const x = leftPad + i * stepW;
          const showNum = maxUnits <= 15 || i % 2 === 0 || i === maxUnits;
          return (
            <g key={i}>
              <line x1={x} y1="20" x2={x} y2="31" stroke="#78350f" strokeWidth="1.1" />
              {showNum && (
                <text x={x} y="42" textAnchor="middle" fontSize="7" fontWeight="800" fill="#78350f">
                  {i}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="tabular-nums flex items-center justify-between text-[10px] font-bold text-slate-700">
        {hideMeasurement ? (
          <span className="rounded border border-dashed border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-900 print-swatch">
            Length: ? {visual.unit}
          </span>
        ) : objUnits > 0 ? (
          <span className="rounded border border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-950 print-swatch">
            {label}: {objUnits} {visual.unit}
          </span>
        ) : (
          <span className="rounded border border-dashed border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-900 print-swatch">
            Length: ___ {visual.unit}
          </span>
        )}
        <span>
          Length: <span className="inline-block w-12 border-b border-slate-700" /> {visual.unit}
        </span>
      </div>
    </div>
  );
}

export function renderK2Visual(visual: K2WorksheetVisual): ReactElement {
  switch (visual.kind) {
    case 'ten-frame':
      return <PrintTenFrame visual={visual} />;
    case 'number-bond':
      return <PrintNumberBond visual={visual} />;
    case 'base-ten-chart':
      return <PrintBaseTenChart visual={visual} />;
    case 'open-number-line':
      return <PrintOpenNumberLine visual={visual} />;
    case 'coin-tray':
      return <PrintCoinTray visual={visual} />;
    case 'clock-face':
      return <PrintClockFace visual={visual} />;
    case 'ruler-measure':
      return <PrintRulerMeasure visual={visual} />;
  }
}
