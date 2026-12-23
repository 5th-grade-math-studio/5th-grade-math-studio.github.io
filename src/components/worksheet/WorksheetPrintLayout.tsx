import type { UnitCubeCoord, WorksheetSpec, WorksheetVisual } from './types.ts';

const POWER_COLS = ['TTh', 'Th', 'H', 'T', 'O', '.', 't', 'h', 'th'] as const;

const PRINT_BOX_COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  7: 'grid-cols-7',
  8: 'grid-cols-8',
};

const PRINT_AREA_COLS: Record<number, string> = {
  1: 'print-area-cols-1',
  2: 'print-area-cols-2',
  3: 'print-area-cols-3',
  4: 'print-area-cols-4',
  5: 'print-area-cols-5',
};

function mapDecimalToPowerCols(raw: string): Record<string, string> {
  const cleaned = raw.trim().replace(/,/g, '');
  const [intPartRaw, fracPart = ''] = cleaned.split('.');
  const intPart = intPartRaw || '0';
  const out: Record<string, string> = {};

  const wholeNames = ['O', 'T', 'H', 'Th', 'TTh'];
  for (let i = 0; i < intPart.length && i < wholeNames.length; i++) {
    out[wholeNames[i]] = intPart[intPart.length - 1 - i];
  }

  const fracNames = ['t', 'h', 'th'];
  for (let i = 0; i < fracPart.length && i < fracNames.length; i++) {
    out[fracNames[i]] = fracPart[i];
  }

  return out;
}

const BOX_DIV_PLACE_LABELS = ['TTh', 'Th', 'H', 'T', 'O'];

function PrintBoxDivision({ visual }: { visual: Extract<WorksheetVisual, { kind: 'box-division' }> }) {
  const len = visual.digitParts.length;
  return (
    <div className="mt-1.5 flex items-start gap-2">
      <div className="flex flex-col items-center pt-9">
        <span className="tabular-nums rounded border border-slate-400 bg-slate-100 px-1.5 py-0.5 text-xs font-extrabold text-slate-900 print-swatch">
          {visual.divisor}
        </span>
      </div>
      <div className={`grid flex-1 gap-1 ${PRINT_BOX_COLS[Math.max(1, Math.min(8, len))]}`}>
        {visual.digitParts.map((digit, idx) => {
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

function PrintWholeMultiply({ visual }: { visual: Extract<WorksheetVisual, { kind: 'whole-multiply' }> }) {
  return (
    <div className="mt-1.5 flex items-start gap-3">
      <div className="flex-1">
        <div
          className={`grid border-collapse text-center text-[10px] ${PRINT_AREA_COLS[Math.max(1, Math.min(5, visual.colLabels.length))]}`}
        >
          <div className="flex items-center justify-center font-bold text-slate-500">×</div>
          {visual.colLabels.map((c, idx) => (
            <div key={idx} className="tabular-nums border-b border-slate-500 pb-0.5 font-extrabold text-slate-800">
              {c}
            </div>
          ))}
          {visual.rowLabels.map((r, rIdx) => (
            <div key={rIdx} className="contents">
              <div className="tabular-nums flex items-center justify-end border-r border-slate-500 pr-1 font-extrabold text-slate-800">
                {r}
              </div>
              {visual.colLabels.map((_, cIdx) => (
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

function PrintPowersOfTen({ visual }: { visual: Extract<WorksheetVisual, { kind: 'powers-of-ten' }> }) {
  const placed = mapDecimalToPowerCols(visual.value);
  return (
    <div className="mt-1.5 space-y-1">
      <table className="w-full border-collapse text-center text-[10px]">
        <thead>
          <tr className="bg-slate-100 print-swatch">
            {POWER_COLS.map((col) => (
              <th key={col} className="border border-slate-400 px-0.5 py-0.5 font-extrabold text-slate-700">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {POWER_COLS.map((col) => (
              <td key={col} className="tabular-nums h-5 border border-slate-400 font-extrabold text-slate-900">
                {col === '.' ? '.' : (placed[col] ?? '')}
              </td>
            ))}
          </tr>
          <tr>
            {POWER_COLS.map((col) => (
              <td key={col} className="tabular-nums h-5 border border-slate-400 bg-white font-bold text-slate-700">
                {col === '.' ? '.' : ''}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
        <span>{visual.metricNote ?? ''}</span>
        <span>
          Answer: <span className="inline-block w-20 border-b border-slate-700" />
        </span>
      </div>
    </div>
  );
}

function PrintDecimalsPlaceValue({
  visual,
}: {
  visual: Extract<WorksheetVisual, { kind: 'decimals-place-value' }>;
}) {
  if (visual.variant === 'compare') {
    const cols = ['O', '.', 't', 'h', 'th'] as const;
    const mapA = mapDecimalToPowerCols(visual.a);
    const mapB = mapDecimalToPowerCols(visual.b ?? '');
    return (
      <div className="mt-1.5 flex items-center gap-3">
        <table className="flex-1 border-collapse text-center text-[10px]">
          <thead>
            <tr className="bg-slate-100 print-swatch">
              {cols.map((c) => (
                <th key={c} className="border border-slate-400 py-0.5 font-bold text-slate-700">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {cols.map((c) => (
                <td key={c} className="tabular-nums h-5 border border-slate-400 font-extrabold text-slate-900">
                  {c === '.' ? '.' : (mapA[c] ?? '')}
                </td>
              ))}
            </tr>
            <tr>
              {cols.map((c) => (
                <td key={c} className="tabular-nums h-5 border border-slate-400 font-extrabold text-slate-900">
                  {c === '.' ? '.' : (mapB[c] ?? '')}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <div className="tabular-nums flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
          <span>{visual.a}</span>
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-600" />
          <span>{visual.b}</span>
        </div>
      </div>
    );
  }

  if (visual.variant === 'round') {
    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 240 44" className="h-11 w-full" aria-label="Rounding number line">
          <line x1="16" y1="20" x2="224" y2="20" stroke="#334155" strokeWidth="1.5" />
          <line x1="20" y1="13" x2="20" y2="27" stroke="#334155" strokeWidth="1.5" />
          <line x1="120" y1="14" x2="120" y2="26" stroke="#64748b" strokeWidth="1.2" strokeDasharray="2 2" />
          <line x1="220" y1="13" x2="220" y2="27" stroke="#334155" strokeWidth="1.5" />
          <text x="20" y="38" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
            {visual.lower ?? '___'}
          </text>
          <text x="120" y="38" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#475569">
            {visual.mid ?? '___'}
          </text>
          <text x="220" y="38" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
            {visual.upper ?? '___'}
          </text>
        </svg>
        <div className="text-right text-[10px] font-bold text-slate-700">
          Rounded: <span className="inline-block w-16 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  // variant === 'shift'
  const cols = ['H', 'T', 'O', '.', 't', 'h', 'th'] as const;
  const mapA = mapDecimalToPowerCols(visual.a);
  return (
    <div className="mt-1.5 space-y-1">
      <table className="w-full border-collapse text-center text-[10px]">
        <thead>
          <tr className="bg-slate-100 print-swatch">
            {cols.map((c) => (
              <th key={c} className="border border-slate-400 py-0.5 font-bold text-slate-700">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {cols.map((c) => (
              <td key={c} className="tabular-nums h-5 border border-slate-400 font-extrabold text-slate-900">
                {c === '.' ? '.' : (mapA[c] ?? '')}
              </td>
            ))}
          </tr>
          <tr>
            {cols.map((c) => (
              <td key={c} className="tabular-nums h-5 border border-slate-400 font-bold text-slate-700">
                {c === '.' ? '.' : ''}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
        <span>{visual.shiftLabel ?? ''}</span>
        <span>
          Result: <span className="inline-block w-16 border-b border-slate-700" />
        </span>
      </div>
    </div>
  );
}

function PrintDecimalsAddSub({ visual }: { visual: Extract<WorksheetVisual, { kind: 'decimals-add-sub' }> }) {
  const aChars = visual.aAligned.padStart(visual.cols, ' ').split('');
  const bChars = visual.bAligned.padStart(visual.cols, ' ').split('');
  return (
    <div className="mt-1.5 flex justify-center">
      <table className="border-collapse text-center font-mono text-xs">
        <tbody>
          <tr>
            <td className="h-4 w-5" />
            {aChars.map((ch, idx) => (
              <td
                key={idx}
                className={
                  ch === '.' ? 'h-4 w-6' : 'h-4 w-6 border border-dashed border-slate-300 text-[9px] text-slate-400'
                }
              />
            ))}
          </tr>
          <tr>
            <td className="h-6 w-5" />
            {aChars.map((ch, idx) => (
              <td key={idx} className="tabular-nums h-6 w-6 border border-slate-400 font-extrabold text-slate-900">
                {ch === ' ' ? '' : ch}
              </td>
            ))}
          </tr>
          <tr className="border-b-2 border-slate-800">
            <td className="h-6 w-5 pr-1 text-right font-black text-slate-900">
              {visual.op === 'add' ? '+' : '−'}
            </td>
            {bChars.map((ch, idx) => (
              <td key={idx} className="tabular-nums h-6 w-6 border border-slate-400 font-extrabold text-slate-900">
                {ch === ' ' ? '' : ch}
              </td>
            ))}
          </tr>
          <tr>
            <td className="h-6 w-5" />
            {aChars.map((ch, idx) => (
              <td key={idx} className="tabular-nums h-6 w-6 border border-slate-500 bg-slate-50 font-bold print-swatch">
                {ch === '.' ? '.' : ''}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function PrintDecimalsMultiply({ visual }: { visual: Extract<WorksheetVisual, { kind: 'decimals-multiply' }> }) {
  if (visual.variant === 'area' && visual.colLabels && visual.rowLabels) {
    return (
      <div className="mt-1.5 space-y-1">
        <div
          className={`grid text-center text-[10px] ${PRINT_AREA_COLS[Math.max(1, Math.min(5, visual.colLabels.length))]}`}
        >
          <div className="font-bold text-slate-500">×</div>
          {visual.colLabels.map((c, idx) => (
            <div key={idx} className="tabular-nums border-b border-slate-500 pb-0.5 font-extrabold text-slate-800">
              {c}
            </div>
          ))}
          {visual.rowLabels.map((r, rIdx) => (
            <div key={rIdx} className="contents">
              <div className="tabular-nums flex items-center justify-end border-r border-slate-500 pr-1 font-extrabold text-slate-800">
                {r}
              </div>
              {visual.colLabels?.map((_, cIdx) => (
                <div key={cIdx} className="h-7 border border-slate-400 bg-white" />
              ))}
            </div>
          ))}
        </div>
        <div className="text-right text-[10px] font-bold text-slate-700">
          Product: <span className="inline-block w-16 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-1.5 flex items-center gap-3">
      <svg viewBox="0 0 104 104" className="h-20 w-20 shrink-0 print-swatch" aria-label="10 by 10 hundredths grid">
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
      <div className="space-y-1 text-[10px] font-semibold text-slate-700">
        <div>Shade {visual.a} across and {visual.b} down to find the overlap.</div>
        <div className="pt-1 font-bold">
          {visual.a} × {visual.b} = <span className="inline-block w-14 border-b border-slate-700" />
        </div>
      </div>
    </div>
  );
}

function PrintDecimalsDivide({ visual }: { visual: Extract<WorksheetVisual, { kind: 'decimals-divide' }> }) {
  return (
    <div className="mt-1.5 space-y-1">
      {visual.shiftHint && (
        <div className="text-[10px] font-semibold text-slate-600">{visual.shiftHint}</div>
      )}
      <div className="flex items-start gap-2">
        <div className="pt-6">
          <span className="tabular-nums rounded border border-slate-400 bg-slate-100 px-1.5 py-0.5 text-xs font-extrabold text-slate-900 print-swatch">
            {visual.divisor}
          </span>
        </div>
        <div
          className={`grid flex-1 gap-0.5 ${PRINT_BOX_COLS[Math.max(1, Math.min(8, visual.boxes.length))]}`}
        >
          {visual.boxes.map((box, idx) => (
            <div key={idx} className="relative flex flex-col">
              <div className="text-center text-[9px] font-bold text-slate-500">{box.label}</div>
              <div className="h-5 rounded-t border border-b-0 border-slate-400 bg-slate-50 print-swatch" />
              <div className="flex h-12 flex-col justify-between border border-slate-700 bg-white p-1">
                <span className="tabular-nums text-[11px] font-extrabold text-slate-900">{box.digit}</span>
                <div className="border-t border-dashed border-slate-300 text-[9px] text-slate-400">−</div>
              </div>
              {box.decimalAfter && (
                <span
                  className="absolute -right-1 top-6 z-10 h-2 w-2 rounded-full bg-slate-900 print-swatch"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="text-right text-[10px] font-bold text-slate-700">
        Quotient: <span className="inline-block w-16 border-b border-slate-700" />
      </div>
    </div>
  );
}

function PrintFractionsDivision({ visual }: { visual: Extract<WorksheetVisual, { kind: 'fractions-division' }> }) {
  const barCount = Math.max(1, Math.min(visual.a, 5));
  const parts = visual.variant === 'fair-share' ? Math.max(2, visual.b) : Math.max(2, visual.c ?? visual.b);
  const barW = 210;
  const barH = 14;
  const gap = 5;
  const totalH = barCount * (barH + gap) + 4;

  return (
    <div className="mt-1.5 space-y-1">
      <svg viewBox={`0 0 ${barW + 10} ${totalH}`} className="w-full max-w-[230px]" aria-label="Fraction division bars">
        {Array.from({ length: barCount }, (_, r) => {
          const y = 2 + r * (barH + gap);
          const partW = barW / parts;
          return (
            <g key={r}>
              <rect x="4" y={y} width={barW} height={barH} fill="#ffffff" stroke="#1e293b" strokeWidth="1.2" rx="2" />
              {Array.from({ length: parts - 1 }, (_, p) => (
                <line
                  key={p}
                  x1={4 + (p + 1) * partW}
                  y1={y}
                  x2={4 + (p + 1) * partW}
                  y2={y + barH}
                  stroke="#64748b"
                  strokeWidth="0.9"
                />
              ))}
            </g>
          );
        })}
      </svg>
      <div className="text-right text-[10px] font-bold text-slate-700">
        Answer: <span className="inline-block w-16 border-b border-slate-700" />
      </div>
    </div>
  );
}

function PrintFractionsOps({ visual }: { visual: Extract<WorksheetVisual, { kind: 'fractions-ops' }> }) {
  if (visual.variant === 'area') {
    const cols = Math.max(2, visual.denA);
    const rows = Math.max(2, visual.denB);
    const size = 90;
    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox="0 0 100 100" className="h-20 w-20 shrink-0" aria-label="Fraction area grid">
          <rect x="5" y="5" width={size} height={size} fill="#ffffff" stroke="#1e293b" strokeWidth="1.4" />
          {Array.from({ length: cols - 1 }, (_, c) => (
            <line
              key={`c-${c}`}
              x1={5 + ((c + 1) * size) / cols}
              y1="5"
              x2={5 + ((c + 1) * size) / cols}
              y2={5 + size}
              stroke="#64748b"
              strokeWidth="0.9"
            />
          ))}
          {Array.from({ length: rows - 1 }, (_, r) => (
            <line
              key={`r-${r}`}
              x1="5"
              y1={5 + ((r + 1) * size) / rows}
              x2={5 + size}
              y2={5 + ((r + 1) * size) / rows}
              stroke="#64748b"
              strokeWidth="0.9"
            />
          ))}
        </svg>
        <div className="space-y-1 text-[10px] font-semibold text-slate-700">
          <div>{visual.label}</div>
          <div className="pt-1 font-bold">
            = <span className="inline-block w-14 border-b border-slate-700" />
          </div>
        </div>
      </div>
    );
  }

  if (visual.variant === 'scaling') {
    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 230 38" className="h-9 w-full" aria-label="Fraction scaling comparison">
          <line x1="15" y1="16" x2="215" y2="16" stroke="#334155" strokeWidth="1.4" />
          <line x1="20" y1="10" x2="20" y2="22" stroke="#334155" strokeWidth="1.4" />
          <line x1="130" y1="10" x2="130" y2="22" stroke="#334155" strokeWidth="1.4" />
          <text x="20" y="33" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
            0
          </text>
          <text x="130" y="33" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
            {visual.label}
          </text>
        </svg>
        <div className="text-right text-[10px] font-bold text-slate-700">
          Compare (&lt;, =, &gt;):{' '}
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 align-middle" />
        </div>
      </div>
    );
  }

  // variant === 'unit-div'
  const wholeCount = visual.denA === 1 ? Math.max(1, Math.min(visual.numA, 5)) : 1;
  const partsPerBar = visual.denA === 1 ? Math.max(2, visual.denB) : Math.max(2, visual.denA);
  const barW = 210;
  const barH = 14;
  return (
    <div className="mt-1.5 space-y-1">
      <svg
        viewBox={`0 0 ${barW + 10} ${wholeCount * 19 + 4}`}
        className="w-full max-w-[230px]"
        aria-label="Unit fraction division bar"
      >
        {Array.from({ length: wholeCount }, (_, r) => {
          const y = 2 + r * 19;
          const partW = barW / partsPerBar;
          return (
            <g key={r}>
              <rect x="4" y={y} width={barW} height={barH} fill="#ffffff" stroke="#1e293b" strokeWidth="1.2" rx="2" />
              {Array.from({ length: partsPerBar - 1 }, (_, p) => (
                <line
                  key={p}
                  x1={4 + (p + 1) * partW}
                  y1={y}
                  x2={4 + (p + 1) * partW}
                  y2={y + barH}
                  stroke="#64748b"
                  strokeWidth="0.9"
                />
              ))}
            </g>
          );
        })}
      </svg>
      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
        <span>{visual.label}</span>
        <span className="font-bold text-slate-800">
          = <span className="inline-block w-14 border-b border-slate-700" />
        </span>
      </div>
    </div>
  );
}

function PrintFractionsUnlike({ visual }: { visual: Extract<WorksheetVisual, { kind: 'fractions-unlike' }> }) {
  const barW = 166;
  const barH = 15;
  const renderBar = (wholes: number, den: number, num: number, fill: string, label: string, y: number) => {
    const partW = barW / den;
    return (
      <g key={y}>
        <text x="42" y={y + 11} textAnchor="end" fontSize="9" fontWeight="700" fill="#1e293b">
          {label}
        </text>
        {wholes > 0 ? (
          <g>
            <rect x="46" y={y} width="20" height={barH} rx="2" fill={fill} stroke="#334155" strokeWidth="1" />
            <text x="56" y={y + 10.5} textAnchor="middle" fontSize="8" fontWeight="800" fill="#0f172a">
              {wholes}
            </text>
          </g>
        ) : null}
        {Array.from({ length: den }, (_, idx) => (
          <rect
            key={idx}
            x={(wholes > 0 ? 70 : 46) + idx * partW}
            y={y}
            width={partW}
            height={barH}
            fill={idx < num ? fill : '#ffffff'}
            stroke="#334155"
            strokeWidth="1"
          />
        ))}
      </g>
    );
  };

  const labelA = visual.w1 > 0 ? `${visual.w1} ${visual.n1}/${visual.d1}` : `${visual.n1}/${visual.d1}`;
  const labelB = visual.w2 > 0 ? `${visual.w2} ${visual.n2}/${visual.d2}` : `${visual.n2}/${visual.d2}`;
  const opSym = visual.op === 'add' ? '+' : '−';

  return (
    <div className="mt-1.5 space-y-1.5">
      <svg viewBox="0 0 242 42" className="w-full print-swatch" aria-label="Unlike denominator fraction bars">
        {renderBar(visual.w1, visual.d1, visual.n1, '#e2e8f0', labelA, 3)}
        {renderBar(visual.w2, visual.d2, visual.n2, '#fef3c7', labelB, 23)}
      </svg>
      <div className="tabular-nums flex items-center justify-between text-[11px] font-bold text-slate-800">
        <span>
          <span className="inline-block w-9 border-b border-slate-700" /> {opSym}{' '}
          <span className="inline-block w-9 border-b border-slate-700" /> ={' '}
          <span className="inline-block w-12 border-b border-slate-700" />
        </span>
      </div>
    </div>
  );
}

const PRINT_TILE_W = 16;
const PRINT_TILE_H = 8.5;
const PRINT_CUBE_H = 14;

function sortCubesPainter(cubes: UnitCubeCoord[]): UnitCubeCoord[] {
  return [...cubes].sort((a, b) => {
    const depthA = a.x + a.y;
    const depthB = b.x + b.y;
    if (depthA !== depthB) return depthA - depthB;
    if (a.z !== b.z) return a.z - b.z;
    return a.x - b.x;
  });
}

function PrintVolume({ visual }: { visual: Extract<WorksheetVisual, { kind: 'volume' }> }) {
  const sorted = sortCubesPainter(visual.cubes);
  if (sorted.length === 0) return null;

  const projected = sorted.map((c) => ({
    ...c,
    px: (c.x - c.y) * PRINT_TILE_W,
    py: (c.x + c.y) * PRINT_TILE_H - c.z * PRINT_CUBE_H,
  }));

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of projected) {
    minX = Math.min(minX, c.px - PRINT_TILE_W);
    maxX = Math.max(maxX, c.px + PRINT_TILE_W);
    minY = Math.min(minY, c.py - PRINT_TILE_H);
    maxY = Math.max(maxY, c.py + PRINT_TILE_H + PRINT_CUBE_H);
  }
  const pad = 10;
  const vb = `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`;

  return (
    <div className="mt-1 flex items-center gap-3">
      <svg viewBox={vb} className="h-24 w-32 shrink-0 print-swatch" aria-label={`Isometric prism ${visual.dimLabel}`}>
        {projected.map((c, idx) => {
          const isB = c.group === 'B';
          const topFill = isB ? '#fef3c7' : '#f8fafc';
          const leftFill = isB ? '#fde68a' : '#e2e8f0';
          const rightFill = isB ? '#fcd34d' : '#cbd5e1';
          const { px, py } = c;
          const topPts = `${px},${py - PRINT_TILE_H} ${px + PRINT_TILE_W},${py} ${px},${py + PRINT_TILE_H} ${px - PRINT_TILE_W},${py}`;
          const leftPts = `${px - PRINT_TILE_W},${py} ${px},${py + PRINT_TILE_H} ${px},${py + PRINT_TILE_H + PRINT_CUBE_H} ${px - PRINT_TILE_W},${py + PRINT_CUBE_H}`;
          const rightPts = `${px},${py + PRINT_TILE_H} ${px + PRINT_TILE_W},${py} ${px + PRINT_TILE_W},${py + PRINT_CUBE_H} ${px},${py + PRINT_TILE_H + PRINT_CUBE_H}`;
          return (
            <g key={`${c.x}-${c.y}-${c.z}-${idx}`}>
              <polygon points={topPts} fill={topFill} stroke="#334155" strokeWidth="0.9" strokeLinejoin="round" />
              <polygon points={leftPts} fill={leftFill} stroke="#334155" strokeWidth="0.9" strokeLinejoin="round" />
              <polygon points={rightPts} fill={rightFill} stroke="#334155" strokeWidth="0.9" strokeLinejoin="round" />
            </g>
          );
        })}
      </svg>
      <div className="space-y-1.5 text-[10px] font-bold text-slate-700">
        <div className="text-slate-900">{visual.dimLabel}</div>
        {visual.variant === 'composite' ? (
          <>
            <div>
              Prism A = <span className="inline-block w-10 border-b border-slate-700" />
            </div>
            <div>
              Prism B = <span className="inline-block w-10 border-b border-slate-700" />
            </div>
            <div>
              Total = <span className="inline-block w-12 border-b border-slate-700" />
            </div>
          </>
        ) : (
          <>
            <div>
              Base = <span className="inline-block w-12 border-b border-slate-700" />
            </div>
            <div>
              Volume = <span className="inline-block w-12 border-b border-slate-700" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PrintCoordinatePlane({ visual }: { visual: Extract<WorksheetVisual, { kind: 'coordinate-plane' }> }) {
  const padL = 20;
  const padB = 18;
  const padT = 8;
  const padR = 8;
  const size = 120;
  const step = size / 10;
  const vbW = padL + size + padR;
  const vbH = padT + size + padB;

  const toSvgX = (x: number) => padL + x * step;
  const toSvgY = (y: number) => padT + (10 - y) * step;

  const showPoints = visual.variant === 'read' || visual.variant === 'missing-vertex';

  return (
    <div className="mt-1 flex items-center gap-3">
      <svg viewBox={`0 0 ${vbW} ${vbH}`} className="h-28 w-28 shrink-0 print-swatch" aria-label="First quadrant coordinate grid">
        {Array.from({ length: 11 }, (_, i) => {
          const x = toSvgX(i);
          const y = toSvgY(i);
          return (
            <g key={i}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + size}
                stroke={i === 0 ? '#0f172a' : '#cbd5e1'}
                strokeWidth={i === 0 ? '1.3' : '0.6'}
              />
              <line
                x1={padL}
                y1={y}
                x2={padL + size}
                y2={y}
                stroke={i === 0 ? '#0f172a' : '#cbd5e1'}
                strokeWidth={i === 0 ? '1.3' : '0.6'}
              />
              {i % 2 === 0 && (
                <>
                  <text x={x} y={padT + size + 10} textAnchor="middle" fontSize="7" fontWeight="700" fill="#475569">
                    {i}
                  </text>
                  {i > 0 && (
                    <text x={padL - 4} y={y + 2.5} textAnchor="end" fontSize="7" fontWeight="700" fill="#475569">
                      {i}
                    </text>
                  )}
                </>
              )}
            </g>
          );
        })}

        {showPoints && visual.connectPolygon && visual.points.length >= 2 && (
          <polyline
            points={visual.points.map((pt) => `${toSvgX(pt.x)},${toSvgY(pt.y)}`).join(' ')}
            fill="none"
            stroke="#334155"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />
        )}

        {showPoints &&
          visual.points.map((pt, idx) => (
            <g key={idx}>
              <circle cx={toSvgX(pt.x)} cy={toSvgY(pt.y)} r="2.6" fill="#0f172a" />
              {pt.label && (
                <text
                  x={toSvgX(pt.x) + 4}
                  y={toSvgY(pt.y) - 3}
                  fontSize="8"
                  fontWeight="800"
                  fill="#0f172a"
                >
                  {pt.label}
                </text>
              )}
            </g>
          ))}
      </svg>
      <div className="space-y-1.5 text-[10px] font-bold text-slate-700">
        {visual.variant === 'plot' ? (
          <div className="text-slate-600">Plot &amp; label on the grid.</div>
        ) : (
          <div>
            Answer: <span className="inline-block w-20 border-b border-slate-700" />
          </div>
        )}
      </div>
    </div>
  );
}

function PrintG3EqualGroups({ visual }: { visual: Extract<WorksheetVisual, { kind: 'g3-equal-groups' }> }) {
  if (visual.variant === 'array') {
    const rows = Math.max(1, Math.min(10, visual.groups));
    const cols = Math.max(1, Math.min(10, visual.size));
    const cell = 11;
    const gap = 2;
    const padX = 24;
    const padY = 16;
    const w = padX + cols * (cell + gap) + 6;
    const h = padY + rows * (cell + gap) + 6;
    return (
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-24 w-auto max-w-[160px]" role="img" aria-label={`${rows} by ${cols} array`}>
          <text x={padX + (cols * (cell + gap)) / 2} y={11} textAnchor="middle" fontSize="9" fontWeight="700" fill="#334155">
            {cols}
          </text>
          <text x={10} y={padY + (rows * (cell + gap)) / 2 + 3} textAnchor="middle" fontSize="9" fontWeight="700" fill="#334155">
            {rows}
          </text>
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => (
              <rect
                key={`${r}-${c}`}
                x={padX + c * (cell + gap)}
                y={padY + r * (cell + gap)}
                width={cell}
                height={cell}
                rx={2}
                fill="#fef3c7"
                stroke="#d97706"
                strokeWidth={0.9}
              />
            ))
          )}
        </svg>
        <div className="flex flex-1 flex-col gap-1.5 text-[10px] font-bold text-slate-700">
          <div>Rows × Cols: ____ × ____</div>
          <div>Equation: ______________</div>
        </div>
      </div>
    );
  }

  const groupCount = Math.max(1, Math.min(10, visual.groups));
  const dotCount = Math.max(1, Math.min(10, visual.size));
  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: groupCount }, (_, gIdx) => (
          <div key={gIdx} className="flex min-w-[34px] flex-wrap items-center justify-center gap-0.5 rounded-lg border border-slate-500 bg-slate-50 p-1 print-swatch">
            {Array.from({ length: dotCount }, (_, dIdx) => (
              <span key={dIdx} className="h-2 w-2 rounded-full border border-amber-700 bg-amber-200 print-swatch" />
            ))}
          </div>
        ))}
      </div>
      <div className="text-[10px] font-bold text-slate-700">
        Skip-count: ___________________ &nbsp; Equation: ____________
      </div>
    </div>
  );
}

function PrintG3ScaledGraphs({ visual }: { visual: Extract<WorksheetVisual, { kind: 'g3-scaled-graphs' }> }) {
  const cats = visual.categories;
  const maxIcons = Math.max(4, ...cats.map((c) => c.iconCount));
  const rowH = 18;
  const labelW = 54;
  const chartW = 148;
  const svgW = labelW + chartW + 10;
  const svgH = cats.length * rowH + (visual.graphType === 'bar' ? 20 : 8);

  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex items-center justify-between gap-2 text-[9px] font-bold text-slate-700">
        <span className="truncate">{visual.title}</span>
        <span className="tabular-nums shrink-0 rounded border border-amber-500 bg-amber-50 px-1.5 py-0.5 font-extrabold text-amber-950 print-swatch">
          Key: 1 {visual.graphType === 'picture' ? '●' : 'step'} = {visual.scale}
        </span>
      </div>
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" role="img" aria-label={visual.title}>
        {cats.map((cat, idx) => {
          const y = idx * rowH + 3;
          const stepW = chartW / maxIcons;
          return (
            <g key={cat.label}>
              <text x={labelW - 4} y={y + 11} textAnchor="end" fontSize="8.5" fontWeight="700" fill="#1e293b">
                {cat.label}
              </text>
              {visual.graphType === 'picture' ? (
                Array.from({ length: cat.iconCount }, (_, i) => (
                  <circle
                    key={i}
                    cx={labelW + i * stepW + stepW / 2}
                    cy={y + 8}
                    r={4.5}
                    fill="#fef3c7"
                    stroke="#b45309"
                    strokeWidth={1}
                  />
                ))
              ) : (
                <>
                  {Array.from({ length: maxIcons + 1 }, (_, g) => (
                    <line
                      key={g}
                      x1={labelW + g * stepW}
                      y1={y}
                      x2={labelW + g * stepW}
                      y2={y + rowH - 2}
                      stroke="#cbd5e1"
                      strokeWidth={0.7}
                    />
                  ))}
                  <rect
                    x={labelW}
                    y={y + 2}
                    width={cat.iconCount * stepW}
                    height={rowH - 6}
                    rx={2}
                    fill="#cbd5e1"
                    stroke="#334155"
                    strokeWidth={0.9}
                  />
                </>
              )}
            </g>
          );
        })}
        {visual.graphType === 'bar' &&
          Array.from({ length: maxIcons + 1 }, (_, g) => {
            const x = labelW + g * (chartW / maxIcons);
            return (
              <text key={g} x={x} y={svgH - 4} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
                {g * visual.scale}
              </text>
            );
          })}
      </svg>
      <div className="text-[10px] font-bold text-slate-700">Answer: ___________________ {visual.symbolLabel}</div>
    </div>
  );
}

function PrintG4FactorsMultiples({ visual }: { visual: Extract<WorksheetVisual, { kind: 'g4-factors-multiples' }> }) {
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
          <div className="mt-2 h-5 border-b border-slate-400" />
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
  visual: Extract<WorksheetVisual, { kind: 'g4-fraction-equivalence' }>;
}) {
  const aDen = Math.max(1, visual.aDen);
  const aNum = Math.max(0, Math.min(aDen, visual.aNum));

  if (visual.variant === 'benchmark') {
    const hasSecond = visual.bNum !== undefined && visual.bDen !== undefined && visual.bDen > 0;
    return (
      <div className="mt-1.5 space-y-1.5">
        <svg viewBox="0 0 240 46" className="h-11 w-full print-swatch" aria-label="0 to 1 benchmark number line">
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
        <svg viewBox="0 0 220 38" className="w-full print-swatch" aria-label="Equivalent fraction strips">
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
      <svg viewBox="0 0 220 38" className="w-full print-swatch" aria-label="Fraction comparison strips">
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
  visual: Extract<WorksheetVisual, { kind: 'g4-fraction-operations' }>;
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
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full print-swatch" aria-label="Whole times fraction bars">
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
    const shownWholes = Math.max(0, Math.min(3, wholes));
    const startX = 48;
    const wholeW = 16;
    const wholeGap = 3;
    const fracX = startX + (shownWholes > 0 ? shownWholes * (wholeW + wholeGap) + 3 : 0);
    const fracW = Math.max(76, 224 - fracX);
    const partW = fracW / den;
    const shaded = Math.max(0, Math.min(den, num));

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
      <svg viewBox="0 0 230 38" className="w-full print-swatch" aria-label="Fraction operations bars">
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

function PrintG4PlaceValueDecimals({
  visual,
}: {
  visual: Extract<WorksheetVisual, { kind: 'g4-place-value-decimals' }>;
}) {
  if (visual.variant === 'round-whole') {
    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 240 44" className="h-11 w-full" aria-label="Whole number rounding benchmark line">
          <line x1="16" y1="20" x2="224" y2="20" stroke="#334155" strokeWidth="1.5" />
          <line x1="22" y1="13" x2="22" y2="27" stroke="#334155" strokeWidth="1.5" />
          <line x1="120" y1="14" x2="120" y2="26" stroke="#64748b" strokeWidth="1.2" strokeDasharray="2 2" />
          <line x1="218" y1="13" x2="218" y2="27" stroke="#334155" strokeWidth="1.5" />
          <text x="22" y="38" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0f172a">
            {visual.lower ?? '___'}
          </text>
          <text x="120" y="38" textAnchor="middle" fontSize="8" fontWeight="600" fill="#475569">
            {visual.mid ?? '___'}
          </text>
          <text x="218" y="38" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0f172a">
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
    const cleaned = visual.value.trim().replace(/,/g, '');
    const [intPartRaw = '0'] = cleaned.split('.');
    const wholeBlocks = /^\d+$/.test(intPartRaw) ? Math.min(4, Number(intPartRaw)) : 0;

    return (
      <div className="mt-1.5 flex items-center gap-2.5">
        {wholeBlocks >= 1 && (
          <div className="flex flex-col gap-1" aria-label={`${wholeBlocks} whole unit blocks`}>
            {Array.from({ length: wholeBlocks }, (_, i) => (
              <div
                key={i}
                className="flex h-6 w-6 items-center justify-center rounded border border-slate-700 bg-indigo-100 text-[9px] font-black text-indigo-950 print-swatch"
              >
                1
              </div>
            ))}
          </div>
        )}
        <svg viewBox="0 0 104 104" className="h-20 w-20 shrink-0 print-swatch" aria-label="10 by 10 hundredths grid">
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
          {visual.secondValue ? (
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
              <span>{visual.value}</span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-600" />
              <span>{visual.secondValue}</span>
            </div>
          ) : (
            <>
              <div>Show on grid and write:</div>
              <div>
                Answer: <span className="inline-block w-16 border-b border-slate-700" />
              </div>
            </>
          )}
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
  visual: Extract<WorksheetVisual, { kind: 'g4-comparison-measurement' }>;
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

  return (
    <div className="mt-1.5 space-y-1">
      <svg viewBox="0 0 236 46" className="w-full print-swatch" aria-label="Multiplicative comparison tape diagram">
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
  visual: Extract<WorksheetVisual, { kind: 'g4-multi-digit-ops' }>;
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
  visual: Extract<WorksheetVisual, { kind: 'g4-angles-shapes' }>;
}) {
  if (visual.variant === 'protractor') {
    const deg = Math.max(0, Math.min(180, Math.round(visual.angleA)));
    const rad = (deg * Math.PI) / 180;
    const cx = 110;
    const cy = 84;
    const r = 64;
    const rayLen = r + 5;
    const tx = cx + rayLen * Math.cos(rad);
    const ty = cy - rayLen * Math.sin(rad);
    const arcR = 20;
    const ax = cx + arcR * Math.cos(rad);
    const ay = cy - arcR * Math.sin(rad);
    const majorAngles = [0, 30, 60, 90, 120, 150, 180];

    return (
      <div className="mt-1 space-y-1">
        <svg viewBox="0 0 220 96" className="h-24 w-full print-swatch" aria-label={`Protractor showing ${deg} degree angle`}>
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z`}
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth="1.2"
          />
          {Array.from({ length: 19 }, (_, idx) => {
            const tickDeg = idx * 10;
            const tRad = (tickDeg * Math.PI) / 180;
            const inner = tickDeg % 30 === 0 ? r - 9 : r - 5;
            return (
              <line
                key={tickDeg}
                x1={cx + inner * Math.cos(tRad)}
                y1={cy - inner * Math.sin(tRad)}
                x2={cx + r * Math.cos(tRad)}
                y2={cy - r * Math.sin(tRad)}
                stroke="#475569"
                strokeWidth={tickDeg % 30 === 0 ? '1' : '0.6'}
              />
            );
          })}
          {majorAngles.map((mDeg) => {
            const mRad = (mDeg * Math.PI) / 180;
            const lr = r + 8;
            return (
              <text
                key={mDeg}
                x={cx + lr * Math.cos(mRad)}
                y={cy - lr * Math.sin(mRad) + 2.5}
                textAnchor="middle"
                fontSize="6.5"
                fontWeight="700"
                fill="#334155"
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
              points={`${cx},${cy - 9} ${cx + 9},${cy - 9} ${cx + 9},${cy}`}
              fill="none"
              stroke="#312e81"
              strokeWidth="1"
            />
          )}
          <line x1={cx} y1={cy} x2={cx + rayLen} y2={cy} stroke="#0f172a" strokeWidth="1.8" />
          <line x1={cx} y1={cy} x2={tx} y2={ty} stroke="#4f46e5" strokeWidth="1.8" />
          <circle cx={cx} cy={cy} r="2.3" fill="#0f172a" />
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
        <svg viewBox="0 0 210 90" className="h-22 w-full print-swatch" aria-label="Adjacent angle sum diagram">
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
      <svg viewBox="0 0 120 92" className="h-20 w-24 shrink-0 print-swatch" aria-label={displayLabel}>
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

function ProblemVisual({ visual }: { visual: WorksheetVisual }) {
  switch (visual.kind) {
    case 'box-division':
      return <PrintBoxDivision visual={visual} />;
    case 'whole-multiply':
      return <PrintWholeMultiply visual={visual} />;
    case 'powers-of-ten':
      return <PrintPowersOfTen visual={visual} />;
    case 'decimals-place-value':
      return <PrintDecimalsPlaceValue visual={visual} />;
    case 'decimals-add-sub':
      return <PrintDecimalsAddSub visual={visual} />;
    case 'decimals-multiply':
      return <PrintDecimalsMultiply visual={visual} />;
    case 'decimals-divide':
      return <PrintDecimalsDivide visual={visual} />;
    case 'fractions-division':
      return <PrintFractionsDivision visual={visual} />;
    case 'fractions-ops':
      return <PrintFractionsOps visual={visual} />;
    case 'fractions-unlike':
      return <PrintFractionsUnlike visual={visual} />;
    case 'volume':
      return <PrintVolume visual={visual} />;
    case 'coordinate-plane':
      return <PrintCoordinatePlane visual={visual} />;
    case 'g3-equal-groups':
      return <PrintG3EqualGroups visual={visual} />;
    case 'g3-scaled-graphs':
      return <PrintG3ScaledGraphs visual={visual} />;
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

export function WorksheetPrintLayout({ spec }: { spec: WorksheetSpec }) {
  return (
    <div id="print-worksheet-root" className="print-only bg-white text-slate-900">
      {/* PAGE 1: STUDENT PRACTICE SHEET */}
      <section aria-label="Student Practice Sheet">
        <header className="mb-3 border-b-2 border-slate-800 pb-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-lg font-black tracking-tight text-slate-950">{spec.title}</h1>
              <p className="text-xs font-semibold text-slate-600">{spec.subtitle}</p>
            </div>
            <div className="flex gap-4 text-xs font-bold text-slate-800">
              <span>
                Name: <span className="inline-block w-32 border-b border-slate-700" />
              </span>
              <span>
                Date: <span className="inline-block w-20 border-b border-slate-700" />
              </span>
            </div>
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-700">
            <strong>Directions:</strong> {spec.directions}
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3">
          {spec.problems.map((prob, index) => (
            <article
              key={prob.id}
              className="print-card rounded-xl border border-slate-400 bg-white p-2.5"
            >
              <div className="flex items-baseline gap-1.5 text-xs font-extrabold text-slate-900">
                <span className="tabular-nums inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-700 text-[11px]">
                  {index + 1}
                </span>
                <span className="tabular-nums leading-snug">{prob.prompt}</span>
              </div>
              <ProblemVisual visual={prob.visual} />
            </article>
          ))}
        </div>
      </section>

      {/* PAGE 2: TEACHER ANSWER KEY */}
      <section aria-label="Teacher Answer Key" className="print-page-break">
        <header className="mb-3 border-b-2 border-slate-800 pb-2">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-lg font-black tracking-tight text-slate-950">
                Teacher Answer Key — {spec.title}
              </h2>
              <p className="text-xs font-semibold text-slate-600">{spec.subtitle}</p>
            </div>
            <span className="rounded-md border border-slate-400 bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-800 print-swatch">
              Page 2 · Key
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-2.5">
          {spec.problems.map((prob, index) => (
            <article
              key={prob.id}
              className="print-card rounded-xl border border-slate-300 bg-white px-3 py-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-xs font-bold text-slate-800">
                  <span className="tabular-nums mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 text-[11px] font-extrabold">
                    {index + 1}
                  </span>
                  <span className="tabular-nums">{prob.prompt}</span>
                </div>
                <div className="tabular-nums rounded border border-slate-400 bg-slate-100 px-2 py-0.5 text-xs font-black text-slate-950 print-swatch">
                  Answer: {prob.answer}
                </div>
              </div>
              <p className="tabular-nums mt-1 pl-6 text-[11px] font-medium text-slate-700">
                <strong>Steps:</strong> {prob.stepsSummary}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
