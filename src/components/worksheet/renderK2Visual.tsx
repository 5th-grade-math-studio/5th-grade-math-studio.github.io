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
  const start = visual.start ?? minVal;
  const jumps = visual.jumps ?? [];
  const hideEnd = visual.hideEnd ?? true;

  const leftPad = 18;
  const lineW = 204;
  const axisY = 40;
  const svgW = 240;
  const svgH = 66;

  let cursor = start;
  const rawStops = [start];
  const arcs = jumps.map((delta, idx) => {
    const from = cursor;
    const to = cursor + delta;
    cursor = to;
    rawStops.push(to);
    return { idx, from, to, delta };
  });
  const endVal = cursor;

  const loStop = Math.min(...rawStops);
  const hiStop = Math.max(...rawStops);
  const fullSpan = Math.max(1, maxVal - minVal);
  const minArcFullPx =
    arcs.length > 0 ? Math.min(...arcs.map((a) => (Math.abs(a.delta) / fullSpan) * lineW)) : lineW;
  const leftMarginFullPx = loStop === minVal ? 999 : ((loStop - minVal) / fullSpan) * lineW;
  const rightMarginFullPx = hiStop === maxVal ? 999 : ((maxVal - hiStop) / fullSpan) * lineW;

  let dispMin = minVal;
  let dispMax = maxVal;
  if (
    arcs.length > 0 &&
    (minArcFullPx < 20 || leftMarginFullPx < 26 || rightMarginFullPx < 26)
  ) {
    const activeSpan = Math.max(4, hiStop - loStop);
    const pad = Math.max(3, Math.ceil(activeSpan * 0.28));
    const stepRound = activeSpan >= 50 ? 10 : activeSpan >= 12 ? 5 : 1;
    dispMin = Math.max(minVal, Math.floor((loStop - pad) / stepRound) * stepRound);
    dispMax = Math.min(maxVal, Math.ceil((hiStop + pad) / stepRound) * stepRound);
    if (dispMax - dispMin < 6) {
      dispMin = Math.max(minVal, loStop - 3);
      dispMax = Math.min(maxVal, hiStop + 3);
    }
    if (dispMax <= dispMin) {
      dispMin = minVal;
      dispMax = maxVal;
    }
  }

  const dispSpan = Math.max(1, dispMax - dispMin);
  const toX = (val: number) => {
    const clamped = Math.max(dispMin, Math.min(dispMax, val));
    return leftPad + ((clamped - dispMin) / dispSpan) * lineW;
  };

  type Box = { left: number; top: number; right: number; bottom: number };
  const textBox = (x: number, y: number, txt: string, fs: number, anchor: 'start' | 'middle' | 'end' = 'middle'): Box => {
    const w = Math.max(1, txt.length) * fs * 0.62;
    const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    return { left, right: left + w, top: y - fs * 0.9, bottom: y + fs * 0.25 };
  };
  const boxesOverlap = (a: Box, b: Box, pad = 2): boolean =>
    a.left < b.right + pad && a.right + pad > b.left && a.top < b.bottom + pad && a.bottom + pad > b.top;
  const inBounds = (b: Box): boolean =>
    b.left >= 2 && b.right <= svgW - 2 && b.top >= 2 && b.bottom <= svgH - 2;

  // Above-axis jump label placement (prevents overlaps on tight multi-hop jumps)
  const placedTopBoxes: Box[] = [];
  const arcLayouts = arcs.map((arc) => {
    const x1 = toX(arc.from);
    const x2 = toX(arc.to);
    const midX = (x1 + x2) / 2;
    const label = arc.delta >= 0 ? `+${arc.delta}` : String(arc.delta);
    const defaultRow = Math.abs(arc.delta) >= 10 ? 0 : 1;
    const yCandidates = [10, 20, 30];
    const orderedRows = [
      yCandidates[defaultRow],
      ...yCandidates.filter((_, i) => i !== defaultRow),
    ];
    const xOffsets = [0, 12, -12, 24, -24, 36, -36];
    let chosenX = midX;
    let chosenY = orderedRows[0];
    let placed = false;
    for (const cy of orderedRows) {
      for (const dx of xOffsets) {
        const cx = Math.max(leftPad + 8, Math.min(leftPad + lineW - 8, midX + dx));
        const box = textBox(cx, cy, label, 7);
        if (inBounds(box) && !placedTopBoxes.some((b) => boxesOverlap(box, b))) {
          chosenX = cx;
          chosenY = cy;
          placedTopBoxes.push(box);
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed) {
      placedTopBoxes.push(textBox(chosenX, chosenY, label, 7));
    }
    const ctrlY = Math.max(4, chosenY - 4);
    return { ...arc, x1, x2, midX, label, ctrlY, labelX: chosenX, labelY: chosenY };
  });

  // Below-axis number placement (start, ?, dispMin, dispMax) with zero collision
  const placedBottomBoxes: Box[] = [];
  const placeBottom = (x: number, txt: string, fs: number): { x: number; y: number } => {
    const rows = [axisY + 13, axisY + 23];
    const dxs = [0, 8, -8, 16, -16];
    for (const ry of rows) {
      for (const dx of dxs) {
        const rx = Math.max(10, Math.min(svgW - 10, x + dx));
        const box = textBox(rx, ry, txt, fs);
        if (inBounds(box) && !placedBottomBoxes.some((b) => boxesOverlap(box, b))) {
          placedBottomBoxes.push(box);
          return { x: rx, y: ry };
        }
      }
    }
    placedBottomBoxes.push(textBox(x, rows[1], txt, fs));
    return { x, y: rows[1] };
  };

  const endX = toX(endVal);
  const startX = toX(start);
  const showMinLabel = !(hideEnd && endVal === dispMin);
  const showMaxLabel = !(hideEnd && endVal === dispMax);
  const minPos = showMinLabel ? placeBottom(leftPad, String(dispMin), 7.5) : null;
  const maxPos = showMaxLabel ? placeBottom(leftPad + lineW, String(dispMax), 7.5) : null;
  const showStartLabel = start !== dispMin && start !== dispMax;
  const startPos = showStartLabel ? placeBottom(startX, String(start), 8) : null;
  const endText = hideEnd ? '?' : String(endVal);
  const endColor = arcs.length > 0 && arcs[arcs.length - 1].delta < 0 ? '#e11d48' : '#059669';
  const endPos = arcs.length > 0 ? placeBottom(endX, endText, 8) : null;

  return (
    <div className="mt-1.5 space-y-1">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-16 w-full print-swatch" role="img" aria-label={`Open number line ${minVal} to ${maxVal}`}>
        <line x1={leftPad - 6} y1={axisY} x2={leftPad + lineW + 6} y2={axisY} stroke="#334155" strokeWidth="1.4" />
        <line x1={leftPad} y1={axisY - 4} x2={leftPad} y2={axisY + 4} stroke="#334155" strokeWidth="1.2" />
        <line x1={leftPad + lineW} y1={axisY - 4} x2={leftPad + lineW} y2={axisY + 4} stroke="#334155" strokeWidth="1.2" />
        {minPos && (
          <text x={minPos.x} y={minPos.y} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
            {dispMin}
          </text>
        )}
        {maxPos && (
          <text x={maxPos.x} y={maxPos.y} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
            {dispMax}
          </text>
        )}

        {arcLayouts.map((arc) => {
          const isLast = arc.idx === arcLayouts.length - 1;
          const stroke = arc.delta >= 0 ? '#059669' : '#e11d48';
          return (
            <g key={arc.idx}>
              <path
                d={`M ${arc.x1} ${axisY - 2} Q ${arc.midX} ${arc.ctrlY} ${arc.x2} ${axisY - 2}`}
                fill="none"
                stroke={stroke}
                strokeWidth="1.3"
              />
              <text x={arc.labelX} y={arc.labelY} textAnchor="middle" fontSize="7" fontWeight="800" fill={stroke}>
                {arc.label}
              </text>
              <circle
                cx={arc.x2}
                cy={axisY}
                r="3.2"
                fill={isLast && hideEnd ? '#ecfdf5' : stroke}
                stroke={stroke}
                strokeWidth="1.2"
                strokeDasharray={isLast && hideEnd ? '2 1.5' : undefined}
              />
            </g>
          );
        })}

        {endPos && (
          <text x={endPos.x} y={endPos.y} textAnchor="middle" fontSize="8" fontWeight="900" fill={endColor}>
            {endText}
          </text>
        )}

        <circle cx={startX} cy={axisY} r="3.4" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
        {startPos && (
          <text x={startPos.x} y={startPos.y} textAnchor="middle" fontSize="8" fontWeight="800" fill="#92400e">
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
  const startUnit = Math.max(0, Math.min(maxUnits - 1, Math.round(visual.startUnit ?? 0)));
  const objUnits = Math.max(0, Math.min(maxUnits - startUnit, Math.round(visual.objectUnits ?? 0)));
  const label = visual.objectLabel ?? 'Ribbon';
  const hideMeasurement = visual.hideMeasurement ?? true;
  const leftPad = 14;
  const rulerW = 212;
  const stepW = rulerW / maxUnits;
  const barX = leftPad + startUnit * stepW;
  const barW = objUnits * stepW;
  const barLabel = hideMeasurement ? `${label}: ?` : `${label} (${objUnits} ${visual.unit})`;
  const estLabelW = Math.max(1, barLabel.length) * 7 * 0.6;
  const minLabelX = Math.min(120, estLabelW / 2 + 4);
  const maxLabelX = Math.max(120, 236 - estLabelW / 2);
  const labelCenterX = Math.max(minLabelX, Math.min(maxLabelX, barX + barW / 2));

  return (
    <div className="mt-1.5 space-y-1">
      <svg viewBox="0 0 240 54" className="h-14 w-full print-swatch" role="img" aria-label={`${visual.unit} ruler`}>
        {objUnits > 0 && (
          <g>
            <rect
              x={barX}
              y="4"
              width={barW}
              height="12"
              rx="2"
              fill="#d1fae5"
              stroke="#047857"
              strokeWidth="1.2"
            />
            <text
              x={labelCenterX}
              y="12.5"
              textAnchor="middle"
              fontSize="7"
              fontWeight="800"
              fill="#065f46"
            >
              {barLabel}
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

function PrintK2Compare({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'k2-compare' }>;
}) {
  const hideComparison = visual.hideComparison ?? true;

  if (visual.variant === 'ten-frames') {
    const valA = Math.max(0, Math.min(10, Math.round(visual.valueA ?? 0)));
    const valB = Math.max(0, Math.min(10, Math.round(visual.valueB ?? 0)));
    const labelA = visual.labelA ?? 'Group A';
    const labelB = visual.labelB ?? 'Group B';

    const renderGroupFrame = (
      label: string,
      count: number,
      dotFill: string,
      dotStroke: string,
      borderCls: string
    ) => (
      <div className={`rounded-lg border ${borderCls} bg-white p-1.5 print-swatch`}>
        <div className="mb-1 text-center text-[9px] font-extrabold text-slate-800">{label}</div>
        <div className="grid grid-cols-5 gap-1">
          {Array.from({ length: 10 }, (_, idx) => {
            const filled = idx < count;
            return (
              <div
                key={idx}
                className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 bg-slate-50/70"
              >
                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
                  {filled ? (
                    <circle cx="10" cy="10" r="6.8" fill={dotFill} stroke={dotStroke} strokeWidth="1.4" />
                  ) : (
                    <circle
                      cx="10"
                      cy="10"
                      r="5.6"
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
      </div>
    );

    return (
      <div className="mt-1.5 space-y-1.5">
        <div className="grid grid-cols-2 gap-2">
          {renderGroupFrame(labelA, valA, '#f59e0b', '#92400e', 'border-amber-500')}
          {renderGroupFrame(labelB, valB, '#6366f1', '#3730a3', 'border-indigo-500')}
        </div>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
          {hideComparison ? (
            <>
              Answer: <span className="inline-block w-16 border-b border-slate-700" />
            </>
          ) : (
            <span>
              {labelA}: {valA} · {labelB}: {valB}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (visual.variant === 'number-line') {
    const valA = Number.isFinite(visual.valueA)
      ? Math.max(0, Math.min(10, Math.round(visual.valueA!)))
      : 0;
    const valB = Number.isFinite(visual.valueB)
      ? Math.max(0, Math.min(10, Math.round(visual.valueB!)))
      : 0;
    const leftPad = 16;
    const lineW = 208;
    const axisY = 42;
    const step = lineW / 10;
    const xA = leftPad + valA * step;
    const xB = leftPad + valB * step;
    const sameSpot = valA === valB;
    const clampPillX = (cx: number, halfW: number) =>
      Math.max(leftPad - 4 + halfW, Math.min(leftPad + lineW + 4 - halfW, cx));

    return (
      <div className="mt-1.5 space-y-1">
        <svg
          viewBox="0 0 240 62"
          className="h-15 w-full print-swatch"
          role="img"
          aria-label="0 to 10 comparison number line"
        >
          <line x1={leftPad - 6} y1={axisY} x2={leftPad + lineW + 6} y2={axisY} stroke="#334155" strokeWidth="1.4" />
          {Array.from({ length: 11 }, (_, i) => {
            const tx = leftPad + i * step;
            return (
              <g key={i}>
                <line x1={tx} y1={axisY - 4} x2={tx} y2={axisY + 4} stroke="#334155" strokeWidth="1.1" />
                <text x={tx} y={axisY + 14} textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#334155">
                  {i}
                </text>
              </g>
            );
          })}

          {sameSpot ? (
            <g>
              <line x1={xA} y1="22" x2={xA} y2={axisY - 4} stroke="#475569" strokeWidth="1" strokeDasharray="2 1.5" />
              <rect
                x={clampPillX(xA, 21) - 21}
                y="8"
                width="42"
                height="13"
                rx="3"
                fill="#eef2f6"
                stroke="#334155"
                strokeWidth="1"
              />
              <text x={clampPillX(xA, 21)} y="17.5" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#0f172a">
                A &amp; B: {valA}
              </text>
              <circle cx={xA - 3.2} cy={axisY} r="3.2" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
              <circle cx={xA + 3.2} cy={axisY} r="3.2" fill="#6366f1" stroke="#3730a3" strokeWidth="1.2" />
            </g>
          ) : (
            <>
              <g>
                <line x1={xA} y1="15" x2={xA} y2={axisY - 4} stroke="#b45309" strokeWidth="1" strokeDasharray="2 1.5" />
                <rect
                  x={clampPillX(xA, 14) - 14}
                  y="2"
                  width="28"
                  height="13"
                  rx="3"
                  fill="#fef3c7"
                  stroke="#d97706"
                  strokeWidth="1"
                />
                <text x={clampPillX(xA, 14)} y="11.5" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#92400e">
                  A: {valA}
                </text>
                <circle cx={xA} cy={axisY} r="3.6" fill="#f59e0b" stroke="#92400e" strokeWidth="1.3" />
              </g>
              <g>
                <line x1={xB} y1="30" x2={xB} y2={axisY - 4} stroke="#4338ca" strokeWidth="1" strokeDasharray="2 1.5" />
                <rect
                  x={clampPillX(xB, 14) - 14}
                  y="17"
                  width="28"
                  height="13"
                  rx="3"
                  fill="#e0e7ff"
                  stroke="#4f46e5"
                  strokeWidth="1"
                />
                <text x={clampPillX(xB, 14)} y="26.5" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#3730a3">
                  B: {valB}
                </text>
                <circle cx={xB} cy={axisY} r="3.6" fill="#6366f1" stroke="#3730a3" strokeWidth="1.3" />
              </g>
            </>
          )}
        </svg>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
          Answer: <span className="inline-block w-14 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  if (visual.variant === 'place-value') {
    const valA = Math.max(0, Math.min(999, Math.round(visual.valueA ?? 0)));
    const valB = Math.max(0, Math.min(999, Math.round(visual.valueB ?? 0)));
    const useHundreds = valA >= 100 || valB >= 100;
    const cols = useHundreds ? (['H', 'T', 'O'] as const) : (['T', 'O'] as const);
    const digitsOf = (n: number) => String(n).padStart(cols.length, ' ').split('');
    const dA = digitsOf(valA);
    const dB = digitsOf(valB);

    return (
      <div className="mt-1.5 space-y-1.5">
        <table className="w-full border-collapse text-center text-[10px]">
          <thead>
            <tr className="bg-slate-100 print-swatch">
              {cols.map((col) => (
                <th key={col} className="border border-slate-400 py-0.5 font-extrabold text-slate-700">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {dA.map((ch, idx) => (
                <td key={idx} className="tabular-nums h-5 border border-slate-400 bg-amber-50/50 font-extrabold text-slate-900 print-swatch">
                  {ch === ' ' ? '' : ch}
                </td>
              ))}
            </tr>
            <tr>
              {dB.map((ch, idx) => (
                <td key={idx} className="tabular-nums h-5 border border-slate-400 bg-indigo-50/50 font-extrabold text-slate-900 print-swatch">
                  {ch === ' ' ? '' : ch}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <div className="tabular-nums flex items-center justify-end gap-1.5 text-[11px] font-extrabold text-slate-900">
          <span>{valA}</span>
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-600" />
          <span>{valB}</span>
        </div>
      </div>
    );
  }

  if (visual.variant === 'balance-eq') {
    const leftExpr = visual.labelA ?? '?';
    const rightExpr = visual.labelB ?? '?';
    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 240 62" className="h-15 w-full print-swatch" role="img" aria-label="Equation balance scale">
          <polygon points="120,40 108,58 132,58" fill="#eef2f6" stroke="#334155" strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="46" y1="38" x2="194" y2="38" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
          <line x1="50" y1="32" x2="50" y2="38" stroke="#475569" strokeWidth="1.3" />
          <line x1="190" y1="32" x2="190" y2="38" stroke="#475569" strokeWidth="1.3" />
          <rect x="12" y="10" width="80" height="22" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
          <text x="52" y="24" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#78350f">
            {leftExpr}
          </text>
          <rect x="148" y="10" width="80" height="22" rx="4" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="1.2" />
          <text x="188" y="24" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#312e81">
            {rightExpr}
          </text>
          <circle cx="120" cy="21" r="10" fill="#ffffff" stroke="#334155" strokeWidth="1.3" strokeDasharray="2.5 2" />
          <text x="120" y="24.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0f172a">
            ?
          </text>
        </svg>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
          Answer: <span className="inline-block w-16 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  if (visual.variant === 'length-order') {
    const items = (visual.items ?? []).slice(0, 5);
    const maxUnits = Math.max(1, ...items.map((it) => Math.max(1, it.units)));
    const rowH = 15;
    const labelW = 60;
    const trackW = 148;
    const svgH = Math.max(30, items.length * rowH + 6);
    const fills = ['#fef3c7', '#e0e7ff', '#d1fae5', '#eef2f6', '#ffe4e6'];
    const strokes = ['#b45309', '#4338ca', '#047857', '#334155', '#be123c'];

    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox={`0 0 220 ${svgH}`} className="w-full print-swatch" role="img" aria-label="Length comparison bars">
          {items.map((item, idx) => {
            const units = Math.max(1, item.units);
            const y = 3 + idx * rowH;
            const barW = Math.max(8, (units / maxUnits) * trackW);
            const fill = fills[idx % fills.length];
            const stroke = strokes[idx % strokes.length];
            const showSegs = Number.isInteger(units) && units <= 20;
            const segW = barW / units;
            return (
              <g key={`${item.label}-${idx}`}>
                <text x={labelW - 4} y={y + 8.5} textAnchor="end" fontSize="8" fontWeight="800" fill="#1e293b">
                  {item.label.slice(0, 12)}
                </text>
                {showSegs ? (
                  Array.from({ length: units }, (_, sIdx) => (
                    <rect
                      key={sIdx}
                      x={labelW + sIdx * segW}
                      y={y + 1}
                      width={segW}
                      height={10}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth="0.75"
                    />
                  ))
                ) : (
                  <rect
                    x={labelW}
                    y={y + 1}
                    width={barW}
                    height={10}
                    rx="2"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="0.9"
                  />
                )}
              </g>
            );
          })}
        </svg>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
          Answer: <span className="inline-block w-24 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  // variant === 'weight-capacity'
  const labelA = visual.labelA ?? 'Item A';
  const labelB = visual.labelB ?? 'Item B';
  const valA = visual.valueA ?? 0;
  const valB = visual.valueB ?? 0;
  const unitText = visual.unitLabel ? ` ${visual.unitLabel}` : '';

  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col items-center rounded-lg border border-amber-500 bg-amber-50/50 p-1.5 print-swatch">
          <svg viewBox="0 0 80 34" className="h-8 w-18" aria-hidden="true">
            <path d="M12 18 Q40 32 68 18 Z" fill="#fef3c7" stroke="#92400e" strokeWidth="1.3" />
            <line x1="10" y1="18" x2="70" y2="18" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <div className="text-center text-[9px] font-extrabold text-slate-900">{labelA}</div>
          <div className="tabular-nums text-[9px] font-bold text-amber-900">
            {valA}
            {unitText}
          </div>
        </div>
        <div className="flex flex-col items-center rounded-lg border border-indigo-500 bg-indigo-50/50 p-1.5 print-swatch">
          <svg viewBox="0 0 80 34" className="h-8 w-18" aria-hidden="true">
            <path d="M12 18 Q40 32 68 18 Z" fill="#e0e7ff" stroke="#3730a3" strokeWidth="1.3" />
            <line x1="10" y1="18" x2="70" y2="18" stroke="#312e81" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <div className="text-center text-[9px] font-extrabold text-slate-900">{labelB}</div>
          <div className="tabular-nums text-[9px] font-bold text-indigo-900">
            {valB}
            {unitText}
          </div>
        </div>
      </div>
      <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
        Answer: <span className="inline-block w-20 border-b border-slate-700" />
      </div>
    </div>
  );
}

function PrintK2ShapeDiagram({
  visual,
}: {
  visual: Extract<K2WorksheetVisual, { kind: 'k2-shape-diagram' }>;
}) {
  if (visual.variant === 'flat-shape') {
    const shapeId = visual.shapeId ?? 'triangle';
    const deg = visual.rotationDeg ?? 0;
    const rotTransform = deg !== 0 ? `rotate(${deg} 60 46)` : undefined;

    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox="0 0 120 92" className="h-20 w-26 shrink-0 print-swatch" role="img" aria-label="Rotated 2D shape outline">
          <g transform={rotTransform}>
            {shapeId === 'circle' && (
              <circle cx="60" cy="46" r="28" fill="#eef2f6" stroke="#1e293b" strokeWidth="1.8" />
            )}
            {shapeId === 'triangle' && (
              <polygon points="60,14 24,74 96,74" fill="#fef3c7" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
            )}
            {shapeId === 'square' && (
              <rect x="34" y="20" width="52" height="52" fill="#e0e7ff" stroke="#1e293b" strokeWidth="1.8" />
            )}
            {shapeId === 'rectangle' && (
              <rect x="18" y="26" width="84" height="40" fill="#d1fae5" stroke="#1e293b" strokeWidth="1.8" />
            )}
            {shapeId === 'hexagon' && (
              <polygon
                points="60,14 88,30 88,62 60,78 32,62 32,30"
                fill="#ffe4e6"
                stroke="#1e293b"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            )}
            {shapeId !== 'circle' &&
              shapeId !== 'triangle' &&
              shapeId !== 'square' &&
              shapeId !== 'rectangle' &&
              shapeId !== 'hexagon' && (
                <polygon points="60,14 24,74 96,74" fill="#fef3c7" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
              )}
          </g>
        </svg>
        <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
          <div>Count carefully:</div>
          <div>
            Answer: <span className="inline-block w-12 border-b border-slate-700" />
          </div>
        </div>
      </div>
    );
  }

  if (visual.variant === 'solid-shape') {
    const shapeId = visual.shapeId ?? 'cube';
    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox="0 0 120 92" className="h-20 w-26 shrink-0 print-swatch" role="img" aria-label="3D solid shape diagram">
          {shapeId === 'cube' && (
            <g>
              <polygon points="30,34 68,34 86,20 48,20" fill="#e0e7ff" stroke="#1e293b" strokeWidth="1.4" strokeLinejoin="round" />
              <polygon points="68,34 86,20 86,58 68,72" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.4" strokeLinejoin="round" />
              <rect x="30" y="34" width="38" height="38" fill="#eef2f6" stroke="#1e293b" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="58" stroke="#64748b" strokeWidth="1" strokeDasharray="2.5 2" />
              <line x1="30" y1="72" x2="48" y2="58" stroke="#64748b" strokeWidth="1" strokeDasharray="2.5 2" />
              <line x1="48" y1="58" x2="86" y2="58" stroke="#64748b" strokeWidth="1" strokeDasharray="2.5 2" />
            </g>
          )}
          {shapeId === 'sphere' && (
            <g>
              <circle cx="60" cy="46" r="28" fill="#eef2f6" stroke="#1e293b" strokeWidth="1.6" />
              <ellipse cx="60" cy="46" rx="28" ry="9" fill="none" stroke="#475569" strokeWidth="1" strokeDasharray="3 2" />
              <path d="M46 22 Q38 46 46 70" fill="none" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2.5 2" />
            </g>
          )}
          {shapeId === 'cone' && (
            <g>
              <path d="M32 68 L60 14 L88 68" fill="#fef3c7" stroke="#1e293b" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M32 68 A28 8 0 0 0 88 68" fill="#fde68a" stroke="#1e293b" strokeWidth="1.5" />
              <path d="M32 68 A28 8 0 0 1 88 68" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
            </g>
          )}
          {shapeId === 'cylinder' && (
            <g>
              <path d="M32 24 L32 68 A28 8 0 0 0 88 68 L88 24" fill="#d1fae5" stroke="#1e293b" strokeWidth="1.5" />
              <ellipse cx="60" cy="24" rx="28" ry="8" fill="#ecfdf5" stroke="#1e293b" strokeWidth="1.5" />
              <path d="M32 68 A28 8 0 0 1 88 68" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
            </g>
          )}
        </svg>
        <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
          <div>Inspect the 3D solid:</div>
          <div>
            Answer: <span className="inline-block w-12 border-b border-slate-700" />
          </div>
        </div>
      </div>
    );
  }

  if (visual.variant === 'position') {
    const subject = visual.subjectLabel ?? 'Object';
    const anchor = visual.anchorLabel ?? 'Anchor';
    return (
      <div className="mt-1.5 space-y-1.5">
        <div className="flex items-center justify-around gap-2 rounded-lg border-2 border-dashed border-slate-400 bg-slate-50 px-2 py-2.5 print-swatch">
          <span className="rounded-md border border-amber-500 bg-amber-50 px-2 py-1 text-[10px] font-extrabold text-amber-950">
            {subject}
          </span>
          <span className="text-[10px] font-bold text-slate-400">?</span>
          <span className="rounded-md border border-indigo-500 bg-indigo-50 px-2 py-1 text-[10px] font-extrabold text-indigo-950">
            {anchor}
          </span>
        </div>
        <div className="text-right text-[10px] font-bold text-slate-700">
          Position word: <span className="inline-block w-20 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  if (visual.variant === 'shape-puzzle') {
    const targetName = visual.targetName ?? 'Shape';
    const pieceName = visual.pieceName ?? 'shapes';
    const lowerTarget = targetName.toLowerCase();
    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox="0 0 120 78" className="h-18 w-28 shrink-0 print-swatch" role="img" aria-label={`Target ${targetName} silhouette`}>
          {lowerTarget.includes('hexagon') ? (
            <polygon
              points="60,8 92,24 92,54 60,70 28,54 28,24"
              fill="#f8fafc"
              stroke="#334155"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          ) : lowerTarget.includes('triangle') ? (
            <polygon
              points="60,10 18,68 102,68"
              fill="#f8fafc"
              stroke="#334155"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          ) : lowerTarget.includes('square') ? (
            <rect
              x="32"
              y="11"
              width="56"
              height="56"
              fill="#f8fafc"
              stroke="#334155"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          ) : (
            <rect
              x="14"
              y="16"
              width="92"
              height="46"
              fill="#f8fafc"
              stroke="#334155"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          )}
          <text x="60" y="44" textAnchor="middle" fontSize="13" fontWeight="900" fill="#475569">
            ?
          </text>
        </svg>
        <div className="tabular-nums flex-1 space-y-1 text-[10px] font-bold text-slate-700">
          <div className="text-slate-900">Build: {targetName}</div>
          <div>Use: {pieceName}</div>
          <div>
            Pieces: <span className="inline-block w-10 border-b border-slate-700" />
          </div>
        </div>
      </div>
    );
  }

  // variant === 'equal-shares'
  const shares = visual.shares ?? 2;
  const shareShape = visual.shareShape ?? 'circle';

  return (
    <div className="mt-1.5 flex items-center gap-3">
      <svg viewBox="0 0 120 84" className="h-20 w-26 shrink-0 print-swatch" role="img" aria-label={`Partitioned ${shareShape}`}>
        {shareShape === 'circle' ? (
          <g>
            <circle cx="60" cy="42" r="30" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
            {shares === 2 && <line x1="60" y1="12" x2="60" y2="72" stroke="#1e293b" strokeWidth="1.4" />}
            {shares === 3 && (
              <>
                <line x1="60" y1="42" x2="60" y2="12" stroke="#1e293b" strokeWidth="1.4" />
                <line x1="60" y1="42" x2="86" y2="57" stroke="#1e293b" strokeWidth="1.4" />
                <line x1="60" y1="42" x2="34" y2="57" stroke="#1e293b" strokeWidth="1.4" />
              </>
            )}
            {shares === 4 && (
              <>
                <line x1="60" y1="12" x2="60" y2="72" stroke="#1e293b" strokeWidth="1.4" />
                <line x1="30" y1="42" x2="90" y2="42" stroke="#1e293b" strokeWidth="1.4" />
              </>
            )}
          </g>
        ) : shareShape === 'square' ? (
          <g>
            <rect x="30" y="12" width="60" height="60" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
            {Array.from({ length: shares - 1 }, (_, i) => {
              const x = 30 + ((i + 1) * 60) / shares;
              return <line key={i} x1={x} y1="12" x2={x} y2="72" stroke="#1e293b" strokeWidth="1.3" />;
            })}
          </g>
        ) : (
          <g>
            <rect x="14" y="18" width="92" height="48" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
            {Array.from({ length: shares - 1 }, (_, i) => {
              const x = 14 + ((i + 1) * 92) / shares;
              return <line key={i} x1={x} y1="18" x2={x} y2="66" stroke="#1e293b" strokeWidth="1.3" />;
            })}
          </g>
        )}
      </svg>
      <div className="flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
        <div>Equal shares:</div>
        <div>
          Name: <span className="inline-block w-18 border-b border-slate-700" />
        </div>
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
    case 'k2-compare':
      return <PrintK2Compare visual={visual} />;
    case 'k2-shape-diagram':
      return <PrintK2ShapeDiagram visual={visual} />;
  }
}
