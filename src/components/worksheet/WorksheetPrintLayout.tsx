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
