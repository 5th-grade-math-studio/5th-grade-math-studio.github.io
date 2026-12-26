import { useId, type ReactElement } from 'react';
import {
  getWorksheetUiStrings,
  type SupportedLanguage,
} from '../../math/spanishRemixLabels.ts';
import {
  PRINT_AREA_COLS,
  PRINT_BOX_COLS,
  getBoxDivPlaceLabels,
  getPowerCols,
  mapDecimalToPowerCols,
} from './sharedPrintHelpers.tsx';
import type { G5WorksheetVisual, UnitCubeCoord } from './types.ts';

function PrintBoxDivision({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'box-division' }>;
  language?: SupportedLanguage;
}) {
  const boxDivPlaceLabels = getBoxDivPlaceLabels(language);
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
          const label = boxDivPlaceLabels[boxDivPlaceLabels.length - 1 - fromRight] ?? '';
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

function PrintWholeMultiply({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'whole-multiply' }>;
  language?: SupportedLanguage;
}) {
  const tensCarryLabel = language === 'es' ? 'D+' : 'T+';
  const onesCarryLabel = language === 'es' ? 'U+' : 'O+';
  const aStr = String(visual.a);
  const bStr = String(visual.b);
  const totalCols = Math.max(aStr.length, bStr.length, String(visual.a * visual.b).length);
  const aStartCol = totalCols - aStr.length;
  const aChars = aStr.padStart(totalCols, ' ').split('');
  const bChars = bStr.padStart(totalCols, ' ').split('');
  const hasTens = visual.b >= 10;
  const cols = Array.from({ length: totalCols }, (_, i) => i);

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

      <div className="shrink-0 border-l border-dashed border-slate-300 pl-2.5">
        <table className="border-collapse text-center text-xs tabular-nums">
          <tbody>
            {hasTens && (
              <tr>
                <td className="h-4 w-4 whitespace-nowrap p-0 pr-1 text-right text-[9px] font-extrabold text-amber-800">
                  {tensCarryLabel}
                </td>
                {cols.map((col) => {
                  const isCarrySlot = col >= aStartCol && col <= totalCols - 2;
                  return (
                    <td
                      key={`tc-${col}`}
                      className={isCarrySlot ? 'h-4 w-5 border border-dashed border-slate-300 p-0' : 'h-4 w-5 p-0'}
                    />
                  );
                })}
              </tr>
            )}
            <tr>
              <td className="h-4 w-4 whitespace-nowrap p-0 pr-1 text-right text-[9px] font-extrabold text-emerald-800">
                {onesCarryLabel}
              </td>
              {cols.map((col) => {
                const isCarrySlot = col >= aStartCol && col <= totalCols - 2;
                return (
                  <td
                    key={`oc-${col}`}
                    className={isCarrySlot ? 'h-4 w-5 border border-dashed border-slate-300 p-0' : 'h-4 w-5 p-0'}
                  />
                );
              })}
            </tr>
            <tr>
              <td className="h-5 w-4 whitespace-nowrap p-0" />
              {aChars.map((ch, col) => (
                <td key={`a-${col}`} className="tabular-nums h-5 w-5 p-0 font-extrabold text-slate-900">
                  {ch === ' ' ? '' : ch}
                </td>
              ))}
            </tr>
            <tr className="border-b-2 border-slate-800">
              <td className="h-5 w-4 whitespace-nowrap p-0 pr-1 text-right font-black text-slate-900">×</td>
              {bChars.map((ch, col) => (
                <td key={`b-${col}`} className="tabular-nums h-5 w-5 p-0 font-extrabold text-slate-900">
                  {ch === ' ' ? '' : ch}
                </td>
              ))}
            </tr>
            <tr>
              <td className="h-6 w-4 whitespace-nowrap p-0" />
              {cols.map((col) => (
                <td
                  key={`r1-${col}`}
                  className={
                    hasTens
                      ? 'h-6 w-5 border border-slate-400 bg-white p-0'
                      : 'h-6 w-5 border border-slate-500 bg-slate-50 p-0 print-swatch'
                  }
                />
              ))}
            </tr>
            {hasTens && (
              <>
                <tr className="border-b-2 border-slate-800">
                  <td className="h-6 w-4 whitespace-nowrap p-0 pr-1 text-right font-black text-slate-900">+</td>
                  {cols.map((col) => {
                    const isOnesPlaceholder = col === totalCols - 1;
                    return (
                      <td
                        key={`r2-${col}`}
                        className={
                          isOnesPlaceholder
                            ? 'h-6 w-5 border border-dashed border-slate-400 bg-slate-50 p-0 print-swatch'
                            : 'h-6 w-5 border border-slate-400 bg-white p-0'
                        }
                      >
                        {isOnesPlaceholder ? (
                          <span
                            className="mx-auto block h-4 w-3.5 border border-dashed border-slate-400"
                            aria-hidden="true"
                          />
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="h-6 w-4 whitespace-nowrap p-0" />
                  {cols.map((col) => (
                    <td
                      key={`sum-${col}`}
                      className="h-6 w-5 border border-slate-500 bg-slate-50 p-0 print-swatch"
                    />
                  ))}
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PrintPowersOfTen({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'powers-of-ten' }>;
  language?: SupportedLanguage;
}) {
  const ui = getWorksheetUiStrings(language);
  const powerCols = getPowerCols(language);
  const placed = mapDecimalToPowerCols(visual.value, language);
  return (
    <div className="mt-1.5 space-y-1">
      <table className="w-full border-collapse text-center text-[10px]">
        <thead>
          <tr className="bg-slate-100 print-swatch">
            {powerCols.map((col) => (
              <th key={col} className="border border-slate-400 px-0.5 py-0.5 font-extrabold text-slate-700">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {powerCols.map((col) => (
              <td key={col} className="tabular-nums h-5 border border-slate-400 font-extrabold text-slate-900">
                {col === '.' ? '.' : (placed[col] ?? '')}
              </td>
            ))}
          </tr>
          <tr>
            {powerCols.map((col) => (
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
          {ui.answerLabel} <span className="inline-block w-20 border-b border-slate-700" />
        </span>
      </div>
    </div>
  );
}

function PrintDecimalsPlaceValue({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'decimals-place-value' }>;
  language?: SupportedLanguage;
}) {
  const roundedWord = language === 'es' ? 'Redondeado:' : 'Rounded:';
  const resultWord = language === 'es' ? 'Resultado:' : 'Result:';

  if (visual.variant === 'compare') {
    const cols =
      language === 'es'
        ? (['U', '.', 'd', 'c', 'm'] as const)
        : (['O', '.', 't', 'h', 'th'] as const);
    const mapA = mapDecimalToPowerCols(visual.a, language);
    const mapB = mapDecimalToPowerCols(visual.b ?? '', language);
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
        <svg viewBox="0 0 240 48" className="h-12 w-full" role="img" aria-label="Rounding number line">
          <line x1="16" y1="22" x2="224" y2="22" stroke="#334155" strokeWidth="1.5" />
          {Array.from({ length: 11 }, (_, i) => {
            const x = 20 + i * 20;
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
          <text x="20" y="42" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0f172a">
            {visual.lower ?? '___'}
          </text>
          <text x="120" y="42" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#3730a3">
            {visual.mid ?? '___'}
          </text>
          <text x="220" y="42" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0f172a">
            {visual.upper ?? '___'}
          </text>
        </svg>
        <div className="text-right text-[10px] font-bold text-slate-700">
          {roundedWord} <span className="inline-block w-16 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  // variant === 'shift'
  const cols =
    language === 'es'
      ? (['C', 'D', 'U', '.', 'd', 'c', 'm'] as const)
      : (['H', 'T', 'O', '.', 't', 'h', 'th'] as const);
  const mapA = mapDecimalToPowerCols(visual.a, language);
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
          {resultWord} <span className="inline-block w-16 border-b border-slate-700" />
        </span>
      </div>
    </div>
  );
}

function PrintDecimalsAddSub({ visual }: { visual: Extract<G5WorksheetVisual, { kind: 'decimals-add-sub' }> }) {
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

function PrintDecimalsMultiply({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'decimals-multiply' }>;
  language?: SupportedLanguage;
}) {
  const productWord = language === 'es' ? 'Producto:' : 'Product:';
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
          {productWord} <span className="inline-block w-16 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-1.5 flex items-center gap-3">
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
      <div className="space-y-1 text-[10px] font-semibold text-slate-700">
        <div>
          {language === 'es'
            ? `Sombrea ${visual.a} en horizontal y ${visual.b} en vertical para hallar el cruce.`
            : `Shade ${visual.a} across and ${visual.b} down to find the overlap.`}
        </div>
        <div className="pt-1 font-bold">
          {visual.a} × {visual.b} = <span className="inline-block w-14 border-b border-slate-700" />
        </div>
      </div>
    </div>
  );
}

function PrintDecimalsDivide({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'decimals-divide' }>;
  language?: SupportedLanguage;
}) {
  const ui = getWorksheetUiStrings(language);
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
        {ui.quotient}: <span className="inline-block w-16 border-b border-slate-700" />
      </div>
    </div>
  );
}

function PrintFractionsDivision({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'fractions-division' }>;
  language?: SupportedLanguage;
}) {
  const ui = getWorksheetUiStrings(language);
  const barCount = Math.max(1, Math.min(visual.a, 5));
  const parts = visual.variant === 'fair-share' ? Math.max(2, visual.b) : Math.max(2, visual.c ?? visual.b);
  const barW = 210;
  const barH = 14;
  const gap = 5;
  const totalH = barCount * (barH + gap) + 4;

  return (
    <div className="mt-1.5 space-y-1">
      <svg viewBox={`0 0 ${barW + 10} ${totalH}`} className="w-full max-w-[230px]" role="img" aria-label="Fraction division bars">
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
        {ui.answerLabel} <span className="inline-block w-16 border-b border-slate-700" />
      </div>
    </div>
  );
}

function PrintFractionsOps({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'fractions-ops' }>;
  language?: SupportedLanguage;
}) {
  const compareWord = language === 'es' ? 'Compara' : 'Compare';
  if (visual.variant === 'area') {
    const cols = Math.max(2, visual.denA);
    const rows = Math.max(2, visual.denB);
    const size = 90;
    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox="0 0 100 100" className="h-20 w-20 shrink-0" role="img" aria-label="Fraction area grid">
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
        <svg viewBox="0 0 230 38" className="h-9 w-full" role="img" aria-label="Fraction scaling comparison">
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
          {compareWord} (&lt;, =, &gt;):{' '}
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
        role="img"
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

function PrintFractionsUnlike({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'fractions-unlike' }>;
  language?: SupportedLanguage;
}) {
  const uid = useId().replace(/:/g, '');
  const barAId = `g5fu-a-${uid}`;
  const barBId = `g5fu-b-${uid}`;
  const ui = getWorksheetUiStrings(language);
  const lcdWord = language === 'es' ? 'MCM' : 'LCD';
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
            <rect x="46" y={y} width="20" height={barH} rx="2" fill={fill} stroke="#1e293b" strokeWidth="1" />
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
            stroke="#1e293b"
            strokeWidth="1"
          />
        ))}
      </g>
    );
  };

  const labelA = visual.w1 > 0 ? `${visual.w1} ${visual.n1}/${visual.d1}` : `${visual.n1}/${visual.d1}`;
  const labelB = visual.w2 > 0 ? `${visual.w2} ${visual.n2}/${visual.d2}` : `${visual.n2}/${visual.d2}`;
  const opSym = visual.op === 'add' ? '+' : '−';

  const hasWholes = visual.w1 > 0 || visual.w2 > 0;
  const fracBarX = hasWholes ? 70 : 46;

  return (
    <div className="mt-1.5 space-y-1.5">
      <svg viewBox="0 0 242 42" className="w-full print-swatch" role="img" aria-label="Unlike denominator fraction bars">
        <defs>
          <pattern id={barAId} width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#e2e8f0" />
            <circle cx="3" cy="3" r="0.9" fill="#334155" opacity="0.38" />
          </pattern>
          <pattern id={barBId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#fef3c7" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#b45309" strokeWidth="1.2" opacity="0.38" />
          </pattern>
        </defs>
        {renderBar(visual.w1, visual.d1, visual.n1, `url(#${barAId})`, labelA, 3)}
        {renderBar(visual.w2, visual.d2, visual.n2, `url(#${barBId})`, labelB, 23)}
      </svg>
      <div className="space-y-1 rounded border border-dashed border-slate-300 bg-slate-50/70 px-2 py-1 print-swatch">
        <div className="text-[9px] font-bold text-slate-600">
          {ui.commonDenominatorModel} ({lcdWord} = <span className="inline-block w-7 border-b border-slate-500" />):
        </div>
        <svg viewBox="0 0 242 18" className="h-4 w-full" role="img" aria-label="Blank common-denominator strip">
          {hasWholes ? (
            <rect
              x="46"
              y="2"
              width="20"
              height="14"
              rx="2"
              fill="#ffffff"
              stroke="#64748b"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
          ) : null}
          <rect
            x={fracBarX}
            y="2"
            width={barW}
            height="14"
            rx="1.5"
            fill="#ffffff"
            stroke="#64748b"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
        </svg>
      </div>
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

function PrintVolume({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'volume' }>;
  language?: SupportedLanguage;
}) {
  const uid = useId().replace(/:/g, '');
  const prismBTopId = `g5vol-bt-${uid}`;
  const prismBLeftId = `g5vol-bl-${uid}`;
  const prismBRightId = `g5vol-br-${uid}`;
  const ui = getWorksheetUiStrings(language);
  const volumeWord = language === 'es' ? 'Volumen' : 'Volume';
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
      <svg viewBox={vb} className="h-24 w-32 shrink-0 print-swatch" role="img" aria-label={`Isometric prism ${visual.dimLabel}`}>
        <defs>
          <pattern id={prismBTopId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#fef3c7" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#b45309" strokeWidth="1.2" opacity="0.45" />
          </pattern>
          <pattern id={prismBLeftId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#fde68a" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#92400e" strokeWidth="1.2" opacity="0.45" />
          </pattern>
          <pattern id={prismBRightId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#fcd34d" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#78350f" strokeWidth="1.2" opacity="0.45" />
          </pattern>
        </defs>
        {projected.map((c, idx) => {
          const isB = c.group === 'B';
          const topFill = isB ? `url(#${prismBTopId})` : '#ffffff';
          const leftFill = isB ? `url(#${prismBLeftId})` : '#e2e8f0';
          const rightFill = isB ? `url(#${prismBRightId})` : '#cbd5e1';
          const { px, py } = c;
          const topPts = `${px},${py - PRINT_TILE_H} ${px + PRINT_TILE_W},${py} ${px},${py + PRINT_TILE_H} ${px - PRINT_TILE_W},${py}`;
          const leftPts = `${px - PRINT_TILE_W},${py} ${px},${py + PRINT_TILE_H} ${px},${py + PRINT_TILE_H + PRINT_CUBE_H} ${px - PRINT_TILE_W},${py + PRINT_CUBE_H}`;
          const rightPts = `${px},${py + PRINT_TILE_H} ${px + PRINT_TILE_W},${py} ${px + PRINT_TILE_W},${py + PRINT_CUBE_H} ${px},${py + PRINT_TILE_H + PRINT_CUBE_H}`;
          return (
            <g key={`${c.x}-${c.y}-${c.z}-${idx}`}>
              <polygon points={topPts} fill={topFill} stroke="#1e293b" strokeWidth="0.95" strokeLinejoin="round" />
              <polygon points={leftPts} fill={leftFill} stroke="#1e293b" strokeWidth="0.95" strokeLinejoin="round" />
              <polygon points={rightPts} fill={rightFill} stroke="#1e293b" strokeWidth="0.95" strokeLinejoin="round" />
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
              {ui.base} = <span className="inline-block w-12 border-b border-slate-700" />
            </div>
            <div>
              {volumeWord} = <span className="inline-block w-12 border-b border-slate-700" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PrintCoordinatePlane({
  visual,
  language = 'en',
}: {
  visual: Extract<G5WorksheetVisual, { kind: 'coordinate-plane' }>;
  language?: SupportedLanguage;
}) {
  const ui = getWorksheetUiStrings(language);
  const plotInstruction =
    language === 'es' ? 'Ubica y rotula en la cuadrícula.' : 'Plot & label on the grid.';
  const padL = 24;
  const padB = 22;
  const padT = 20;
  const padR = 24;
  const size = 120;
  const step = size / 10;
  const vbW = padL + size + padR;
  const vbH = padT + size + padB;

  const toSvgX = (x: number) => padL + x * step;
  const toSvgY = (y: number) => padT + (10 - y) * step;

  const showPoints = visual.variant === 'read' || visual.variant === 'missing-vertex';

  type Box = { left: number; top: number; right: number; bottom: number };
  const makeBox = (x: number, y: number, txt: string, fs: number, anchor: 'start' | 'middle' | 'end'): Box => {
    const w = Math.max(1, txt.length) * fs * 0.62;
    const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    return { left, right: left + w, top: y - fs * 0.9, bottom: y + fs * 0.25 };
  };
  const overlaps = (a: Box, b: Box, pad = 2.5): boolean =>
    a.left < b.right + pad && a.right + pad > b.left && a.top < b.bottom + pad && a.bottom + pad > b.top;
  const inBounds = (b: Box): boolean =>
    b.left >= 2 && b.right <= vbW - 2 && b.top >= 2 && b.bottom <= vbH - 2;

  const occupied: Box[] = [
    makeBox(padL + size + 12, padT + size + 2.5, 'x', 8, 'start'),
    makeBox(padL - 7, padT - 7, 'y', 8, 'end'),
  ];
  for (let i = 0; i <= 10; i += 1) {
    occupied.push(makeBox(toSvgX(i), padT + size + 10.5, String(i), 6.5, 'middle'));
    if (i > 0) {
      occupied.push(makeBox(padL - 4.5, toSvgY(i) + 2.3, String(i), 6.5, 'end'));
    }
  }

  const polygonSegs: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  if (showPoints && visual.connectPolygon && visual.points.length >= 2) {
    for (let i = 0; i + 1 < visual.points.length; i += 1) {
      polygonSegs.push({
        x1: toSvgX(visual.points[i].x),
        y1: toSvgY(visual.points[i].y),
        x2: toSvgX(visual.points[i + 1].x),
        y2: toSvgY(visual.points[i + 1].y),
      });
    }
  }

  const hitsPolygonEdge = (b: Box): boolean => {
    for (const s of polygonSegs) {
      const dx = s.x2 - s.x1;
      const dy = s.y2 - s.y1;
      let t0 = 0;
      let t1 = 1;
      const p = [-dx, dx, -dy, dy];
      const q = [s.x1 - (b.left - 1), b.right + 1 - s.x1, s.y1 - (b.top - 1), b.bottom + 1 - s.y1];
      let hit = true;
      for (let i = 0; i < 4; i++) {
        if (Math.abs(p[i]) < 1e-9) {
          if (q[i] < 0) {
            hit = false;
            break;
          }
        } else {
          const r = q[i] / p[i];
          if (p[i] < 0) {
            if (r > t1) {
              hit = false;
              break;
            }
            if (r > t0) t0 = r;
          } else {
            if (r < t0) {
              hit = false;
              break;
            }
            if (r < t1) t1 = r;
          }
        }
      }
      if (hit && t0 <= t1) return true;
    }
    return false;
  };

  const placedLabels = showPoints
    ? visual.points.map((pt) => {
        if (!pt.label) return null;
        const cx = toSvgX(pt.x);
        const cy = toSvgY(pt.y);
        const candidates: Array<{ dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = [
          { dx: 4, dy: -4, anchor: 'start' },
          { dx: -4, dy: -4, anchor: 'end' },
          { dx: 4, dy: 10, anchor: 'start' },
          { dx: -4, dy: 10, anchor: 'end' },
          { dx: 0, dy: -7, anchor: 'middle' },
          { dx: 0, dy: 13, anchor: 'middle' },
          { dx: 4, dy: -14, anchor: 'start' },
          { dx: -4, dy: -14, anchor: 'end' },
          { dx: 4, dy: 19, anchor: 'start' },
          { dx: -4, dy: 19, anchor: 'end' },
          { dx: 0, dy: -17, anchor: 'middle' },
          { dx: 0, dy: 22, anchor: 'middle' },
          { dx: -4, dy: -24, anchor: 'end' },
          { dx: 4, dy: -24, anchor: 'start' },
          { dx: -4, dy: 29, anchor: 'end' },
          { dx: 4, dy: 29, anchor: 'start' },
        ];
        for (const c of candidates) {
          const lx = cx + c.dx;
          const ly = cy + c.dy;
          const box = makeBox(lx, ly, pt.label, 8, c.anchor);
          if (inBounds(box) && !occupied.some((o) => overlaps(box, o)) && !hitsPolygonEdge(box)) {
            occupied.push(box);
            return { x: lx, y: ly, anchor: c.anchor };
          }
        }
        for (const c of candidates) {
          const lx = cx + c.dx;
          const ly = cy + c.dy;
          const box = makeBox(lx, ly, pt.label, 8, c.anchor);
          if (inBounds(box) && !occupied.some((o) => overlaps(box, o))) {
            occupied.push(box);
            return { x: lx, y: ly, anchor: c.anchor };
          }
        }
        const fallbackX = pt.x >= 7 ? cx - 4 : cx + 4;
        const fallbackAnchor: 'start' | 'middle' | 'end' = pt.x >= 7 ? 'end' : 'start';
        const fallbackY = cy + (pt.y >= 8 ? 11 : -4);
        occupied.push(makeBox(fallbackX, fallbackY, pt.label, 8, fallbackAnchor));
        return { x: fallbackX, y: fallbackY, anchor: fallbackAnchor };
      })
    : [];

  return (
    <div className="mt-1 flex items-center gap-3">
      <svg viewBox={`0 0 ${vbW} ${vbH}`} className="h-36 w-36 shrink-0 print-swatch" role="img" aria-label="First quadrant coordinate grid">
        {Array.from({ length: 11 }, (_, i) => {
          const x = toSvgX(i);
          const y = toSvgY(i);
          return (
            <g key={i}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + size + (i > 0 ? 2.5 : 0)}
                stroke={i === 0 ? '#0f172a' : '#94a3b8'}
                strokeWidth={i === 0 ? '1.4' : '0.65'}
              />
              <line
                x1={padL - (i > 0 ? 2.5 : 0)}
                y1={y}
                x2={padL + size}
                y2={y}
                stroke={i === 0 ? '#0f172a' : '#94a3b8'}
                strokeWidth={i === 0 ? '1.4' : '0.65'}
              />
              <text x={x} y={padT + size + 10.5} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#334155">
                {i}
              </text>
              {i > 0 && (
                <text x={padL - 4.5} y={y + 2.5} textAnchor="end" fontSize="7.5" fontWeight="700" fill="#334155">
                  {i}
                </text>
              )}
            </g>
          );
        })}

        {/* Bold axes extensions with arrowheads & x/y labels */}
        <line x1={padL} y1={padT + size} x2={padL + size + 7} y2={padT + size} stroke="#0f172a" strokeWidth="1.4" />
        <polygon
          points={`${padL + size + 10},${padT + size} ${padL + size + 4.5},${padT + size - 2.5} ${padL + size + 4.5},${padT + size + 2.5}`}
          fill="#0f172a"
        />
        <text x={padL + size + 12} y={padT + size + 2.5} textAnchor="start" fontSize="8" fontWeight="900" fill="#0f172a">
          x
        </text>

        <line x1={padL} y1={padT + size} x2={padL} y2={padT - 7} stroke="#0f172a" strokeWidth="1.4" />
        <polygon
          points={`${padL},${padT - 10} ${padL - 2.5},${padT - 4.5} ${padL + 2.5},${padT - 4.5}`}
          fill="#0f172a"
        />
        <text x={padL - 7} y={padT - 7} textAnchor="end" fontSize="8" fontWeight="900" fill="#0f172a">
          y
        </text>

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
          visual.points.map((pt, idx) => {
            const labelPos = placedLabels[idx];
            return (
              <g key={idx}>
                <circle cx={toSvgX(pt.x)} cy={toSvgY(pt.y)} r="2.6" fill="#0f172a" />
                {pt.label && labelPos && (
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    textAnchor={labelPos.anchor}
                    fontSize="8"
                    fontWeight="800"
                    fill="#0f172a"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
      </svg>
      <div className="space-y-1.5 text-[10px] font-bold text-slate-700">
        {visual.variant === 'plot' ? (
          <div className="text-slate-600">{plotInstruction}</div>
        ) : (
          <div>
            {ui.answerLabel} <span className="inline-block w-20 border-b border-slate-700" />
          </div>
        )}
      </div>
    </div>
  );
}

export function renderG5Visual(
  visual: G5WorksheetVisual,
  language: SupportedLanguage = 'en'
): ReactElement | null {
  switch (visual.kind) {
    case 'box-division':
      return <PrintBoxDivision visual={visual} language={language} />;
    case 'whole-multiply':
      return <PrintWholeMultiply visual={visual} language={language} />;
    case 'powers-of-ten':
      return <PrintPowersOfTen visual={visual} language={language} />;
    case 'decimals-place-value':
      return <PrintDecimalsPlaceValue visual={visual} language={language} />;
    case 'decimals-add-sub':
      return <PrintDecimalsAddSub visual={visual} />;
    case 'decimals-multiply':
      return <PrintDecimalsMultiply visual={visual} language={language} />;
    case 'decimals-divide':
      return <PrintDecimalsDivide visual={visual} language={language} />;
    case 'fractions-division':
      return <PrintFractionsDivision visual={visual} language={language} />;
    case 'fractions-ops':
      return <PrintFractionsOps visual={visual} language={language} />;
    case 'fractions-unlike':
      return <PrintFractionsUnlike visual={visual} language={language} />;
    case 'volume':
      return <PrintVolume visual={visual} language={language} />;
    case 'coordinate-plane':
      return <PrintCoordinatePlane visual={visual} language={language} />;
  }
}
