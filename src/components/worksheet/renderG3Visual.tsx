import { useId, type ReactElement } from 'react';
import {
  getWorksheetUiStrings,
  translateDiagramLabel,
  type SupportedLanguage,
} from '../../math/spanishRemixLabels.ts';
import { formatClockLabel } from './sharedPrintHelpers.tsx';
import type { G3WorksheetVisual } from './types.ts';

function PrintG3EqualGroups({
  visual,
  language = 'en',
}: {
  visual: Extract<G3WorksheetVisual, { kind: 'g3-equal-groups' }>;
  language?: SupportedLanguage;
}) {
  const ui = getWorksheetUiStrings(language);
  const itemText = visual.itemLabel ? translateDiagramLabel(visual.itemLabel, language) : '';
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
          <text x={padX + (cols * (cell + gap)) / 2} y={11} textAnchor="middle" fontSize="9" fontWeight="700" fill="#1e293b">
            {cols}
          </text>
          <text x={10} y={padY + (rows * (cell + gap)) / 2 + 3} textAnchor="middle" fontSize="9" fontWeight="700" fill="#1e293b">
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
                stroke="#92400e"
                strokeWidth={1}
              />
            ))
          )}
        </svg>
        <div className="flex flex-1 flex-col gap-1 text-[10px] font-bold text-slate-700">
          {itemText && <div className="font-extrabold text-slate-800">{itemText}</div>}
          <div>{ui.rowsCols} ____ × ____</div>
          <div>{ui.equation} ______________</div>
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
          <div key={gIdx} className="flex min-w-[34px] flex-wrap items-center justify-center gap-0.5 rounded-lg border border-slate-600 bg-white p-1 print-swatch">
            {Array.from({ length: dotCount }, (_, dIdx) => (
              <span key={dIdx} className="h-2 w-2 rounded-full border border-amber-800 bg-amber-300 print-swatch" />
            ))}
          </div>
        ))}
      </div>
      <div className="text-[10px] font-bold text-slate-700">
        {itemText && <span className="mr-1.5 font-extrabold text-slate-800">{itemText} ·</span>}
        {ui.skipCountLabel} ___________________ &nbsp; {ui.equation} ____________
      </div>
    </div>
  );
}

function PrintG3ScaledGraphs({
  visual,
  language = 'en',
}: {
  visual: Extract<G3WorksheetVisual, { kind: 'g3-scaled-graphs' }>;
  language?: SupportedLanguage;
}) {
  const uid = useId().replace(/:/g, '');
  const barHatchId = `g3sg-bar-${uid}`;
  const ui = getWorksheetUiStrings(language);
  const titleText = translateDiagramLabel(visual.title, language);
  const symbolText = translateDiagramLabel(visual.symbolLabel, language);
  const cats = visual.categories.map((c) => ({
    ...c,
    label: translateDiagramLabel(c.label, language),
  }));
  const maxIcons = Math.max(4, ...cats.map((c) => c.iconCount));
  const rowH = 18;
  const maxLabelLen = Math.max(4, ...cats.map((c) => c.label.length));
  const labelW = Math.max(54, Math.ceil(maxLabelLen * 9.5 * 0.6) + 10);
  const chartW = 148;
  const svgW = labelW + chartW + 12;
  const svgH = cats.length * rowH + (visual.graphType === 'bar' ? 20 : 8);

  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex items-center justify-between gap-2 text-[9px] font-bold text-slate-700">
        <span className="truncate">{titleText}</span>
        <span className="tabular-nums shrink-0 rounded border border-amber-600 bg-amber-50 px-1.5 py-0.5 font-extrabold text-amber-950 print-swatch">
          {ui.key} 1 {visual.graphType === 'picture' ? '●' : ui.stepWord} = {visual.scale}
        </span>
      </div>
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" role="img" aria-label={titleText}>
        <defs>
          <pattern id={barHatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#cbd5e1" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#334155" strokeWidth="1.2" opacity="0.35" />
          </pattern>
        </defs>
        {cats.map((cat, idx) => {
          const y = idx * rowH + 3;
          const stepW = chartW / maxIcons;
          return (
            <g key={`${cat.label}-${idx}`}>
              <text x={labelW - 4} y={y + 11.5} textAnchor="end" fontSize="9.5" fontWeight="700" fill="#1e293b">
                {cat.label}
              </text>
              {visual.graphType === 'picture' ? (
                Array.from({ length: cat.iconCount }, (_, i) => (
                  <g key={i}>
                    <circle
                      cx={labelW + i * stepW + stepW / 2}
                      cy={y + 8}
                      r={4.5}
                      fill="#f59e0b"
                      stroke="#78350f"
                      strokeWidth={1.1}
                    />
                    <circle cx={labelW + i * stepW + stepW / 2} cy={y + 8} r={1.4} fill="#fef3c7" />
                  </g>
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
                    fill={`url(#${barHatchId})`}
                    stroke="#1e293b"
                    strokeWidth={1}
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
              <text key={g} x={x} y={svgH - 4} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#334155">
                {g * visual.scale}
              </text>
            );
          })}
      </svg>
      <div className="text-[10px] font-bold text-slate-700">
        {ui.answerLabel} ___________________ {symbolText}
      </div>
    </div>
  );
}

function PrintG3AreaMultiplication({
  visual,
  language = 'en',
}: {
  visual: Extract<G3WorksheetVisual, { kind: 'g3-area-multiplication' }>;
  language?: SupportedLanguage;
}) {
  const uid = useId().replace(/:/g, '');
  const leftDotId = `g3area-dot-${uid}`;
  const rightHatchId = `g3area-hatch-${uid}`;
  const ui = getWorksheetUiStrings(language);
  const rows = Math.max(2, Math.min(10, visual.rows));
  const cols = Math.max(2, Math.min(10, visual.cols));
  const cell = 11;
  const ox = 22;
  const oy = 16;

  if (visual.variant === 'distributive-split') {
    const leftCols = Math.max(1, Math.min(cols - 1, visual.splitLeftCols ?? Math.floor(cols / 2)));
    const rightCols = cols - leftCols;
    const w = ox + cols * cell + 8;
    const h = oy + rows * cell + 8;
    const cutX = ox + leftCols * cell;

    return (
      <div className="mt-1.5 flex items-center gap-2.5">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-24 w-auto max-w-[148px] shrink-0 print-swatch"
          role="img"
          aria-label={`${rows} by ${cols} rectangle split into ${leftCols} and ${rightCols}`}
        >
          <defs>
            <pattern id={leftDotId} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill="#fef3c7" />
              <circle cx="3" cy="3" r="0.9" fill="#b45309" opacity="0.4" />
            </pattern>
            <pattern id={rightHatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#e0e7ff" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#4338ca" strokeWidth="1.2" opacity="0.35" />
            </pattern>
          </defs>
          <text
            x={ox + (leftCols * cell) / 2}
            y={11}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            fill="#92400e"
          >
            {leftCols}
          </text>
          <text
            x={cutX + (rightCols * cell) / 2}
            y={11}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            fill="#3730a3"
          >
            {rightCols}
          </text>
          <text
            x={ox - 6}
            y={oy + (rows * cell) / 2 + 3}
            textAnchor="end"
            fontSize="8.5"
            fontWeight="800"
            fill="#1e293b"
          >
            {rows}
          </text>
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => {
              const isLeft = c < leftCols;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={ox + c * cell}
                  y={oy + r * cell}
                  width={cell}
                  height={cell}
                  fill={isLeft ? `url(#${leftDotId})` : `url(#${rightHatchId})`}
                  stroke={isLeft ? '#b45309' : '#3730a3'}
                  strokeWidth="0.75"
                />
              );
            })
          )}
          <line
            x1={cutX}
            y1={oy - 2}
            x2={cutX}
            y2={oy + rows * cell + 2}
            stroke="#0f172a"
            strokeWidth="1.6"
            strokeDasharray="3 2"
          />
        </svg>
        <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
          <div>(__ × __) + (__ × __)</div>
          <div>= ____ + ____</div>
          <div>Total = ____ {ui.sqUnits}</div>
        </div>
      </div>
    );
  }

  if (visual.variant === 'l-shape') {
    const cutRows = Math.max(1, Math.min(rows - 1, visual.cutRows ?? Math.floor(rows / 2)));
    const cutCols = Math.max(1, Math.min(cols - 1, visual.cutCols ?? Math.floor(cols / 2)));
    const topCols = cols - cutCols;
    const bottomRows = rows - cutRows;
    const padR = 20;
    const padB = 18;
    const w = ox + cols * cell + padR;
    const h = oy + rows * cell + padB;
    const cutX = ox + topCols * cell;
    const cutY = oy + cutRows * cell;
    const rightX = ox + cols * cell;
    const botY = oy + rows * cell;
    const polyPts = `${ox},${oy} ${cutX},${oy} ${cutX},${cutY} ${rightX},${cutY} ${rightX},${botY} ${ox},${botY}`;

    return (
      <div className="mt-1.5 flex items-center gap-2.5">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-24 w-auto max-w-[152px] shrink-0 print-swatch"
          role="img"
          aria-label={`L-shape inside ${rows} by ${cols} grid`}
        >
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => {
              if (r < cutRows && c >= topCols) return null;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={ox + c * cell}
                  y={oy + r * cell}
                  width={cell}
                  height={cell}
                  fill="#ffffff"
                  stroke="#64748b"
                  strokeWidth="0.7"
                />
              );
            })
          )}
          <polygon points={polyPts} fill="none" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round" />
          <text x={ox + (topCols * cell) / 2} y={oy - 4} textAnchor="middle" fontSize="8" fontWeight="800" fill="#1e293b">
            {topCols}
          </text>
          <text x={ox - 5} y={oy + (rows * cell) / 2 + 3} textAnchor="end" fontSize="8" fontWeight="800" fill="#1e293b">
            {rows}
          </text>
          <text x={ox + (cols * cell) / 2} y={botY + 11} textAnchor="middle" fontSize="8" fontWeight="800" fill="#1e293b">
            {cols}
          </text>
          <text
            x={rightX + 5}
            y={cutY + (bottomRows * cell) / 2 + 3}
            textAnchor="start"
            fontSize="8"
            fontWeight="800"
            fill="#1e293b"
          >
            {bottomRows}
          </text>
        </svg>
        <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
          <div>{ui.rectA}: _____</div>
          <div>{ui.rectB}: _____</div>
          <div>Total: _____ {ui.sqUnits}</div>
        </div>
      </div>
    );
  }

  // variant === 'tile-count'
  const w = ox + cols * cell + 8;
  const h = oy + rows * cell + 8;
  return (
    <div className="mt-1.5 flex items-center gap-2.5">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-24 w-auto max-w-[148px] shrink-0 print-swatch"
        role="img"
        aria-label={`${rows} by ${cols} unit square rectangle`}
      >
        <text x={ox + (cols * cell) / 2} y={11} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#1e293b">
          {cols}
        </text>
        <text x={ox - 6} y={oy + (rows * cell) / 2 + 3} textAnchor="end" fontSize="8.5" fontWeight="800" fill="#1e293b">
          {rows}
        </text>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => (
            <rect
              key={`${r}-${c}`}
              x={ox + c * cell}
              y={oy + r * cell}
              width={cell}
              height={cell}
              fill="#fef3c7"
              stroke="#92400e"
              strokeWidth="0.8"
            />
          ))
        )}
        <rect
          x={ox}
          y={oy}
          width={cols * cell}
          height={rows * cell}
          fill="none"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
      </svg>
      <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
        <div>{ui.equation} ____ × ____</div>
        <div>{ui.areaLabel}: ______ {ui.sqUnits}</div>
      </div>
    </div>
  );
}

function PrintG3AddSub1000({
  visual,
  language = 'en',
}: {
  visual: Extract<G3WorksheetVisual, { kind: 'g3-add-sub-1000' }>;
  language?: SupportedLanguage;
}) {
  const ui = getWorksheetUiStrings(language);
  const plotLineText =
    language === 'es' ? `Ubica ${visual.a} en la recta.` : `Plot ${visual.a} on the line.`;
  const roundedWord = language === 'es' ? 'Redondeado:' : 'Rounded:';

  if (visual.variant === 'round-10' || visual.variant === 'round-100') {
    const placeLabel = visual.variant === 'round-10' ? '10' : '100';
    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 240 48" className="h-12 w-full" role="img" aria-label={`Rounding number line to nearest ${placeLabel}`}>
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
        <div className="tabular-nums flex items-center justify-between text-[10px] font-bold text-slate-700">
          <span>{plotLineText}</span>
          <span>
            {roundedWord} <span className="inline-block w-14 border-b border-slate-700" />
          </span>
        </div>
      </div>
    );
  }

  const bVal = visual.b ?? 0;
  const useThousands =
    visual.a >= 1000 || bVal >= 1000 || (visual.variant === 'add' && visual.a + bVal >= 1000);
  const cols = useThousands
    ? language === 'es'
      ? (['UM', 'C', 'D', 'U'] as const)
      : (['Th', 'H', 'T', 'O'] as const)
    : language === 'es'
      ? (['C', 'D', 'U'] as const)
      : (['H', 'T', 'O'] as const);
  const len = cols.length;
  const aDigits = String(Math.max(0, Math.round(visual.a))).padStart(len, ' ').split('');
  const bDigits = String(Math.max(0, Math.round(bVal))).padStart(len, ' ').split('');
  const opSym = visual.variant === 'add' ? '+' : '−';

  return (
    <div className="mt-1.5 flex items-center justify-center gap-4">
      <table className="border-collapse text-center text-xs">
        <thead>
          <tr className="bg-slate-100 print-swatch">
            <th className="w-5 border border-transparent" />
            {cols.map((col) => (
              <th key={col} className="w-7 border border-slate-400 py-0.5 text-[9px] font-extrabold text-slate-700">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="h-4 w-5" />
            {cols.map((col) => (
              <td key={col} className="h-4 w-7 border border-dashed border-slate-300" />
            ))}
          </tr>
          <tr>
            <td className="h-6 w-5" />
            {aDigits.map((ch, idx) => (
              <td key={idx} className="tabular-nums h-6 w-7 border border-slate-400 font-extrabold text-slate-900">
                {ch === ' ' ? '' : ch}
              </td>
            ))}
          </tr>
          <tr className="border-b-2 border-slate-800">
            <td className="h-6 w-5 pr-1 text-right font-black text-slate-900">{opSym}</td>
            {bDigits.map((ch, idx) => (
              <td key={idx} className="tabular-nums h-6 w-7 border border-slate-400 font-extrabold text-slate-900">
                {ch === ' ' ? '' : ch}
              </td>
            ))}
          </tr>
          <tr>
            <td className="h-6 w-5" />
            {cols.map((col) => (
              <td key={col} className="tabular-nums h-6 w-7 border border-slate-500 bg-slate-50 print-swatch" />
            ))}
          </tr>
        </tbody>
      </table>
      <div className="tabular-nums text-[10px] font-bold text-slate-700">
        {ui.answerLabel} <span className="inline-block w-14 border-b border-slate-700" />
      </div>
    </div>
  );
}

function PrintG3MultiplicationDivision({
  visual,
  language = 'en',
}: {
  visual: Extract<G3WorksheetVisual, { kind: 'g3-multiplication-division' }>;
  language?: SupportedLanguage;
}) {
  const uid = useId().replace(/:/g, '');
  const dotId = `g3md-dot-${uid}`;
  const hatchId = `g3md-hatch-${uid}`;
  const ui = getWorksheetUiStrings(language);
  const itemFallback = language === 'es' ? 'elementos' : 'items';
  const itemLabel = translateDiagramLabel(visual.itemLabel ?? itemFallback, language);

  if (visual.variant === 'equal-share') {
    const groups = Math.max(1, Math.min(10, visual.factorA));
    return (
      <div className="mt-1.5 space-y-1.5">
        <div className="text-[10px] font-bold text-slate-600">
          {language === 'es'
            ? `${visual.product} ${itemLabel} repartidos en ${groups} grupos iguales:`
            : `${visual.product} ${itemLabel} shared equally into ${groups} groups:`}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: groups }, (_, i) => (
            <div
              key={i}
              className="flex h-7 min-w-[28px] items-center justify-center rounded-lg border border-dashed border-slate-600 bg-white px-1.5 text-[10px] font-extrabold text-slate-600 print-swatch"
            >
              ?
            </div>
          ))}
        </div>
        <div className="tabular-nums text-[10px] font-bold text-slate-700">
          {ui.equation} ____ ÷ ____ = ____ &nbsp; {language === 'es' ? 'Cada grupo:' : 'Each group:'} ____
        </div>
      </div>
    );
  }

  if (visual.variant === 'equal-group') {
    const groupSize = Math.max(1, Math.min(10, visual.factorB));
    return (
      <div className="mt-1.5 space-y-1.5">
        <div className="text-[10px] font-bold text-slate-600">
          {language === 'es'
            ? `${visual.product} ${itemLabel} en total, ${groupSize} en cada grupo:`
            : `${visual.product} ${itemLabel} total, ${groupSize} in each group:`}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex max-w-[90px] flex-wrap items-center justify-center gap-0.5 rounded-lg border border-slate-600 bg-white p-1.5 print-swatch">
            {Array.from({ length: groupSize }, (_, i) => (
              <span key={i} className="h-2 w-2 rounded-full border border-amber-800 bg-amber-300 print-swatch" />
            ))}
          </div>
          <span className="text-xs font-black text-slate-500">+</span>
          <div className="flex h-8 items-center justify-center rounded-lg border border-dashed border-indigo-600 bg-indigo-50 px-2.5 text-[10px] font-extrabold text-indigo-900 print-swatch">
            {language === 'es' ? '? grupos' : '? groups'}
          </div>
        </div>
        <div className="tabular-nums text-[10px] font-bold text-slate-700">
          {ui.equation} ____ ÷ ____ = ____ &nbsp; {language === 'es' ? 'Grupos:' : 'Groups:'} ____
        </div>
      </div>
    );
  }

  const topLabel = visual.unknown === 'product' ? '?' : String(visual.product);
  const leftLabel = visual.unknown === 'factorA' ? '?' : String(visual.factorA);
  const rightLabel = visual.unknown === 'factorB' ? '?' : String(visual.factorB);
  const thinkWord = language === 'es' ? 'Piensa:' : 'Think:';
  const divWord = language === 'es' ? 'División:' : 'Division:';
  const missingWord = language === 'es' ? 'Faltante' : 'Missing';

  return (
    <div className="mt-1.5 flex items-center gap-3">
      <svg viewBox="0 0 116 92" className="h-22 w-26 shrink-0 print-swatch" role="img" aria-label="Multiplication and division fact triangle">
        <defs>
          <pattern id={dotId} width="5" height="5" patternUnits="userSpaceOnUse">
            <rect width="5" height="5" fill="#fef3c7" />
            <circle cx="2.5" cy="2.5" r="0.8" fill="#b45309" opacity="0.4" />
          </pattern>
          <pattern id={hatchId} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill="#e0e7ff" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#4338ca" strokeWidth="1" opacity="0.35" />
          </pattern>
        </defs>
        <polygon points="58,14 14,80 102,80" fill="#ffffff" stroke="#334155" strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="44" y="42" width="28" height="16" rx="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.8" />
        <text x="58" y="53" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#334155">
          × / ÷
        </text>
        <circle cx="58" cy="14" r="11" fill="#d1fae5" stroke="#047857" strokeWidth="1.4" />
        <text x="58" y="17.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#065f46">
          {topLabel}
        </text>
        <circle cx="14" cy="78" r="11" fill={`url(#${dotId})`} stroke="#92400e" strokeWidth="1.3" />
        <text x="14" y="81.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#78350f">
          {leftLabel}
        </text>
        <circle cx="102" cy="78" r="11" fill={`url(#${hatchId})`} stroke="#3730a3" strokeWidth="1.3" strokeDasharray="3 1.5" />
        <text x="102" y="81.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#312e81">
          {rightLabel}
        </text>
      </svg>
      <div className="tabular-nums flex-1 space-y-1 text-[10px] font-bold text-slate-700">
        {visual.variant === 'fact-triangle' ? (
          <>
            <div>___ × ___ = ___</div>
            <div>___ × ___ = ___</div>
            <div>___ ÷ ___ = ___</div>
            <div>___ ÷ ___ = ___</div>
          </>
        ) : (
          <>
            <div>{thinkWord} ___ × ___ = ___</div>
            <div>{divWord} ___ ÷ ___ = ___</div>
            <div>{missingWord} = _____</div>
          </>
        )}
      </div>
    </div>
  );
}

function PrintG3FractionsNumberLine({
  visual,
  language = 'en',
}: {
  visual: Extract<G3WorksheetVisual, { kind: 'g3-fractions-number-line' }>;
  language?: SupportedLanguage;
}) {
  const uid = useId().replace(/:/g, '');
  const stripAId = `g3fn-a-${uid}`;
  const stripBId = `g3fn-b-${uid}`;
  const ui = getWorksheetUiStrings(language);
  const pointWord = language === 'es' ? 'Punto' : 'Point';
  const denA = Math.max(1, visual.denA);
  const maxWhole = visual.maxWhole ?? (visual.numA > denA ? (Math.min(3, Math.ceil(visual.numA / denA)) as 1 | 2 | 3) : 1);

  if (visual.variant === 'number-line') {
    const totalTicks = maxWhole * denA;
    const clampedNum = Math.max(0, Math.min(totalTicks, visual.numA));
    const startX = 18;
    const endX = 222;
    const step = (endX - startX) / totalTicks;
    const px = startX + clampedNum * step;
    const badgeLabel = visual.hidePointLabel ? '?' : `${visual.numA}/${denA}`;

    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 240 52" className="h-13 w-full print-swatch" role="img" aria-label={`Fraction number line 0 to ${maxWhole}`}>
          <line x1={startX - 4} y1="28" x2={endX + 4} y2="28" stroke="#334155" strokeWidth="1.5" />
          {Array.from({ length: totalTicks + 1 }, (_, i) => {
            const x = startX + i * step;
            const isWhole = i % denA === 0;
            return (
              <g key={i}>
                <line
                  x1={x}
                  y1={isWhole ? 19 : 23}
                  x2={x}
                  y2={isWhole ? 37 : 33}
                  stroke={isWhole ? '#0f172a' : '#475569'}
                  strokeWidth={isWhole ? '1.6' : '1'}
                />
                {isWhole && (
                  <text x={x} y="48" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0f172a">
                    {i / denA}
                  </text>
                )}
              </g>
            );
          })}
          <rect x={px - 13} y="3" width="26" height="13" rx="3" fill="#fef3c7" stroke="#b45309" strokeWidth="1" />
          <text x={px} y="12.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#78350f">
            {badgeLabel}
          </text>
          <circle cx={px} cy="28" r="3.6" fill="#d97706" stroke="#0f172a" strokeWidth="1" />
        </svg>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
          {visual.hidePointLabel ? (
            <>
              {pointWord} = <span className="inline-block w-12 border-b border-slate-700" />
            </>
          ) : (
            <>
              {ui.answerLabel} <span className="inline-block w-14 border-b border-slate-700" />
            </>
          )}
        </div>
      </div>
    );
  }

  const denB = Math.max(1, visual.denB ?? denA * 2);
  const wholes = Math.max(
    1,
    visual.maxWhole ??
      (visual.numA > denA || (visual.numB ?? 0) > denB
        ? (Math.min(3, Math.max(Math.ceil(visual.numA / denA), Math.ceil((visual.numB ?? 0) / denB))) as 1 | 2 | 3)
        : 1)
  );
  const barW = 166;
  const barH = 14;

  const renderStrip = (den: number, shaded: number, fill: string, label: string, y: number) => {
    const totalParts = wholes * den;
    const partW = barW / totalParts;
    return (
      <g>
        <text x="40" y={y + 10.5} textAnchor="end" fontSize="8.5" fontWeight="800" fill="#1e293b">
          {label}
        </text>
        {Array.from({ length: totalParts }, (_, idx) => (
          <rect
            key={idx}
            x={46 + idx * partW}
            y={y}
            width={partW}
            height={barH}
            fill={idx < shaded ? fill : '#ffffff'}
            stroke="#334155"
            strokeWidth="0.85"
          />
        ))}
        {Array.from({ length: wholes }, (_, wIdx) => (
          <rect
            key={`w-${wIdx}`}
            x={46 + wIdx * (barW / wholes)}
            y={y}
            width={barW / wholes}
            height={barH}
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.3"
          />
        ))}
      </g>
    );
  };

  if (visual.variant === 'equiv-strips') {
    const bottomLabel = visual.numB !== undefined ? `${visual.numB}/${denB}` : `?/${denB}`;
    return (
      <div className="mt-1.5 space-y-1.5">
        <svg viewBox="0 0 220 38" className="w-full print-swatch" role="img" aria-label="Equivalent fraction strips">
          <defs>
            <pattern id={stripAId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#e0e7ff" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#4338ca" strokeWidth="1.2" opacity="0.35" />
            </pattern>
            <pattern id={stripBId} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill="#d1fae5" />
              <circle cx="3" cy="3" r="0.9" fill="#047857" opacity="0.4" />
            </pattern>
          </defs>
          {renderStrip(denA, visual.numA, `url(#${stripAId})`, `${visual.numA}/${denA}`, 2)}
          {renderStrip(denB, visual.numB ?? 0, `url(#${stripBId})`, bottomLabel, 20)}
        </svg>
        <div className="tabular-nums text-right text-[11px] font-bold text-slate-800">
          {visual.numA}/{denA} = <span className="inline-block w-8 border-b border-slate-700" /> / {denB}
        </div>
      </div>
    );
  }

  // variant === 'compare'
  return (
    <div className="mt-1.5 space-y-1.5">
      <svg viewBox="0 0 220 38" className="w-full print-swatch" role="img" aria-label="Fraction comparison strips">
        <defs>
          <pattern id={stripAId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#e0e7ff" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#4338ca" strokeWidth="1.2" opacity="0.35" />
          </pattern>
          <pattern id={stripBId} width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#fef3c7" />
            <circle cx="3" cy="3" r="0.9" fill="#b45309" opacity="0.4" />
          </pattern>
        </defs>
        {renderStrip(denA, visual.numA, `url(#${stripAId})`, `${visual.numA}/${denA}`, 2)}
        {renderStrip(denB, visual.numB ?? 0, `url(#${stripBId})`, `${visual.numB ?? 0}/${denB}`, 20)}
      </svg>
      <div className="tabular-nums flex items-center justify-end gap-1.5 text-[11px] font-bold text-slate-800">
        <span>
          {visual.numA}/{denA}
        </span>
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-600" />
        <span>
          {visual.numB ?? 0}/{denB}
        </span>
      </div>
    </div>
  );
}

function PrintG3MeasurementTime({
  visual,
  language = 'en',
}: {
  visual: Extract<G3WorksheetVisual, { kind: 'g3-measurement-time' }>;
  language?: SupportedLanguage;
}) {
  const uid = useId().replace(/:/g, '');
  const beakerHatchId = `g3mt-liq-${uid}`;
  const ui = getWorksheetUiStrings(language);
  const readClockText = language === 'es' ? 'Lee el reloj:' : 'Read the clock:';
  const scaleMaxText = language === 'es' ? 'Escala máx:' : 'Scale max:';
  const massText = language === 'es' ? 'Masa:' : 'Mass:';
  if (visual.variant === 'clock') {
    const h = ((visual.hour ?? 12) % 12) || 12;
    const m = Math.max(0, Math.min(59, visual.minute ?? 0));
    const minDeg = m * 6 - 90;
    const hourDeg = ((h % 12) + m / 60) * 30 - 90;
    const minRad = (minDeg * Math.PI) / 180;
    const hourRad = (hourDeg * Math.PI) / 180;
    const cx = 50;
    const cy = 50;

    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox="0 0 100 100" className="h-22 w-22 shrink-0 print-swatch" role="img" aria-label="Analog clock">
          <circle cx={cx} cy={cy} r="44" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
          {Array.from({ length: 60 }, (_, idx) => {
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
            stroke="#0f172a"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line
            x1={cx}
            y1={cy}
            x2={cx + 33 * Math.cos(minRad)}
            y2={cy + 33 * Math.sin(minRad)}
            stroke="#d97706"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy} r="2.4" fill="#0f172a" />
        </svg>
        <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
          <div>{readClockText}</div>
          <div>
            {ui.timeLabel} <span className="inline-block w-6 border-b border-slate-700" /> :{' '}
            <span className="inline-block w-6 border-b border-slate-700" />
          </div>
        </div>
      </div>
    );
  }

  if (visual.variant === 'elapsed-line') {
    const startLabel = formatClockLabel(visual.hour ?? 3, visual.minute ?? 15);
    const endLabel =
      visual.endHour !== undefined
        ? formatClockLabel(visual.endHour, visual.endMinute ?? 0)
        : '? : __';
    const jumpLabel =
      visual.elapsedMinutes !== undefined ? `+${visual.elapsedMinutes} min` : '? min';

    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 240 50" className="h-12 w-full print-swatch" role="img" aria-label="Elapsed time number line">
          <line x1="20" y1="31" x2="220" y2="31" stroke="#334155" strokeWidth="1.5" />
          <line x1="28" y1="24" x2="28" y2="38" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="212" y1="24" x2="212" y2="38" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M 28 24 Q 120 2 212 24" fill="none" stroke="#b45309" strokeWidth="1.4" strokeDasharray="3 2" />
          <rect x="92" y="3" width="56" height="13" rx="3" fill="#fef3c7" stroke="#b45309" strokeWidth="0.9" />
          <text x="120" y="12.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#78350f">
            {jumpLabel}
          </text>
          <text x="28" y="47" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0f172a">
            {startLabel}
          </text>
          <text x="212" y="47" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0f172a">
            {endLabel}
          </text>
        </svg>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
          {ui.answerLabel} <span className="inline-block w-18 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  if (visual.variant === 'ruler') {
    const quarters = Math.max(0, Math.min(20, visual.quarterInches ?? 6));
    const qStep = 10.5;
    const startX = 15;
    const barW = quarters * qStep;

    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox="0 0 240 54" className="h-14 w-full print-swatch" role="img" aria-label="Quarter-inch ruler">
          {quarters > 0 && (
            <rect
              x={startX}
              y="4"
              width={barW}
              height="12"
              rx="2"
              fill="#fef3c7"
              stroke="#92400e"
              strokeWidth="1.2"
            />
          )}
          <rect x={startX} y="20" width={20 * qStep} height="28" fill="#ffffff" stroke="#1e293b" strokeWidth="1.2" />
          {Array.from({ length: 21 }, (_, q) => {
            const x = startX + q * qStep;
            const isWhole = q % 4 === 0;
            const isHalf = q % 4 === 2;
            const tickH = isWhole ? 13 : isHalf ? 9.5 : 6;
            return (
              <g key={q}>
                <line
                  x1={x}
                  y1="20"
                  x2={x}
                  y2={20 + tickH}
                  stroke="#0f172a"
                  strokeWidth={isWhole ? '1.3' : isHalf ? '1' : '0.7'}
                />
                {isWhole && (
                  <text x={x} y="43" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0f172a">
                    {q / 4}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
          {ui.lengthLabel} <span className="inline-block w-14 border-b border-slate-700" /> {language === 'es' ? 'pulg' : 'in'}
        </div>
      </div>
    );
  }

  if (visual.variant === 'line-plot') {
    const wholeValues = (visual.linePlotWholeValues ?? []).filter((v) => Number.isFinite(v));
    if (wholeValues.length > 0) {
      const intValues = wholeValues.map((v) => Math.round(v));
      let minInt = Math.min(...intValues);
      let maxInt = Math.max(...intValues);
      if (maxInt <= minInt) {
        maxInt = minInt + 1;
      }
      const span = Math.max(1, maxInt - minInt);
      const counts = new Map<number, number>();
      for (const val of intValues) {
        counts.set(val, (counts.get(val) ?? 0) + 1);
      }
      const maxStack = Math.max(3, ...Array.from(counts.values()));
      const rowH = 13;
      const baseY = 14 + maxStack * rowH;
      const svgH = baseY + 30;
      const startX = 18;
      const axisW = 204;
      const step = axisW / span;
      const unitLabel = visual.linePlotUnit ?? 'cm';
      const lpLabel =
        visual.linePlotLabel ??
        (language === 'es' ? `Longitud (${unitLabel})` : `Length (${unitLabel})`);

      return (
        <div className="mt-1 space-y-1">
          <svg
            viewBox={`0 0 240 ${svgH}`}
            className="w-full"
            role="img"
            aria-label={lpLabel}
          >
            <line x1={startX - 4} y1={baseY} x2={startX + axisW + 4} y2={baseY} stroke="#1e293b" strokeWidth="1.4" />
            {Array.from({ length: span + 1 }, (_, idx) => {
              const val = minInt + idx;
              const x = startX + idx * step;
              const count = counts.get(val) ?? 0;
              const showLabel = span <= 14 || idx % 2 === 0 || idx === span || count > 0;
              return (
                <g key={val}>
                  <line
                    x1={x}
                    y1={baseY - 4}
                    x2={x}
                    y2={baseY + 5}
                    stroke="#0f172a"
                    strokeWidth="1.2"
                  />
                  {showLabel && (
                    <text x={x} y={baseY + 14} textAnchor="middle" fontSize="8" fontWeight="800" fill="#0f172a">
                      {val}
                    </text>
                  )}
                  {Array.from({ length: count }, (_, sIdx) => (
                    <text
                      key={sIdx}
                      x={x}
                      y={baseY - 6 - sIdx * rowH}
                      textAnchor="middle"
                      fontSize="8"
                      fontWeight="900"
                      fill="#92400e"
                    >
                      X
                    </text>
                  ))}
                </g>
              );
            })}
            <text x="120" y={svgH - 3} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
              {lpLabel}
            </text>
          </svg>
          <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
            {ui.answerLabel} <span className="inline-block w-16 border-b border-slate-700" />
          </div>
        </div>
      );
    }

    const rawQuarters = visual.linePlotQuarters ?? [];
    const validQuarters = rawQuarters.filter((q) => Number.isFinite(q) && q >= 0 && q <= 20);
    let minWhole = 0;
    let maxWhole = 4;
    if (validQuarters.length > 0) {
      const minVal = Math.min(...validQuarters);
      const maxVal = Math.max(...validQuarters);
      minWhole = Math.max(0, Math.floor(minVal / 4));
      maxWhole = Math.min(5, Math.ceil(maxVal / 4));
      if (maxWhole <= minWhole) {
        if (maxWhole < 5) maxWhole = minWhole + 1;
        else minWhole = Math.max(0, maxWhole - 1);
      }
    }
    const minQ = minWhole * 4;
    const maxQ = maxWhole * 4;
    const spanQ = Math.max(4, maxQ - minQ);
    const counts = new Map<number, number>();
    for (const q of validQuarters) {
      counts.set(q, (counts.get(q) ?? 0) + 1);
    }
    const maxStack = Math.max(3, ...Array.from(counts.values()));
    const rowH = 13;
    const baseY = 14 + maxStack * rowH;
    const svgH = baseY + 30;
    const startX = 18;
    const axisW = 204;
    const qStep = axisW / spanQ;
    const lpQLabel =
      visual.linePlotLabel ??
      (language === 'es' ? 'Longitud (pulgadas, marcas ¼ pulg)' : 'Length (inches, ¼-in ticks)');

    return (
      <div className="mt-1 space-y-1">
        <svg viewBox={`0 0 240 ${svgH}`} className="w-full" role="img" aria-label={lpQLabel}>
          <line x1={startX - 4} y1={baseY} x2={startX + axisW + 4} y2={baseY} stroke="#1e293b" strokeWidth="1.4" />
          {Array.from({ length: spanQ + 1 }, (_, idx) => {
            const q = minQ + idx;
            const x = startX + idx * qStep;
            const isWhole = q % 4 === 0;
            const isHalf = q % 4 === 2;
            const count = counts.get(q) ?? 0;
            return (
              <g key={q}>
                <line
                  x1={x}
                  y1={baseY - (isWhole ? 4 : isHalf ? 3 : 2)}
                  x2={x}
                  y2={baseY + (isWhole ? 5 : isHalf ? 3.5 : 2)}
                  stroke={isWhole ? '#0f172a' : '#475569'}
                  strokeWidth={isWhole ? '1.3' : '0.8'}
                />
                {isWhole && (
                  <text x={x} y={baseY + 14} textAnchor="middle" fontSize="8" fontWeight="800" fill="#0f172a">
                    {q / 4}
                  </text>
                )}
                {isHalf && spanQ <= 12 && (
                  <text x={x} y={baseY + 13} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
                    {Math.floor(q / 4) > 0 ? `${Math.floor(q / 4)}½` : '½'}
                  </text>
                )}
                {Array.from({ length: count }, (_, sIdx) => (
                  <text
                    key={sIdx}
                    x={x}
                    y={baseY - 6 - sIdx * rowH}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="900"
                    fill="#92400e"
                  >
                    X
                  </text>
                ))}
              </g>
            );
          })}
          <text x="120" y={svgH - 3} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#475569">
            {lpQLabel}
          </text>
        </svg>
        <div className="tabular-nums text-right text-[10px] font-bold text-slate-700">
          {ui.answerLabel} <span className="inline-block w-16 border-b border-slate-700" />
        </div>
      </div>
    );
  }

  if (visual.variant === 'beaker') {
    const unit = visual.unit ?? 'mL';
    const maxVal = Math.max(1, visual.measureMax ?? (unit === 'L' ? 10 : 1000));
    const vals =
      visual.secondValue !== undefined
        ? [visual.measureValue ?? 0, visual.secondValue]
        : [visual.measureValue ?? 0];
    const isLargeScale = maxVal >= 100;
    const stepCount = isLargeScale ? 20 : Math.min(20, Math.max(5, Math.round(maxVal)));

    const renderBeaker = (val: number, ox: number, tag?: string) => {
      const clamped = Math.max(0, Math.min(maxVal, val));
      const bodyY = 12;
      const bodyH = 60;
      const fillH = (clamped / maxVal) * bodyH;
      return (
        <g key={ox}>
          {tag && (
            <text x={ox + 22} y="9" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#334155">
              {tag}
            </text>
          )}
          {fillH > 0 && (
            <>
              <rect
                x={ox + 1}
                y={bodyY + bodyH - fillH}
                width="42"
                height={fillH}
                fill={`url(#${beakerHatchId})`}
              />
              <line
                x1={ox + 1}
                y1={bodyY + bodyH - fillH}
                x2={ox + 43}
                y2={bodyY + bodyH - fillH}
                stroke="#312e81"
                strokeWidth="1.4"
              />
            </>
          )}
          <rect x={ox} y={bodyY} width="44" height={bodyH} rx="3" fill="none" stroke="#1e293b" strokeWidth="1.4" />
          {Array.from({ length: stepCount + 1 }, (_, idx) => {
            const frac = idx / stepCount;
            const ty = bodyY + bodyH - frac * bodyH;
            const tickVal = Math.round(maxVal * frac);
            const isMajor = isLargeScale ? idx % 4 === 0 : idx % 2 === 0;
            const isMedium = isLargeScale ? idx % 2 === 0 && !isMajor : false;
            const tickLen = isMajor ? 11 : isMedium ? 8 : 5;
            return (
              <g key={idx}>
                <line
                  x1={ox}
                  y1={ty}
                  x2={ox + tickLen}
                  y2={ty}
                  stroke={isMajor ? '#0f172a' : isMedium ? '#334155' : '#64748b'}
                  strokeWidth={isMajor ? '1.1' : isMedium ? '0.85' : '0.65'}
                />
                {isMajor && idx > 0 && (
                  <text x={ox - 3} y={ty + 2.4} textAnchor="end" fontSize="7" fontWeight="700" fill="#334155">
                    {tickVal}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      );
    };

    const svgW = vals.length === 2 ? 162 : 90;
    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox={`0 0 ${svgW} 80`} className="h-20 w-auto shrink-0 print-swatch" role="img" aria-label={`Graduated beaker in ${unit}`}>
          <defs>
            <pattern id={beakerHatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#e0e7ff" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#4338ca" strokeWidth="1.2" opacity="0.32" />
            </pattern>
          </defs>
          {vals.length === 2 ? (
            <>
              {renderBeaker(vals[0], 28, 'A')}
              {renderBeaker(vals[1], 106, 'B')}
            </>
          ) : (
            renderBeaker(vals[0], 32)
          )}
        </svg>
        <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
          <div>{scaleMaxText} {maxVal} {unit}</div>
          <div>
            {ui.answerLabel} <span className="inline-block w-12 border-b border-slate-700" /> {unit}
          </div>
        </div>
      </div>
    );
  }

  // variant === 'scale'
  const unit = visual.unit ?? 'g';
  const maxVal = Math.max(1, visual.measureMax ?? (unit === 'kg' ? 10 : 1000));
  const vals =
    visual.secondValue !== undefined
      ? [visual.measureValue ?? 0, visual.secondValue]
      : [visual.measureValue ?? 0];
  const isLargeScale = maxVal >= 100;
  const stepCount = isLargeScale ? 20 : Math.min(20, Math.max(5, Math.round(maxVal)));

  const renderDial = (val: number, cx: number, tag?: string) => {
    const clamped = Math.max(0, Math.min(maxVal, val));
    const ratio = clamped / maxVal;
    const deg = -225 + ratio * 270;
    const rad = (deg * Math.PI) / 180;
    const cy = 50;
    const r = 40;
    return (
      <g key={cx}>
        {tag && (
          <text x={cx} y="9" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#334155">
            {tag}
          </text>
        )}
        <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
        {Array.from({ length: stepCount + 1 }, (_, idx) => {
          const frac = idx / stepCount;
          const tDeg = -225 + frac * 270;
          const tRad = (tDeg * Math.PI) / 180;
          const isMajor = isLargeScale ? idx % 4 === 0 : true;
          const isMedium = isLargeScale ? idx % 2 === 0 && !isMajor : false;
          const tickLen = isMajor ? 7 : isMedium ? 5.5 : 3.8;
          return (
            <g key={idx}>
              <line
                x1={cx + (r - tickLen) * Math.cos(tRad)}
                y1={cy + (r - tickLen) * Math.sin(tRad)}
                x2={cx + r * Math.cos(tRad)}
                y2={cy + r * Math.sin(tRad)}
                stroke={isMajor ? '#0f172a' : isMedium ? '#334155' : '#64748b'}
                strokeWidth={isMajor ? '1.15' : isMedium ? '0.9' : '0.65'}
              />
              {isMajor && (
                <text
                  x={cx + (r - 14.5) * Math.cos(tRad)}
                  y={cy + (r - 14.5) * Math.sin(tRad) + 2.2}
                  textAnchor="middle"
                  fontSize="6.2"
                  fontWeight="800"
                  fill="#334155"
                >
                  {Math.round(maxVal * frac)}
                </text>
              )}
            </g>
          );
        })}
        <line
          x1={cx}
          y1={cy}
          x2={cx + 25 * Math.cos(rad)}
          y2={cy + 25 * Math.sin(rad)}
          stroke="#b45309"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="2.5" fill="#0f172a" />
        <text x={cx} y={cy + 14} textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#1e293b">
          {unit}
        </text>
      </g>
    );
  };

  const dialSvgW = vals.length === 2 ? 214 : 112;
  return (
    <div className="mt-1.5 flex items-center gap-3">
      <svg viewBox={`0 0 ${dialSvgW} 100`} className="h-24 w-auto shrink-0 print-swatch" role="img" aria-label={`Dial scale in ${unit}`}>
        {vals.length === 2 ? (
          <>
            {renderDial(vals[0], 50, 'A')}
            {renderDial(vals[1], 152, 'B')}
          </>
        ) : (
          renderDial(vals[0], 54)
        )}
      </svg>
      <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
        <div>{scaleMaxText} {maxVal} {unit}</div>
        <div>
          {massText} <span className="inline-block w-12 border-b border-slate-700" /> {unit}
        </div>
      </div>
    </div>
  );
}

const G3_PRINT_SHAPES: Record<
  string,
  {
    pts: Array<[number, number]>;
    rightAngles?: Array<{ x: number; y: number; dx: number; dy: number }>;
  }
> = {
  square: {
    pts: [
      [34, 16],
      [86, 16],
      [86, 68],
      [34, 68],
    ],
    rightAngles: [
      { x: 34, y: 16, dx: 7, dy: 7 },
      { x: 86, y: 16, dx: -7, dy: 7 },
      { x: 86, y: 68, dx: -7, dy: -7 },
      { x: 34, y: 68, dx: 7, dy: -7 },
    ],
  },
  rectangle: {
    pts: [
      [20, 22],
      [100, 22],
      [100, 66],
      [20, 66],
    ],
    rightAngles: [
      { x: 20, y: 22, dx: 7, dy: 7 },
      { x: 100, y: 22, dx: -7, dy: 7 },
      { x: 100, y: 66, dx: -7, dy: -7 },
      { x: 20, y: 66, dx: 7, dy: -7 },
    ],
  },
  rhombus: {
    pts: [
      [60, 12],
      [98, 44],
      [60, 76],
      [22, 44],
    ],
  },
  parallelogram: {
    pts: [
      [34, 22],
      [104, 22],
      [86, 66],
      [16, 66],
    ],
  },
  trapezoid: {
    pts: [
      [38, 22],
      [82, 22],
      [102, 66],
      [18, 66],
    ],
  },
  'general-quad': {
    pts: [
      [28, 18],
      [92, 26],
      [100, 68],
      [20, 62],
    ],
  },
  triangle: {
    pts: [
      [60, 14],
      [98, 70],
      [22, 70],
    ],
  },
  pentagon: {
    pts: [
      [60, 12],
      [96, 36],
      [82, 72],
      [38, 72],
      [24, 36],
    ],
  },
  hexagon: {
    pts: [
      [40, 16],
      [80, 16],
      [98, 44],
      [80, 72],
      [40, 72],
      [22, 44],
    ],
  },
};

function inferShapeIdFromSides(sideCount: number, shapeId?: string): string {
  if (shapeId && G3_PRINT_SHAPES[shapeId]) return shapeId;
  if (sideCount === 3) return 'triangle';
  if (sideCount === 5) return 'pentagon';
  if (sideCount === 6) return 'hexagon';
  return 'rectangle';
}

function PrintG3ShapesPerimeter({
  visual,
  language = 'en',
}: {
  visual: Extract<G3WorksheetVisual, { kind: 'g3-shapes-perimeter' }>;
  language?: SupportedLanguage;
}) {
  const uid = useId().replace(/:/g, '');
  const rectADotId = `g3sp-a-${uid}`;
  const rectBHatchId = `g3sp-b-${uid}`;
  const ui = getWorksheetUiStrings(language);
  const listNamesText = language === 'es' ? 'Escribe todos los nombres:' : 'List all matching names:';
  const missingSideText = language === 'es' ? 'Lado faltante =' : 'Missing side =';

  if (visual.variant === 'same-area-perim') {
    const rA = Math.max(1, Math.min(8, visual.rows ?? 2));
    const cA = Math.max(1, Math.min(12, visual.cols ?? 4));
    const rB = Math.max(1, Math.min(8, visual.rowsB ?? 1));
    const cB = Math.max(1, Math.min(12, visual.colsB ?? 8));
    const maxDim = Math.max(cA, cB, rA, rB, 4);
    const cell = Math.max(6, Math.min(10, Math.floor(82 / maxDim)));
    const wA = cA * cell;
    const hA = rA * cell;
    const wB = cB * cell;
    const hB = rB * cell;
    const oxA = 18;
    const oxB = oxA + wA + 28;
    const oy = 18;
    const svgW = oxB + wB + 12;
    const svgH = oy + Math.max(hA, hB) + 12;

    return (
      <div className="mt-1.5 space-y-1">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-20 w-full print-swatch" role="img" aria-label="Two rectangles comparison">
          <defs>
            <pattern id={rectADotId} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill="#fef3c7" />
              <circle cx="3" cy="3" r="0.9" fill="#b45309" opacity="0.4" />
            </pattern>
            <pattern id={rectBHatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#e0e7ff" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#4338ca" strokeWidth="1.2" opacity="0.35" />
            </pattern>
          </defs>
          <text x={oxA + wA / 2} y="11" textAnchor="middle" fontSize="8" fontWeight="800" fill="#92400e">
            A: {rA} × {cA}
          </text>
          {Array.from({ length: rA }, (_, r) =>
            Array.from({ length: cA }, (_, c) => (
              <rect
                key={`a-${r}-${c}`}
                x={oxA + c * cell}
                y={oy + r * cell}
                width={cell}
                height={cell}
                fill={`url(#${rectADotId})`}
                stroke="#b45309"
                strokeWidth="0.65"
              />
            ))
          )}
          <rect x={oxA} y={oy} width={wA} height={hA} fill="none" stroke="#0f172a" strokeWidth="1.3" />

          <text x={oxB + wB / 2} y="11" textAnchor="middle" fontSize="8" fontWeight="800" fill="#3730a3">
            B: {rB} × {cB}
          </text>
          {Array.from({ length: rB }, (_, r) =>
            Array.from({ length: cB }, (_, c) => (
              <rect
                key={`b-${r}-${c}`}
                x={oxB + c * cell}
                y={oy + r * cell}
                width={cell}
                height={cell}
                fill={`url(#${rectBHatchId})`}
                stroke="#4338ca"
                strokeWidth="0.65"
              />
            ))
          )}
          <rect x={oxB} y={oy} width={wB} height={hB} fill="none" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="3 1.5" />
        </svg>
        <div className="tabular-nums flex items-center justify-between text-[10px] font-bold text-slate-700">
          <span>{ui.rectA}: P = ___ A = ___</span>
          <span>{ui.rectB}: P = ___ A = ___</span>
        </div>
      </div>
    );
  }

  if (visual.variant === 'quad-classify') {
    const key = visual.shapeId && G3_PRINT_SHAPES[visual.shapeId] ? visual.shapeId : 'general-quad';
    const shape = G3_PRINT_SHAPES[key];
    return (
      <div className="mt-1.5 flex items-center gap-3">
        <svg viewBox="0 0 120 84" className="h-20 w-28 shrink-0 print-swatch" role="img" aria-label={`Polygon ${key}`}>
          <polygon
            points={shape.pts.map((p) => p.join(',')).join(' ')}
            fill="#fef3c7"
            stroke="#1e293b"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {shape.rightAngles?.map((ra, idx) => (
            <polyline
              key={idx}
              points={`${ra.x + ra.dx},${ra.y} ${ra.x + ra.dx},${ra.y + ra.dy} ${ra.x},${ra.y + ra.dy}`}
              fill="none"
              stroke="#0f172a"
              strokeWidth="1"
            />
          ))}
        </svg>
        <div className="flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
          <div>{listNamesText}</div>
          <div className="h-5 border-b border-slate-700" />
          <div className="h-4 border-b border-slate-400" />
        </div>
      </div>
    );
  }

  // variant === 'perimeter' | 'missing-side'
  const sides = visual.sides && visual.sides.length >= 3 ? visual.sides : [5, 3, 5, 3];
  const shapeKey = inferShapeIdFromSides(sides.length, visual.shapeId);
  const shape = G3_PRINT_SHAPES[shapeKey];
  const pts = shape.pts;
  const cx = pts.reduce((sum, p) => sum + p[0], 0) / pts.length;
  const cy = pts.reduce((sum, p) => sum + p[1], 0) / pts.length;

  return (
    <div className="mt-1.5 flex items-center gap-2.5">
      <svg viewBox="0 0 128 92" className="h-22 w-30 shrink-0 print-swatch" role="img" aria-label="Polygon with labeled side lengths">
        <polygon
          points={pts.map((p) => `${p[0] + 4},${p[1] + 4}`).join(' ')}
          fill="#ffffff"
          stroke="#1e293b"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {pts.map((p, idx) => {
          const next = pts[(idx + 1) % pts.length];
          const mx = (p[0] + next[0]) / 2 + 4;
          const my = (p[1] + next[1]) / 2 + 4;
          const vx = mx - (cx + 4);
          const vy = my - (cy + 4);
          const dist = Math.hypot(vx, vy) || 1;
          const lx = mx + (vx / dist) * 10;
          const ly = my + (vy / dist) * 10 + 3;
          const isMissing = visual.variant === 'missing-side' && visual.missingIndex === idx;
          const label = isMissing ? '?' : String(sides[idx] ?? '');
          return (
            <text
              key={idx}
              x={lx}
              y={ly}
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="900"
              fill={isMissing ? '#be123c' : '#0f172a'}
            >
              {label}
            </text>
          );
        })}
      </svg>
      <div className="tabular-nums flex-1 space-y-1.5 text-[10px] font-bold text-slate-700">
        {visual.variant === 'missing-side' ? (
          <>
            <div>{ui.perimeterLabel} = {visual.knownPerimeter ?? '___'}</div>
            <div>
              {missingSideText} <span className="inline-block w-12 border-b border-slate-700" />
            </div>
          </>
        ) : (
          <div>
            {ui.perimeterLabel} = <span className="inline-block w-14 border-b border-slate-700" />
          </div>
        )}
      </div>
    </div>
  );
}

export function renderG3Visual(
  visual: G3WorksheetVisual,
  language: SupportedLanguage = 'en'
): ReactElement {
  switch (visual.kind) {
    case 'g3-equal-groups':
      return <PrintG3EqualGroups visual={visual} language={language} />;
    case 'g3-scaled-graphs':
      return <PrintG3ScaledGraphs visual={visual} language={language} />;
    case 'g3-area-multiplication':
      return <PrintG3AreaMultiplication visual={visual} language={language} />;
    case 'g3-add-sub-1000':
      return <PrintG3AddSub1000 visual={visual} language={language} />;
    case 'g3-multiplication-division':
      return <PrintG3MultiplicationDivision visual={visual} language={language} />;
    case 'g3-fractions-number-line':
      return <PrintG3FractionsNumberLine visual={visual} language={language} />;
    case 'g3-measurement-time':
      return <PrintG3MeasurementTime visual={visual} language={language} />;
    case 'g3-shapes-perimeter':
      return <PrintG3ShapesPerimeter visual={visual} language={language} />;
  }
}
