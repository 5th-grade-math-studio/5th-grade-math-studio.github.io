import type { ReactElement } from 'react';
import { BOX_DIV_PLACE_LABELS, PRINT_AREA_COLS, PRINT_BOX_COLS } from './sharedPrintHelpers.tsx';
import type { G4WorksheetVisual } from './types.ts';

function PrintG4FactorsMultiples({ visual }: { visual: Extract<G4WorksheetVisual, { kind: 'g4-factors-multiples' }> }) {
  if (visual.variant === 'multiples') {
    const label = visual.secondNumber
      ? `Multiples of ${visual.number} and ${visual.secondNumber}`
      : `Multiples of ${visual.number}`;
    return (
      <div className="mt-1.5 space-y-1.5">
        <div className="text-[10px] font-bold text-slate-600">{label}</div>
        <div className="grid grid-cols-6 gap-1">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex h-7 items-center justify-center rounded border border-slate-500 bg-white text-[9px] text-slate-400">
              {i === 0 ? visual.number : ''}
            </div>
          ))}
        </div>
        {visual.secondNumber ? (
          <div className="text-[10px] font-bold text-slate-700">
            Common: ____________ &nbsp; LCM: ______
          </div>
        ) : (
          <div className="text-[10px] font-bold text-slate-700">Skip-count rule: + {visual.number} each jump</div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex items-center gap-2">
        <div className="tabular-nums flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-indigo-600 bg-indigo-50 text-sm font-black text-indigo-950 print-swatch">
          {visual.number}
        </div>
        <div className="flex-1 rounded-lg border border-dashed border-slate-400 bg-slate-50 p-1.5 text-[10px] font-bold text-slate-600 print-swatch">
          <div>Factor pairs (rows × cols):</div>
          <svg
            viewBox="0 0 180 40"
            className="mt-1 h-10 w-full rounded border border-slate-300 bg-white print-swatch"
            role="img"
            aria-label="Factor pairs sketch grid"
          >
            {Array.from({ length: 17 }, (_, c) => (
              <line
                key={`vc-${c}`}
                x1={(c + 1) * 10}
                y1="0"
                x2={(c + 1) * 10}
                y2="40"
                stroke="#cbd5e1"
                strokeWidth="0.6"
              />
            ))}
            {Array.from({ length: 3 }, (_, r) => (
              <line
                key={`hr-${r}`}
                x1="0"
                y1={(r + 1) * 10}
                x2="180"
                y2={(r + 1) * 10}
                stroke="#cbd5e1"
                strokeWidth="0.6"
              />
            ))}
          </svg>
        </div>
      </div>
      {visual.variant === 'prime' ? (
        <div className="flex gap-3 text-[10px] font-bold text-slate-800">
          <span>☐ Prime (only 1 × {visual.number})</span>
          <span>☐ Composite (2+ pairs)</span>
        </div>
      ) : (
        <div className="text-[10px] font-bold text-slate-700">All factors: _________________________</div>
      )}
    </div>
  );
}

function PrintG4FractionEquivalence({
  visual,
}: {
  visual: Extract<G4WorksheetVisual, { kind: 'g4-fraction-equivalence' }>;
}) {
  const aDen = Math.max(1, visual.aDen);
  const aNum = Math.max(0, Math.min(aDen, visual.aNum));

  if (visual.variant === 'benchmark') {
    const hasSecond = visual.bNum !== undefined && visual.bDen !== undefined && visual.bDen > 0;
    return (
      <div className="mt-1.5 space-y-1.5">
        <svg viewBox="0 0 240 46" className="h-11 w-full print-swatch" role="img" aria-label="0 to 1 benchmark number line">
          <line x1="20" y1="22" x2="220" y2="22" stroke="#334155" strokeWidth="1.5" />
          <line x1="20" y1="15" x2="20" y2="29" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="120" y1="8" x2="120" y2="30" stroke="#d97706" strokeWidth="1.4" strokeDasharray="3 2" />
          <line x1="220" y1="15" x2="220" y2="29" stroke="#0f172a" strokeWidth="1.6" />
          <text x="20" y="40" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0f172a">
            0
          </text>
          <text x="120" y="40" textAnchor="middle" fontSize="9" fontWeight="800" fill="#92400e">
            1/2
          </text>
          <text x="220" y="40" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0f172a">
            1
          </text>
        </svg>
        <div className="tabular-nums flex items-center justify-between text-[11px] font-bold text-slate-800">
          <span>
            {visual.aNum}/{aDen}{' '}
            <span className="mx-1 inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-600 align-middle" />{' '}
            {hasSecond ? `${visual.bNum}/${visual.bDen}` : '1/2'}
          </span>
          <span className="text-[10px] text-slate-600">Mark on line</span>
        </div>
      </div>
    );
  }

  const barW = 166;
  const barH = 14;
  const targetDen = Math.max(
    1,
    visual.bDen ?? aDen * Math.max(1, visual.multiplier ?? 2)
  );
  const bNum = visual.bNum !== undefined ? Math.max(0, Math.min(targetDen, visual.bNum)) : 0;

  const renderStrip = (den: number, shaded: number, fill: string, label: string, y: number) => {
    const partW = barW / den;
    return (
      <g>
        <text x="40" y={y + 10.5} textAnchor="end" fontSize="9" fontWeight="800" fill="#1e293b">
          {label}
        </text>
        {Array.from({ length: den }, (_, idx) => (
          <rect
            key={idx}
            x={46 + idx * partW}
            y={y}
            width={partW}
            height={barH}
            fill={idx < shaded ? fill : '#ffffff'}
            stroke="#334155"
            strokeWidth="0.9"
          />
        ))}
      </g>
    );
  };

  if (visual.variant === 'equivalent') {
    const bottomLabel = visual.bNum !== undefined ? `${visual.bNum}/${targetDen}` : `?/${targetDen}`;
    return (
      <div className="mt-1.5 space-y-1.5">
        <svg viewBox="0 0 220 38" className="w-full print-swatch" role="img" aria-label="Equivalent fraction strips">
          {renderStrip(aDen, aNum, '#e0e7ff', `${visual.aNum}/${aDen}`, 2)}
          {renderStrip(targetDen, bNum, '#d1fae5', bottomLabel, 20)}
        </svg>
        <div className="tabular-nums text-right text-[11px] font-bold text-slate-800">
          {visual.aNum}/{aDen} ={' '}
          <span className="inline-block w-8 border-b border-slate-700" /> / {targetDen}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-1.5 space-y-1.5">
      <svg viewBox="0 0 220 38" className="w-full print-swatch" role="img" aria-label="Fraction comparison strips">
        {renderStrip(aDen, aNum, '#e0e7ff', `${visual.aNum}/${aDen}`, 2)}
        {renderStrip(targetDen, bNum, '#fef3c7', `${visual.bNum ?? 0}/${targetDen}`, 20)}
      </svg>
      <div className="tabular-nums flex items-center justify-end gap-1.5 text-[11px] font-bold text-slate-800">
        <span>
          {visual.aNum}/{aDen}
        </span>
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-600" />
        <span>
          {visual.bNum ?? 0}/{targetDen}
        </span>
      </div>
    </div>
  );
}

function PrintG4FractionOperations({
  visual,
}: {
  visual: Extract<G4WorksheetVisual, { kind: 'g4-fraction-operations' }>;
}) {
  const d1 = Math.max(1, visual.d1);
  const d2 = Math.max(1, visual.d2);

  if (visual.variant === 'whole-times') {
    const copies = Math.max(1, Math.min(6, visual.times ?? (visual.w1 > 0 ? visual.w1 : 2)));
    const shaded = Math.max(0, Math.min(d1, visual.n1));
    const cols = copies > 3 ? 2 : 1;
    const rows = Math.ceil(copies / cols);
    const barW = cols === 2 ? 96 : 180;
    const barH = 12;
    const gapX = 12;
    const gapY = 5;
    const svgW = cols === 2 ? barW * 2 + gapX + 12 : barW + 12;
    const svgH = rows * (barH + gapY) + 2;
    const partW = barW / d1;

    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full print-swatch" role="img" aria-label="Whole times fraction bars">
          {Array.from({ length: copies }, (_, cIdx) => {
            const col = cols === 2 ? cIdx % 2 : 0;
            const row = cols === 2 ? Math.floor(cIdx / 2) : cIdx;
            const x0 = 6 + col * (barW + gapX);
            const y0 = 2 + row * (barH + gapY);
            return (
              <g key={cIdx}>
                {Array.from({ length: d1 }, (_, pIdx) => (
                  <rect
                    key={pIdx}
                    x={x0 + pIdx * partW}
                    y={y0}
                    width={partW}
                    height={barH}
                    fill={pIdx < shaded ? '#e0e7ff' : '#ffffff'}
                    stroke="#334155"
                    strokeWidth="0.85"
                  />
                ))}
              </g>
            );
          })}
        </svg>
        <div className="tabular-nums text-right text-[11px] font-bold text-slate-800">
          {copies} × {visual.n1}/{d1} = <span className="inline-block w-14 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  const renderMixedRow = (
    wholes: number,
    num: number,
    den: number,
    fill: string,
    label: string,
    y: number
  ) => {
    const normalizedWholes = wholes === 0 && num > den ? Math.floor(num / den) : wholes;
    const normalizedNum = wholes === 0 && num > den ? num % den : num;
    const shownWholes = Math.max(0, Math.min(3, normalizedWholes));
    const startX = 48;
    const wholeW = 16;
    const wholeGap = 3;
    const fracX = startX + (shownWholes > 0 ? shownWholes * (wholeW + wholeGap) + 3 : 0);
    const fracW = Math.max(76, 224 - fracX);
    const partW = fracW / den;
    const shaded = Math.max(0, Math.min(den, normalizedNum));

    return (
      <g>
        <text x="43" y={y + 10.5} textAnchor="end" fontSize="8.5" fontWeight="800" fill="#1e293b">
          {label}
        </text>
        {Array.from({ length: shownWholes }, (_, wIdx) => (
          <g key={`w-${wIdx}`}>
            <rect
              x={startX + wIdx * (wholeW + wholeGap)}
              y={y}
              width={wholeW}
              height="14"
              rx="2"
              fill={fill}
              stroke="#334155"
              strokeWidth="0.9"
            />
            <text
              x={startX + wIdx * (wholeW + wholeGap) + wholeW / 2}
              y={y + 10}
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="800"
              fill="#0f172a"
            >
              1
            </text>
          </g>
        ))}
        {Array.from({ length: den }, (_, pIdx) => (
          <rect
            key={`f-${pIdx}`}
            x={fracX + pIdx * partW}
            y={y}
            width={partW}
            height="14"
            fill={pIdx < shaded ? fill : '#ffffff'}
            stroke="#334155"
            strokeWidth="0.9"
          />
        ))}
      </g>
    );
  };

  const label1 = visual.w1 > 0 ? (visual.n1 > 0 ? `${visual.w1} ${visual.n1}/${d1}` : `${visual.w1}`) : `${visual.n1}/${d1}`;
  const label2 = visual.w2 > 0 ? (visual.n2 > 0 ? `${visual.w2} ${visual.n2}/${d2}` : `${visual.w2}`) : `${visual.n2}/${d2}`;
  const opSym = visual.op === 'add' ? '+' : visual.op === 'sub' ? '−' : '×';

  return (
    <div className="mt-1.5 space-y-1.5">
      <svg viewBox="0 0 230 38" className="w-full print-swatch" role="img" aria-label="Fraction operations bars">
        {renderMixedRow(visual.w1, visual.n1, d1, '#e2e8f0', label1, 2)}
        {renderMixedRow(visual.w2, visual.n2, d2, visual.op === 'sub' ? '#ffe4e6' : '#fef3c7', label2, 20)}
      </svg>
      <div className="tabular-nums text-right text-[11px] font-bold text-slate-800">
        {label1} {opSym} {label2} = <span className="inline-block w-14 border-b border-slate-700" />
      </div>
    </div>
  );
}

const G4_PLACE_COLS = ['HTh', 'TTh', 'Th', 'H', 'T', 'O'] as const;

function mapWholeToSixCols(raw: string): Record<string, string> {
  const digits = raw.replace(/[^0-9]/g, '');
  const names = ['O', 'T', 'H', 'Th', 'TTh', 'HTh'];
  const out: Record<string, string> = {};
  for (let i = 0; i < digits.length && i < names.length; i++) {
    out[names[i]] = digits[digits.length - 1 - i];
  }
  return out;
}

function parseDecimalParts(raw: string): { wholeBlocks: number; hundredths: number } {
  const cleaned = raw.trim().replace(/,/g, '');
  const [intPartRaw = '0', fracPartRaw = ''] = cleaned.split('.');
  const wholeBlocks = /^\d+$/.test(intPartRaw) ? Math.min(4, Number(intPartRaw)) : 0;
  const fracDigits = fracPartRaw.replace(/[^0-9]/g, '').padEnd(2, '0').slice(0, 2);
  const hundredths = /^\d{2}$/.test(fracDigits) ? Math.max(0, Math.min(100, Number(fracDigits))) : 0;
  return { wholeBlocks, hundredths };
}

function PrintHundredthsSvg({
  shadedCount,
  fillColor,
  label,
}: {
  shadedCount: number;
  fillColor: string;
  label: string;
}) {
  return (
    <svg viewBox="0 0 104 104" className="h-18 w-18 shrink-0 print-swatch" role="img" aria-label={label}>
      <rect x="2" y="2" width="100" height="100" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
      {shadedCount > 0 &&
        Array.from({ length: shadedCount }, (_, idx) => {
          const col = Math.floor(idx / 10);
          const row = idx % 10;
          return (
            <rect
              key={idx}
              x={2 + col * 10}
              y={2 + row * 10}
              width="10"
              height="10"
              fill={fillColor}
            />
          );
        })}
      {Array.from({ length: 9 }, (_, idx) => {
        const pos = 2 + (idx + 1) * 10;
        return (
          <g key={idx}>
            <line x1={pos} y1="2" x2={pos} y2="102" stroke="#94a3b8" strokeWidth="0.7" />
            <line x1="2" y1={pos} x2="102" y2={pos} stroke="#94a3b8" strokeWidth="0.7" />
          </g>
        );
      })}
      <rect x="2" y="2" width="100" height="100" fill="none" stroke="#1e293b" strokeWidth="1.5" />
    </svg>
  );
}

function PrintG4PlaceValueDecimals({
  visual,
}: {
  visual: Extract<G4WorksheetVisual, { kind: 'g4-place-value-decimals' }>;
}) {
  if (visual.variant === 'round-whole') {
    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 240 48" className="h-12 w-full" role="img" aria-label="Whole number rounding benchmark line">
          <line x1="16" y1="22" x2="224" y2="22" stroke="#334155" strokeWidth="1.5" />
          {Array.from({ length: 11 }, (_, i) => {
            const x = 24 + i * 19.2;
            const isEnd = i === 0 || i === 10;
            const isMid = i === 5;
            return (
              <line
                key={i}
                x1={x}
                y1={isEnd ? 13 : isMid ? 14 : 18}
                x2={x}
                y2={isEnd ? 31 : isMid ? 30 : 26}
                stroke={isMid ? '#4f46e5' : '#334155'}
                strokeWidth={isEnd ? '1.5' : isMid ? '1.3' : '0.8'}
                strokeDasharray={isMid ? '2 2' : undefined}
              />
            );
          })}
          <text x="24" y="42" textAnchor="middle" fontSize="8" fontWeight="800" fill="#0f172a">
            {visual.lower ?? '___'}
          </text>
          <text x="120" y="42" textAnchor="middle" fontSize="8" fontWeight="700" fill="#3730a3">
            {visual.mid ?? '___'}
          </text>
          <text x="216" y="42" textAnchor="middle" fontSize="8" fontWeight="800" fill="#0f172a">
            {visual.upper ?? '___'}
          </text>
        </svg>
        <div className="tabular-nums flex items-center justify-between text-[10px] font-bold text-slate-700">
          <span>
            {visual.roundTo ? `Nearest ${visual.roundTo.toLocaleString('en-US')}` : ''}
          </span>
          <span>
            Rounded: <span className="inline-block w-16 border-b border-slate-700" />
          </span>
        </div>
      </div>
    );
  }

  if (visual.variant === 'hundredths-grid') {
    const partsA = parseDecimalParts(visual.value);

    if (visual.secondValue !== undefined) {
      const partsB = parseDecimalParts(visual.secondValue);
      return (
        <div className="mt-1.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-around gap-2">
            <div className="flex items-center gap-1">
              {partsA.wholeBlocks >= 1 && (
                <div className="flex flex-col gap-0.5" aria-label={`${partsA.wholeBlocks} whole unit blocks for ${visual.value}`}>
                  {Array.from({ length: partsA.wholeBlocks }, (_, i) => (
                    <div
                      key={i}
                      className="flex h-5 w-5 items-center justify-center rounded border border-slate-700 bg-indigo-100 text-[8.5px] font-black text-indigo-950 print-swatch"
                    >
                      1
                    </div>
                  ))}
                </div>
              )}
              <PrintHundredthsSvg
                shadedCount={partsA.hundredths}
                fillColor="#e0e7ff"
                label={`10 by 10 hundredths grid for ${visual.value}`}
              />
            </div>

            <div className="flex items-center gap-1">
              {partsB.wholeBlocks >= 1 && (
                <div className="flex flex-col gap-0.5" aria-label={`${partsB.wholeBlocks} whole unit blocks for ${visual.secondValue}`}>
                  {Array.from({ length: partsB.wholeBlocks }, (_, i) => (
                    <div
                      key={i}
                      className="flex h-5 w-5 items-center justify-center rounded border border-amber-700 bg-amber-100 text-[8.5px] font-black text-amber-950 print-swatch"
                    >
                      1
                    </div>
                  ))}
                </div>
              )}
              <PrintHundredthsSvg
                shadedCount={partsB.hundredths}
                fillColor="#fef3c7"
                label={`10 by 10 hundredths grid for ${visual.secondValue}`}
              />
            </div>
          </div>

          <div className="tabular-nums flex items-center justify-center gap-1.5 text-xs font-extrabold text-slate-900">
            <span>{visual.value}</span>
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-600" />
            <span>{visual.secondValue}</span>
          </div>
        </div>
      );
    }

    return (
      <div className="mt-1.5 flex items-center gap-2.5">
        {partsA.wholeBlocks >= 1 && (
          <div className="flex flex-col gap-1" aria-label={`${partsA.wholeBlocks} whole unit blocks`}>
            {Array.from({ length: partsA.wholeBlocks }, (_, i) => (
              <div
                key={i}
                className="flex h-6 w-6 items-center justify-center rounded border border-slate-700 bg-indigo-100 text-[9px] font-black text-indigo-950 print-swatch"
              >
                1
              </div>
            ))}
          </div>
        )}
        <svg viewBox="0 0 104 104" className="h-20 w-20 shrink-0 print-swatch" role="img" aria-label="10 by 10 hundredths grid">
          <rect x="2" y="2" width="100" height="100" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
          {Array.from({ length: 9 }, (_, idx) => {
            const pos = 2 + (idx + 1) * 10;
            return (
              <g key={idx}>
                <line x1={pos} y1="2" x2={pos} y2="102" stroke="#94a3b8" strokeWidth="0.7" />
                <line x1="2" y1={pos} x2="102" y2={pos} stroke="#94a3b8" strokeWidth="0.7" />
              </g>
            );
          })}
        </svg>
        <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
          <div>Show on grid and write:</div>
          <div>
            Answer: <span className="inline-block w-16 border-b border-slate-700" />
          </div>
        </div>
      </div>
    );
  }

  // variant === 'place-value'
  const mapA = mapWholeToSixCols(visual.value);
  const mapB = visual.secondValue ? mapWholeToSixCols(visual.secondValue) : null;

  return (
    <div className="mt-1.5 space-y-1.5">
      <table className="w-full border-collapse text-center text-[10px]">
        <thead>
          <tr className="bg-slate-100 print-swatch">
            {G4_PLACE_COLS.map((c) => (
              <th key={c} className="border border-slate-400 py-0.5 font-extrabold text-slate-700">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {G4_PLACE_COLS.map((c) => (
              <td key={c} className="tabular-nums h-5 border border-slate-400 font-extrabold text-slate-900">
                {mapA[c] ?? ''}
              </td>
            ))}
          </tr>
          <tr>
            {G4_PLACE_COLS.map((c) => (
              <td key={c} className="tabular-nums h-5 border border-slate-400 bg-white font-extrabold text-slate-900">
                {mapB ? (mapB[c] ?? '') : ''}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      {visual.secondValue ? (
        <div className="tabular-nums flex items-center justify-end gap-1.5 text-[11px] font-extrabold text-slate-900">
          <span>{visual.value}</span>
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-600" />
          <span>{visual.secondValue}</span>
        </div>
      ) : (
        <div className="text-right text-[10px] font-bold text-slate-700">
          Answer: <span className="inline-block w-24 border-b border-slate-700" />
        </div>
      )}
    </div>
  );
}

function PrintG4ComparisonMeasurement({
  visual,
}: {
  visual: Extract<G4WorksheetVisual, { kind: 'g4-comparison-measurement' }>;
}) {
  if (visual.variant === 'conversion-table') {
    const factor = Math.max(1, visual.conversionFactor ?? 10);
    const unitFrom = visual.unitFrom ?? 'Unit A';
    const unitTo = visual.unitTo ?? 'Unit B';
    const rows = [1, 2, 3, 4];
    if (visual.inputAmount !== undefined && !rows.includes(visual.inputAmount)) {
      rows.push(visual.inputAmount);
    }

    return (
      <div className="mt-1.5 space-y-1.5">
        <table className="w-full border-collapse text-center text-[10px]">
          <thead>
            <tr className="bg-slate-100 print-swatch">
              <th className="border border-slate-400 px-2 py-0.5 font-extrabold text-slate-800">{unitFrom}</th>
              <th className="border border-slate-400 px-2 py-0.5 font-extrabold text-slate-800">{unitTo}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((amt) => {
              const isTarget = visual.inputAmount !== undefined && amt === visual.inputAmount;
              return (
                <tr key={amt}>
                  <td className="tabular-nums border border-slate-400 py-0.5 font-bold text-slate-900">{amt}</td>
                  <td className="tabular-nums border border-slate-400 py-0.5 font-extrabold text-slate-800">
                    {isTarget ? '____' : (amt * factor).toLocaleString('en-US')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-800">
          {visual.inputAmount ?? '___'} {unitFrom} ={' '}
          <span className="inline-block w-14 border-b border-slate-700" /> {unitTo}
        </div>
      </div>
    );
  }

  // variant === 'tape-diagram'
  const baseLabel = visual.baseVal !== undefined ? String(visual.baseVal) : '?';
  const copies = Math.max(2, Math.min(10, visual.times ?? 3));
  const startX = 36;
  const maxTrackW = 190;
  const segW = Math.min(34, Math.floor(maxTrackW / copies));

  if (visual.unknownTimes && visual.totalVal !== undefined) {
    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 236 58" className="w-full print-swatch" role="img" aria-label="Multiplicative comparison tape diagram">
          <text x="31" y="14" textAnchor="end" fontSize="8.5" fontWeight="700" fill="#334155">
            Base
          </text>
          <rect x={startX} y="3" width="34" height="15" rx="2" fill="#eef2f6" stroke="#334155" strokeWidth="1.1" />
          <text x={startX + 17} y="13.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0f172a">
            {baseLabel}
          </text>

          <text x="31" y="36" textAnchor="end" fontSize="8.5" fontWeight="700" fill="#3730a3">
            ?×
          </text>
          <rect
            x={startX}
            y="25"
            width="156"
            height="15"
            rx="2"
            fill="#e0e7ff"
            stroke="#4f46e5"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <text x={startX + 78} y="35.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#312e81">
            ? equal groups of {baseLabel}
          </text>
          <line x1={startX} y1="43" x2={startX} y2="46" stroke="#3730a3" strokeWidth="1" />
          <line x1={startX} y1="46" x2={startX + 156} y2="46" stroke="#3730a3" strokeWidth="1" />
          <line x1={startX + 156} y1="43" x2={startX + 156} y2="46" stroke="#3730a3" strokeWidth="1" />
          <text x={startX + 78} y="56" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#3730a3">
            Total = {visual.totalVal}
          </text>
        </svg>
        <div className="text-right text-[10px] font-bold text-slate-700">
          Equation: _______________ &nbsp; Answer: <span className="inline-block w-12 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  const showTotalBracket = visual.baseVal === undefined && visual.totalVal !== undefined;
  const totalTrackW = copies * segW;
  const svgH = showTotalBracket ? 58 : 46;

  return (
    <div className="mt-1.5 space-y-1">
      <svg viewBox={`0 0 236 ${svgH}`} className="w-full print-swatch" role="img" aria-label="Multiplicative comparison tape diagram">
        <text x="31" y="14" textAnchor="end" fontSize="8.5" fontWeight="700" fill="#334155">
          Base
        </text>
        <rect x={startX} y="3" width={segW} height="15" rx="2" fill="#eef2f6" stroke="#334155" strokeWidth="1.1" />
        <text x={startX + segW / 2} y="13.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0f172a">
          {baseLabel}
        </text>

        <text x="31" y="36" textAnchor="end" fontSize="8.5" fontWeight="700" fill="#3730a3">
          {copies}×
        </text>
        {Array.from({ length: copies }, (_, i) => {
          const x = startX + i * segW;
          return (
            <g key={i}>
              <rect x={x} y="25" width={segW} height="15" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="1" />
              {segW >= 15 && (
                <text x={x + segW / 2} y="35.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#312e81">
                  {baseLabel}
                </text>
              )}
            </g>
          );
        })}

        {showTotalBracket && (
          <g>
            <line x1={startX} y1="43" x2={startX} y2="46" stroke="#3730a3" strokeWidth="1" />
            <line x1={startX} y1="46" x2={startX + totalTrackW} y2="46" stroke="#3730a3" strokeWidth="1" />
            <line x1={startX + totalTrackW} y1="43" x2={startX + totalTrackW} y2="46" stroke="#3730a3" strokeWidth="1" />
            <text
              x={startX + totalTrackW / 2}
              y="56"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="800"
              fill="#3730a3"
            >
              Total = {visual.totalVal}
            </text>
          </g>
        )}
      </svg>
      <div className="text-right text-[10px] font-bold text-slate-700">
        Equation: _______________ &nbsp; Answer: <span className="inline-block w-12 border-b border-slate-700" />
      </div>
    </div>
  );
}

function PrintG4MultiDigitOps({
  visual,
}: {
  visual: Extract<G4WorksheetVisual, { kind: 'g4-multi-digit-ops' }>;
}) {
  if (visual.variant === 'box-div-1d') {
    const parts =
      visual.digitParts && visual.digitParts.length > 0
        ? visual.digitParts
        : String(visual.a)
            .split('')
            .map((d) => Number(d) || 0);
    const len = parts.length;

    return (
      <div className="mt-1.5 flex items-start gap-2">
        <div className="flex flex-col items-center pt-9">
          <span className="tabular-nums rounded border border-slate-400 bg-slate-100 px-1.5 py-0.5 text-xs font-extrabold text-slate-900 print-swatch">
            {visual.b}
          </span>
        </div>
        <div className={`grid flex-1 gap-1 ${PRINT_BOX_COLS[Math.max(1, Math.min(8, len))]}`}>
          {parts.map((digit, idx) => {
            const fromRight = len - 1 - idx;
            const label = BOX_DIV_PLACE_LABELS[BOX_DIV_PLACE_LABELS.length - 1 - fromRight] ?? '';
            return (
              <div key={idx} className="flex flex-col">
                <div className="text-center text-[9px] font-bold text-slate-500">{label}</div>
                <div className="h-5 rounded-t border border-b-0 border-slate-400 bg-slate-50 print-swatch" />
                <div className="flex h-16 flex-col justify-between border border-slate-700 bg-white p-1">
                  <div className="flex justify-end pr-0.5 text-[11px] font-bold text-slate-700">
                    <span className="tabular-nums font-extrabold text-slate-900">{digit}</span>
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-0.5 text-[9px] text-slate-500">
                    −
                  </div>
                  <div className="flex h-4 items-center justify-end text-[9px] text-slate-400">
                    {idx < len - 1 ? <span aria-hidden="true">↗</span> : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="self-end pb-1 text-xs font-bold text-slate-700">
          = <span className="inline-block w-14 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  const colLabels =
    visual.colLabels && visual.colLabels.length > 0 ? visual.colLabels : [String(visual.a)];
  const rowLabels =
    visual.rowLabels && visual.rowLabels.length > 0 ? visual.rowLabels : [String(visual.b)];

  return (
    <div className="mt-1.5 flex items-start gap-3">
      <div className="flex-1">
        <div
          className={`grid border-collapse text-center text-[10px] ${PRINT_AREA_COLS[Math.max(1, Math.min(5, colLabels.length))]}`}
        >
          <div className="flex items-center justify-center font-bold text-slate-500">×</div>
          {colLabels.map((c, idx) => (
            <div key={idx} className="tabular-nums border-b border-slate-500 pb-0.5 font-extrabold text-slate-800">
              {c}
            </div>
          ))}
          {rowLabels.map((r, rIdx) => (
            <div key={rIdx} className="contents">
              <div className="tabular-nums flex items-center justify-end border-r border-slate-500 pr-1 font-extrabold text-slate-800">
                {r}
              </div>
              {colLabels.map((_, cIdx) => (
                <div key={cIdx} className="h-7 border border-slate-400 bg-white" />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="tabular-nums flex w-20 flex-col items-end border-l border-dashed border-slate-300 pl-2 text-xs font-bold text-slate-800">
        <div>{visual.a}</div>
        <div className="w-full border-b border-slate-700 text-right">× {visual.b}</div>
        <div className="h-8" />
        <div className="w-full border-t border-slate-700" />
      </div>
    </div>
  );
}

const G4_PRINT_SHAPE_POLYGONS: Record<string, { label: string; points: string }> = {
  'equilateral-triangle': { label: 'Equilateral Triangle', points: '60,12 20,80 100,80' },
  'isosceles-triangle': { label: 'Isosceles Triangle', points: '60,10 29,80 91,80' },
  'scalene-triangle': { label: 'Scalene Triangle', points: '24,20 18,78 104,78' },
  'right-triangle': { label: 'Right Triangle', points: '24,16 24,78 96,78' },
  square: { label: 'Square', points: '26,12 94,12 94,80 26,80' },
  rectangle: { label: 'Rectangle', points: '16,20 104,20 104,72 16,72' },
  rhombus: { label: 'Rhombus', points: '60,10 102,45 60,80 18,45' },
  parallelogram: { label: 'Parallelogram', points: '32,20 104,20 88,72 16,72' },
  trapezoid: { label: 'Isosceles Trapezoid', points: '36,20 84,20 104,72 16,72' },
  'regular-hexagon': { label: 'Regular Hexagon', points: '60,10 91,28 91,64 60,82 29,64 29,28' },
};

function PrintG4AnglesShapes({
  visual,
}: {
  visual: Extract<G4WorksheetVisual, { kind: 'g4-angles-shapes' }>;
}) {
  if (visual.variant === 'circle-turn') {
    const den = Math.max(2, Math.min(12, Math.round(visual.turnDen ?? 4)));
    const num = Math.max(1, Math.min(den - 1, Math.round(visual.turnNum ?? 1)));
    const cx = 50;
    const cy = 46;
    const r = 36;
    const turnRad = (2 * Math.PI * num) / den;
    const endX = cx + r * Math.cos(turnRad);
    const endY = cy - r * Math.sin(turnRad);
    const largeArc = num / den > 0.5 ? 1 : 0;

    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox="0 0 100 92" className="h-22 w-24 shrink-0 print-swatch" role="img" aria-label={`Circle turn showing ${num}/${den} of 360 degrees`}>
          <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#1e293b" strokeWidth="1.4" />
          <path
            d={`M ${cx} ${cy} L ${cx + r} ${cy} A ${r} ${r} 0 ${largeArc} 0 ${endX} ${endY} Z`}
            fill="#e0e7ff"
            stroke="#4f46e5"
            strokeWidth="1.2"
          />
          {Array.from({ length: den }, (_, idx) => {
            const a = (2 * Math.PI * idx) / den;
            return (
              <line
                key={idx}
                x1={cx}
                y1={cy}
                x2={cx + r * Math.cos(a)}
                y2={cy - r * Math.sin(a)}
                stroke="#475569"
                strokeWidth="0.8"
              />
            );
          })}
          <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="#0f172a" strokeWidth="1.6" />
          <line x1={cx} y1={cy} x2={endX} y2={endY} stroke="#4f46e5" strokeWidth="1.6" />
          <circle cx={cx} cy={cy} r="2.2" fill="#0f172a" />
        </svg>
        <div className="tabular-nums flex-1 space-y-1 text-[10px] font-bold text-slate-700">
          <div className="text-slate-900">Full circle = 360°</div>
          <div>
            Turn = {num}/{den} of 360°
          </div>
          <div>
            Angle = <span className="inline-block w-12 border-b border-slate-700" />°
          </div>
        </div>
      </div>
    );
  }

  if (visual.variant === 'protractor') {
    const deg = Math.max(0, Math.min(180, Math.round(visual.angleA)));
    const rad = (deg * Math.PI) / 180;
    const cx = 125;
    const cy = 102;
    const r = 80;
    const rayLen = r + 2;
    const tx = cx + rayLen * Math.cos(rad);
    const ty = cy - rayLen * Math.sin(rad);
    const arcR = 24;
    const ax = cx + arcR * Math.cos(rad);
    const ay = cy - arcR * Math.sin(rad);
    const scaleAngles = Array.from({ length: 19 }, (_, idx) => idx * 10);

    return (
      <div className="mt-1 space-y-1">
        <svg viewBox="0 0 250 116" className="h-28 w-full print-swatch" role="img" aria-label={`Protractor showing ${deg} degree angle`}>
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z`}
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth="1.2"
          />
          {Array.from({ length: 37 }, (_, idx) => {
            const tickDeg = idx * 5;
            const tRad = (tickDeg * Math.PI) / 180;
            const isMajor = tickDeg % 30 === 0;
            const isTen = tickDeg % 10 === 0;
            const inner = isMajor ? r - 9 : isTen ? r - 6 : r - 3.5;
            return (
              <line
                key={tickDeg}
                x1={cx + inner * Math.cos(tRad)}
                y1={cy - inner * Math.sin(tRad)}
                x2={cx + r * Math.cos(tRad)}
                y2={cy - r * Math.sin(tRad)}
                stroke={isMajor ? '#1e293b' : '#475569'}
                strokeWidth={isMajor ? '1.1' : isTen ? '0.75' : '0.45'}
              />
            );
          })}
          {scaleAngles.map((mDeg) => {
            const mRad = (mDeg * Math.PI) / 180;
            const lr = r + 10.5;
            const isThirty = mDeg % 30 === 0;
            return (
              <text
                key={mDeg}
                x={cx + lr * Math.cos(mRad)}
                y={cy - lr * Math.sin(mRad) + 2.2}
                textAnchor="middle"
                fontSize={isThirty ? '6.6' : '5.6'}
                fontWeight={isThirty ? '800' : '700'}
                fill={isThirty ? '#0f172a' : '#475569'}
              >
                {mDeg}
              </text>
            );
          })}
          {deg > 0 && deg < 180 && (
            <path
              d={`M ${cx} ${cy} L ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${ax} ${ay} Z`}
              fill="#e0e7ff"
              stroke="#4f46e5"
              strokeWidth="0.9"
            />
          )}
          {deg === 180 && (
            <path
              d={`M ${cx - arcR} ${cy} A ${arcR} ${arcR} 0 0 1 ${cx + arcR} ${cy} Z`}
              fill="#e0e7ff"
              stroke="#4f46e5"
              strokeWidth="0.9"
            />
          )}
          {deg === 90 && (
            <polyline
              points={`${cx},${cy - 10} ${cx + 10},${cy - 10} ${cx + 10},${cy}`}
              fill="none"
              stroke="#312e81"
              strokeWidth="1"
            />
          )}
          <line x1={cx} y1={cy} x2={cx + rayLen} y2={cy} stroke="#0f172a" strokeWidth="1.8" />
          <line x1={cx} y1={cy} x2={tx} y2={ty} stroke="#4f46e5" strokeWidth="1.8" />
          <circle cx={cx} cy={cy} r="2.4" fill="#0f172a" />
        </svg>
        <div className="text-right text-[10px] font-bold text-slate-700">
          Measure: _____° &nbsp; Type: _____________
        </div>
      </div>
    );
  }

  if (visual.variant === 'angle-sum') {
    const partA = Math.max(10, Math.min(165, Math.round(visual.angleA)));
    const fallbackB = visual.angleB ?? 45;
    const total = Math.max(partA + 10, Math.min(180, Math.round(visual.totalAngle ?? partA + fallbackB)));
    const cx = 105;
    const cy = 78;
    const r = 58;

    const radA = (partA * Math.PI) / 180;
    const radTot = (total * Math.PI) / 180;
    const midA = ((partA / 2) * Math.PI) / 180;
    const midB = (((partA + total) / 2) * Math.PI) / 180;

    const labelB = visual.angleB !== undefined ? `${visual.angleB}°` : '?°';
    const labelTotal = visual.totalAngle !== undefined ? `${visual.totalAngle}°` : '?°';

    return (
      <div className="mt-1 space-y-1">
        <svg viewBox="0 0 210 90" className="h-22 w-full print-swatch" role="img" aria-label="Adjacent angle sum diagram">
          <path
            d={`M ${cx} ${cy} L ${cx + 26} ${cy} A 26 26 0 0 0 ${cx + 26 * Math.cos(radA)} ${cy - 26 * Math.sin(radA)} Z`}
            fill="#fef3c7"
            stroke="#d97706"
            strokeWidth="0.9"
          />
          <path
            d={`M ${cx} ${cy} L ${cx + 30 * Math.cos(radA)} ${cy - 30 * Math.sin(radA)} A 30 30 0 0 0 ${cx + 30 * Math.cos(radTot)} ${cy - 30 * Math.sin(radTot)} Z`}
            fill="#e0e7ff"
            stroke="#4f46e5"
            strokeWidth="0.9"
          />
          {total === 90 && (
            <polyline
              points={`${cx},${cy - 9} ${cx + 9},${cy - 9} ${cx + 9},${cy}`}
              fill="none"
              stroke="#0f172a"
              strokeWidth="1"
            />
          )}
          <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="#0f172a" strokeWidth="1.6" />
          <line
            x1={cx}
            y1={cy}
            x2={cx + r * Math.cos(radA)}
            y2={cy - r * Math.sin(radA)}
            stroke="#334155"
            strokeWidth="1.4"
          />
          <line
            x1={cx}
            y1={cy}
            x2={cx + r * Math.cos(radTot)}
            y2={cy - r * Math.sin(radTot)}
            stroke="#0f172a"
            strokeWidth="1.6"
          />
          <circle cx={cx} cy={cy} r="2.2" fill="#0f172a" />
          <text
            x={cx + 40 * Math.cos(midA)}
            y={cy - 40 * Math.sin(midA) + 2}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            fill="#92400e"
          >
            {partA}°
          </text>
          <text
            x={cx + 42 * Math.cos(midB)}
            y={cy - 42 * Math.sin(midB) + 2}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            fill="#3730a3"
          >
            {labelB}
          </text>
          <text x="198" y="14" textAnchor="end" fontSize="8.5" fontWeight="800" fill="#065f46">
            Total: {labelTotal}
          </text>
        </svg>
        <div className="text-right text-[10px] font-bold text-slate-700">
          Missing angle = <span className="inline-block w-12 border-b border-slate-700" />°
        </div>
      </div>
    );
  }

  // variant === 'shape-symmetry'
  const shapeKey = visual.shapeId ?? 'trapezoid';
  const shape = G4_PRINT_SHAPE_POLYGONS[shapeKey] ?? G4_PRINT_SHAPE_POLYGONS['trapezoid'];
  const displayLabel = visual.shapeLabel ?? shape.label;

  return (
    <div className="mt-1.5 flex items-center gap-3">
      <svg viewBox="0 0 120 92" className="h-20 w-24 shrink-0 print-swatch" role="img" aria-label={displayLabel}>
        <polygon
          points={shape.points}
          fill="#eef2ff"
          stroke="#1e293b"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
        <div className="text-slate-900">{displayLabel}</div>
        <div>
          Lines of symmetry: <span className="inline-block w-10 border-b border-slate-700" />
        </div>
        <div>
          Draw any symmetry lines on the shape.
        </div>
      </div>
    </div>
  );
}

export function renderG4Visual(visual: G4WorksheetVisual): ReactElement {
  switch (visual.kind) {
    case 'g4-factors-multiples':
      return <PrintG4FactorsMultiples visual={visual} />;
    case 'g4-fraction-equivalence':
      return <PrintG4FractionEquivalence visual={visual} />;
    case 'g4-fraction-operations':
      return <PrintG4FractionOperations visual={visual} />;
    case 'g4-place-value-decimals':
      return <PrintG4PlaceValueDecimals visual={visual} />;
    case 'g4-comparison-measurement':
      return <PrintG4ComparisonMeasurement visual={visual} />;
    case 'g4-multi-digit-ops':
      return <PrintG4MultiDigitOps visual={visual} />;
    case 'g4-angles-shapes':
      return <PrintG4AnglesShapes visual={visual} />;
  }
}
