import { useState } from 'react';
import { Blocks } from 'lucide-react';
import type { AddSolution, PlaceKey, SubSolution } from '../../../math/g3AddSub1000.ts';

interface PlaceValueVerticalBoardProps {
  solution: AddSolution | SubSolution;
  showRegrouping?: boolean;
  revealedPlaces?: Set<PlaceKey>;
  revealedCarries?: Set<PlaceKey>;
  revealedBorrows?: Set<PlaceKey>;
  overrideTops?: Partial<Record<PlaceKey, number>>;
  crossedIntermediates?: Partial<Record<PlaceKey, number>>;
  activePlace?: PlaceKey | null;
  activeRegroupPlace?: PlaceKey | null;
  revealAllResult?: boolean;
  defaultShowBase10?: boolean;
  interactive?: boolean;
  onTogglePlace?: (place: PlaceKey) => void;
}

function BaseTenRowSvg({
  value,
  label,
  tone,
}: {
  value: number;
  label: string;
  tone: 'slate' | 'amber' | 'emerald';
}) {
  const th = Math.floor(value / 1000);
  const h = Math.floor((value % 1000) / 100);
  const t = Math.floor((value % 100) / 10);
  const o = value % 10;

  const palette =
    tone === 'amber'
      ? { fill: '#fef3c7', stroke: '#d97706', text: '#92400e' }
      : tone === 'emerald'
        ? { fill: '#d1fae5', stroke: '#059669', text: '#065f46' }
        : { fill: '#e2e8f0', stroke: '#475569', text: '#1e293b' };

  const flatW = 22;
  const flatGap = 4;
  const rodW = 6;
  const rodGap = 3;
  const cubeW = 7;
  const cubeGap = 3;

  let cursorX = 8;
  const thX = cursorX;
  if (th > 0) cursorX += 38;
  const hX = cursorX;
  if (h > 0) cursorX += h * (flatW + flatGap) + 8;
  const tX = cursorX;
  if (t > 0) cursorX += t * (rodW + rodGap) + 8;
  const oX = cursorX;
  if (o > 0) cursorX += Math.min(5, o) * (cubeW + cubeGap) + 10;

  const svgW = Math.max(220, cursorX + 10);

  return (
    <div className="min-w-0 rounded-xl border border-[var(--border-warm)] bg-white p-2.5">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
        <span className="text-[var(--ink)]">{label}</span>
        <span className="tabular-nums text-[var(--ink-muted)]">
          {th > 0 ? `${th} Th · ` : ''}
          {h} H · {t} T · {o} O = <strong className="text-[var(--ink)]">{value.toLocaleString('en-US')}</strong>
        </span>
      </div>
      <div className="flex justify-start overflow-x-auto px-1 sm:justify-center">
        <svg
          viewBox={`0 0 ${svgW} 40`}
          className="h-10 w-auto min-w-[200px] max-w-full select-none"
          role="img"
          aria-label={`Base-10 blocks for ${value}: ${th} thousands, ${h} hundreds, ${t} tens, ${o} ones`}
        >
          {/* Thousand block (cube icon) */}
          {th > 0 && (
            <g>
              <polygon
                points={`${thX + 5},4 ${thX + 29},4 ${thX + 24},10 ${thX},10`}
                fill={palette.fill}
                stroke={palette.stroke}
                strokeWidth="1.2"
              />
              <rect
                x={thX}
                y={10}
                width="24"
                height="24"
                rx="2"
                fill={palette.fill}
                stroke={palette.stroke}
                strokeWidth="1.2"
              />
              <polygon
                points={`${thX + 24},10 ${thX + 29},4 ${thX + 29},28 ${thX + 24},34`}
                fill={palette.fill}
                stroke={palette.stroke}
                strokeWidth="1.2"
              />
              <text x={thX + 12} y={25} textAnchor="middle" fontSize="8" fontWeight="900" fill={palette.text}>
                1000
              </text>
            </g>
          )}

          {/* Hundred flats */}
          {Array.from({ length: h }, (_, i) => {
            const x = hX + i * (flatW + flatGap);
            return (
              <g key={`h-${i}`}>
                <rect
                  x={x}
                  y={8}
                  width={flatW}
                  height={22}
                  rx="2"
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth="1.2"
                />
                <line x1={x + 7} y1={8} x2={x + 7} y2={30} stroke={palette.stroke} strokeWidth="0.6" opacity="0.5" />
                <line x1={x + 15} y1={8} x2={x + 15} y2={30} stroke={palette.stroke} strokeWidth="0.6" opacity="0.5" />
                <line x1={x} y1={15} x2={x + flatW} y2={15} stroke={palette.stroke} strokeWidth="0.6" opacity="0.5" />
                <line x1={x} y1={23} x2={x + flatW} y2={23} stroke={palette.stroke} strokeWidth="0.6" opacity="0.5" />
              </g>
            );
          })}

          {/* Ten rods */}
          {Array.from({ length: t }, (_, i) => {
            const x = tX + i * (rodW + rodGap);
            return (
              <rect
                key={`t-${i}`}
                x={x}
                y={7}
                width={rodW}
                height={24}
                rx="1.5"
                fill={palette.fill}
                stroke={palette.stroke}
                strokeWidth="1.2"
              />
            );
          })}

          {/* One unit cubes (2 rows of up to 5) */}
          {Array.from({ length: o }, (_, i) => {
            const col = i % 5;
            const row = Math.floor(i / 5);
            const x = oX + col * (cubeW + cubeGap);
            const y = 11 + row * (cubeW + 3);
            return (
              <rect
                key={`o-${i}`}
                x={x}
                y={y}
                width={cubeW}
                height={cubeW}
                rx="1.5"
                fill={palette.fill}
                stroke={palette.stroke}
                strokeWidth="1.1"
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function PlaceValueVerticalBoard({
  solution,
  showRegrouping = true,
  revealedPlaces = new Set<PlaceKey>(),
  revealedCarries = new Set<PlaceKey>(),
  revealedBorrows = new Set<PlaceKey>(),
  overrideTops,
  crossedIntermediates,
  activePlace = null,
  activeRegroupPlace = null,
  revealAllResult = false,
  defaultShowBase10 = false,
  interactive = false,
  onTogglePlace,
}: PlaceValueVerticalBoardProps) {
  const [showBase10, setShowBase10] = useState(defaultShowBase10);
  const { columns, op } = solution;
  const gridClass = solution.hasThousands ? 'aligned-grid-w4-f0' : 'aligned-grid-w3-f0';
  const resultValue = solution.op === 'add' ? solution.sum : solution.difference;

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex justify-start overflow-x-auto px-1 pb-1 sm:justify-center">
        <div className="w-fit rounded-2xl border-2 border-[var(--border-warm)] bg-white p-3 sm:p-4">
          <div className={`grid items-center gap-x-2 gap-y-1.5 text-center ${gridClass}`}>
            {/* Row 1: Place Headers */}
            <div />
            {columns.map((col) => (
              <div
                key={`hdr-${col.place}`}
                className={`rounded-lg px-1 py-0.5 text-[11px] font-black tracking-wide ${
                  activePlace === col.place
                    ? 'bg-amber-700 text-white shadow-2xs'
                    : 'bg-slate-100 text-[var(--ink-soft)]'
                }`}
              >
                {col.shortLabel}
              </div>
            ))}

            {/* Row 2: Carry / Regroup Row */}
            <div className="flex min-h-[2.25rem] items-center justify-center text-[10px] font-extrabold uppercase tracking-tight text-indigo-700">
              {showRegrouping ? (op === 'add' ? 'Carry' : 'Regroup') : ''}
            </div>
            {columns.map((col) => {
              const showCarry =
                op === 'add' &&
                showRegrouping &&
                col.carryIn > 0 &&
                (revealAllResult || revealedCarries.has(col.place));

              const hasOverride = overrideTops !== undefined && col.place in overrideTops;
              const topBadgeDigit = hasOverride ? overrideTops[col.place] : col.finalTopDigit;
              const wasModified =
                op === 'sub' &&
                col.digitA !== null &&
                (hasOverride
                  ? overrideTops[col.place] !== col.digitA
                  : col.finalTopDigit !== null &&
                    col.finalTopDigit !== col.digitA &&
                    (revealAllResult || revealedBorrows.has(col.place)));

              const crossedIntVal =
                op === 'sub' && showRegrouping
                  ? crossedIntermediates !== undefined
                    ? crossedIntermediates[col.place]
                    : (revealAllResult || revealedBorrows.has(col.place))
                      ? col.intermediateCrossedOut
                      : null
                  : null;

              const isActiveRegroup = activeRegroupPlace === col.place;

              return (
                <div
                  key={`reg-${col.place}`}
                  className="flex min-h-[2.25rem] flex-col items-center justify-end gap-0.5"
                >
                  {showCarry && (
                    <span
                      aria-label={`Carry plus ${col.carryIn} into ${col.label}`}
                      className={`animate-carry-in role-indigo tabular-nums inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-[11px] font-black leading-none ${
                        isActiveRegroup ? 'border-teal-700 ring-2 ring-teal-600/60' : ''
                      }`}
                    >
                      +{col.carryIn}
                    </span>
                  )}
                  {showRegrouping && crossedIntVal !== null && crossedIntVal !== undefined && (
                    <span
                      aria-label={`Crossed out intermediate ${crossedIntVal} in ${col.label}`}
                      className="tabular-nums inline-flex items-center justify-center rounded-md border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[11px] font-black leading-none text-slate-700 line-through decoration-2 decoration-slate-700"
                    >
                      {crossedIntVal}
                    </span>
                  )}
                  {showRegrouping && wasModified && topBadgeDigit !== null && topBadgeDigit !== undefined && (
                    <span
                      aria-label={`Regrouped ${col.label} to ${topBadgeDigit}`}
                      className={`animate-step-pop role-indigo tabular-nums inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-xs font-black leading-none ${
                        isActiveRegroup ? 'border-teal-700 ring-2 ring-teal-600/60' : ''
                      }`}
                    >
                      {topBadgeDigit}
                    </span>
                  )}
                </div>
              );
            })}

            {/* Row 3: Number A */}
            <div />
            {columns.map((col) => {
              const hasOverride = overrideTops !== undefined && col.place in overrideTops;
              const isCrossed =
                op === 'sub' &&
                showRegrouping &&
                col.digitA !== null &&
                (hasOverride
                  ? overrideTops[col.place] !== col.digitA
                  : col.finalTopDigit !== null &&
                    col.finalTopDigit !== col.digitA &&
                    (revealAllResult || revealedBorrows.has(col.place)));

              return (
                <div
                  key={`a-${col.place}`}
                  className={`tabular-nums flex h-12 items-center justify-center rounded-xl border-2 text-2xl font-black transition ${
                    col.aBlank
                      ? 'border-transparent bg-transparent'
                      : isCrossed
                        ? `border-slate-300 bg-slate-100 text-slate-700 line-through decoration-2 decoration-slate-700 ${
                            activePlace === col.place ? 'ring-2 ring-amber-400' : ''
                          }`
                        : activePlace === col.place
                          ? 'border-amber-500 bg-amber-50 text-slate-900'
                          : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  {col.aBlank ? '' : col.digitA}
                </div>
              );
            })}

            {/* Row 4: Operator + Number B */}
            <div className="flex items-center justify-center text-2xl font-black text-amber-700">
              {op === 'add' ? '+' : '−'}
            </div>
            {columns.map((col) => (
              <div
                key={`b-${col.place}`}
                className={`tabular-nums flex h-12 items-center justify-center rounded-xl border-2 text-2xl font-black transition ${
                  col.bBlank
                    ? 'border-transparent bg-transparent'
                    : activePlace === col.place
                      ? 'border-amber-500 bg-amber-50 text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              >
                {col.bBlank ? '' : col.digitB}
              </div>
            ))}

            {/* Divider Line */}
            <div className="col-span-full my-0.5 h-[3px] rounded-full bg-slate-800" />

            {/* Row 5: Result Row */}
            <div className="text-xl font-black text-emerald-700">=</div>
            {columns.map((col) => {
              const shown = revealAllResult || revealedPlaces.has(col.place);
              const hasStepForPlace = solution.steps.some((s) => s.place === col.place);
              const renderBlank = col.resultBlank && (shown || !hasStepForPlace);
              const cellClasses = `tabular-nums flex h-12 w-full items-center justify-center rounded-xl border-2 text-2xl font-black transition ${
                renderBlank
                  ? 'border-transparent bg-transparent'
                  : shown
                    ? 'animate-step-pop border-emerald-600 bg-emerald-200 text-emerald-950'
                    : activePlace === col.place
                      ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-2 ring-emerald-200'
                      : 'border-dashed border-emerald-400/80 bg-emerald-50/35 text-emerald-800/80'
              }`;

              if (interactive && onTogglePlace && !renderBlank) {
                return (
                  <button
                    key={`r-${col.place}`}
                    type="button"
                    aria-pressed={shown}
                    aria-label={`${col.label} answer cell: ${shown ? col.resultDigit : 'hidden'}. Toggle reveal`}
                    onClick={() => onTogglePlace(col.place)}
                    className={`${cellClasses} min-h-[44px] cursor-pointer hover:ring-2 hover:ring-amber-400`}
                  >
                    {shown ? col.resultDigit : '?'}
                  </button>
                );
              }

              return (
                <div key={`r-${col.place}`} className={cellClasses}>
                  {renderBlank ? '' : shown ? col.resultDigit : '?'}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Toggleable Base-10 Blocks SVG Summary */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          aria-pressed={showBase10}
          onClick={() => setShowBase10((v) => !v)}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
            showBase10
              ? 'border-amber-500 bg-amber-100 text-amber-950'
              : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
          }`}
        >
          <Blocks className="h-4 w-4 text-amber-700" aria-hidden="true" />
          <span>{showBase10 ? 'Hide Base-10 Blocks' : 'Show Base-10 Blocks'}</span>
        </button>

        {showBase10 && (
          <div className="w-full space-y-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-2.5 sm:p-3">
            <BaseTenRowSvg value={solution.a} label="Start Number" tone="slate" />
            <BaseTenRowSvg
              value={solution.b}
              label={op === 'add' ? 'Add' : 'Subtract'}
              tone="amber"
            />
            {revealAllResult && (
              <BaseTenRowSvg
                value={resultValue}
                label={op === 'add' ? 'Total Sum' : 'Remaining Difference'}
                tone="emerald"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
