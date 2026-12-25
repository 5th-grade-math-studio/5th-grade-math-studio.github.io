import { useMemo } from 'react';
import {
  buildDivisionInterpretation,
  type DivisionKind,
  type ShareGroupThemeId,
} from '../../../math/g3MultiplicationDivision.ts';

interface ShareGroupVisualProps {
  product: number;
  divisor: number;
  kind: DivisionKind;
  themeId: ShareGroupThemeId;
  showQuotient?: boolean;
  revealedItems?: number;
  revealedContainers?: number;
  showArrayPreview?: boolean;
  onToggleArrayPreview?: () => void;
}

function getTokenGridPositions(count: number): Array<{ cx: number; cy: number; r: number }> {
  const cols: number = count <= 4 ? 2 : count <= 9 ? 3 : 4;
  const rows = Math.ceil(count / cols);
  const w = 96;
  const h = 64;
  const padX = 15;
  const padY = 12;
  const usableW = w - padX * 2;
  const usableH = h - padY * 2;
  const stepX = cols <= 1 ? 0 : usableW / (cols - 1);
  const stepY = rows === 1 ? 0 : usableH / (rows - 1);
  const r = count <= 4 ? 8 : count <= 6 ? 7 : count <= 9 ? 5.8 : 5;

  return Array.from({ length: count }, (_, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const itemsInRow = row === rows - 1 ? count - row * cols : cols;
    const rowOffset = itemsInRow < cols ? ((cols - itemsInRow) * stepX) / 2 : 0;
    return {
      cx: padX + rowOffset + col * stepX,
      cy: rows === 1 ? h / 2 : padY + row * stepY,
      r,
    };
  });
}

export function ShareGroupVisual({
  product,
  divisor,
  kind,
  themeId,
  showQuotient = true,
  revealedItems,
  revealedContainers,
  showArrayPreview = false,
  onToggleArrayPreview,
}: ShareGroupVisualProps) {
  const interp = useMemo(
    () => buildDivisionInterpretation(product, divisor, kind, themeId),
    [product, divisor, kind, themeId]
  );

  const { theme, containerCount, itemsPerContainer, quotient } = interp;

  const displayedContainers =
    revealedContainers !== undefined
      ? Math.max(0, Math.min(containerCount, revealedContainers))
      : showQuotient
        ? containerCount
        : kind === 'share'
          ? containerCount
          : 1;

  const totalShownItems =
    revealedItems !== undefined
      ? Math.max(0, Math.min(interp.product, revealedItems))
      : showQuotient
        ? interp.product
        : kind === 'share'
          ? 0
          : itemsPerContainer;

  // Compute how many dots appear in container index `idx` (0-based)
  const getItemsInContainer = (idx: number): number => {
    if (kind === 'share') {
      // Dealt evenly round-by-round across `containerCount` containers
      const base = Math.floor(totalShownItems / containerCount);
      const extra = idx < totalShownItems % containerCount ? 1 : 0;
      return Math.min(itemsPerContainer, base + extra);
    }
    // Equal grouping: containers are packed one by one with `itemsPerContainer`
    if (idx >= displayedContainers) return 0;
    const remaining = Math.max(0, totalShownItems - idx * itemsPerContainer);
    return Math.min(itemsPerContainer, remaining);
  };

  const fullTokenPositions = useMemo(
    () => getTokenGridPositions(itemsPerContainer),
    [itemsPerContainer]
  );

  const arrayRows = containerCount;
  const arrayCols = itemsPerContainer;
  const cell = 22;
  const gap = 4;
  const leftPad = 48;
  const topPad = 28;
  const rightPad = 18;
  const bottomPad = 18;
  const gridW = arrayCols * cell + (arrayCols - 1) * gap;
  const gridH = arrayRows * cell + (arrayRows - 1) * gap;
  const vbW = leftPad + gridW + rightPad;
  const vbH = topPad + gridH + bottomPad;

  return (
    <div className="min-w-0 space-y-3">
      {/* Interpretation summary strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 px-3 py-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                kind === 'share' ? 'role-amber' : 'role-slate'
              }`}
            >
              {kind === 'share' ? 'Equal Sharing (Deal)' : 'Equal Grouping (Pack)'}
            </span>
            <span className="tabular-nums text-xs font-extrabold text-[var(--ink)]">
              {showQuotient ? interp.equation : `${interp.product} ÷ ${interp.divisor} = ?`}
            </span>
          </div>
          <p className="text-xs font-semibold text-[var(--ink-muted)]">
            {kind === 'share'
              ? `${interp.product} ${theme.plural} shared into ${containerCount} ${theme.containerPlural} → ${
                  showQuotient ? `${itemsPerContainer}` : '?'
                } in each ${theme.containerSingular}`
              : `${interp.product} ${theme.plural} packed with ${itemsPerContainer} per ${theme.containerSingular} → ${
                  showQuotient ? `${containerCount}` : '?'
                } ${theme.containerPlural}`}
          </p>
        </div>

        {onToggleArrayPreview && (
          <button
            type="button"
            aria-pressed={showArrayPreview}
            onClick={onToggleArrayPreview}
            className={`min-h-[44px] shrink-0 rounded-xl border px-3 py-1 text-xs font-extrabold transition ${
              showArrayPreview
                ? 'border-amber-700 bg-amber-700 text-white shadow-2xs'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
            }`}
          >
            {showArrayPreview ? 'Hide Array' : 'Array Preview'}
          </button>
        )}
      </div>

      {/* Containers grid */}
      <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3">
        {kind === 'share' ? (
          <div className="grid grid-cols-2 gap-2 @min-[640px]:grid-cols-3 @min-[768px]:grid-cols-4">
            {Array.from({ length: containerCount }, (_, idx) => {
              const countHere = getItemsInContainer(idx);
              const tokens = fullTokenPositions.slice(0, countHere);
              const isUnknownEmpty = !showQuotient && countHere === 0;

              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center rounded-2xl border-2 p-2 ${
                    isUnknownEmpty
                      ? 'border-dashed border-indigo-400/80 bg-white'
                      : 'border-amber-400 bg-amber-50/70'
                  }`}
                >
                  <div className="mb-1 flex w-full items-center justify-between gap-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      {theme.containerSingular} {idx + 1}
                    </span>
                    <span
                      className={`tabular-nums rounded-full border px-1.5 py-0.5 text-[10px] font-black ${
                        isUnknownEmpty
                          ? 'border-dashed border-indigo-400 bg-indigo-50 text-indigo-900'
                          : 'role-emerald'
                      }`}
                    >
                      {isUnknownEmpty ? '?' : countHere}
                    </span>
                  </div>

                  <svg viewBox="0 0 96 64" className="h-14 w-full max-w-[110px]" aria-hidden="true">
                    <rect
                      x="2"
                      y="2"
                      width="92"
                      height="60"
                      rx="12"
                      fill={isUnknownEmpty ? '#f8fafc' : '#fffbeb'}
                      stroke={isUnknownEmpty ? '#818cf8' : '#f59e0b'}
                      strokeWidth="1.5"
                      strokeDasharray={isUnknownEmpty ? '4 3' : undefined}
                    />
                    {isUnknownEmpty ? (
                      <text
                        x="48"
                        y="38"
                        textAnchor="middle"
                        fontSize="18"
                        fontWeight="900"
                        fill="#4f46e5"
                      >
                        ?
                      </text>
                    ) : (
                      tokens.map((pt, tIdx) => (
                        <circle
                          key={tIdx}
                          cx={pt.cx}
                          cy={pt.cy}
                          r={pt.r}
                          fill={theme.dotFill}
                          stroke={theme.dotStroke}
                          strokeWidth="1.4"
                        />
                      ))
                    )}
                  </svg>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2 @min-[640px]:grid-cols-3 @min-[768px]:grid-cols-4">
              {Array.from({ length: Math.max(1, displayedContainers) }, (_, idx) => {
                const countHere = getItemsInContainer(idx);
                const tokens = fullTokenPositions.slice(0, countHere);
                return (
                  <div
                    key={idx}
                    className="flex flex-col items-center rounded-2xl border-2 border-slate-400 bg-white p-2 shadow-2xs"
                  >
                    <div className="mb-1 flex w-full items-center justify-between gap-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                        {theme.containerSingular} {idx + 1}
                      </span>
                      <span className="tabular-nums rounded-full border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] font-black text-slate-800">
                        {countHere}
                      </span>
                    </div>

                    <svg viewBox="0 0 96 64" className="h-14 w-full max-w-[110px]" aria-hidden="true">
                      <rect
                        x="2"
                        y="2"
                        width="92"
                        height="60"
                        rx="12"
                        fill="#f8fafc"
                        stroke="#64748b"
                        strokeWidth="1.5"
                      />
                      {tokens.map((pt, tIdx) => (
                        <circle
                          key={tIdx}
                          cx={pt.cx}
                          cy={pt.cy}
                          r={pt.r}
                          fill={theme.dotFill}
                          stroke={theme.dotStroke}
                          strokeWidth="1.4"
                        />
                      ))}
                    </svg>
                  </div>
                );
              })}

              {!showQuotient && displayedContainers < containerCount && (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-400 bg-indigo-50/70 p-2 text-center">
                  <span className="text-lg font-black text-indigo-800">+ ?</span>
                  <span className="tabular-nums text-[11px] font-bold text-indigo-900">
                    More {theme.containerPlural} of {itemsPerContainer}
                  </span>
                  <span className="tabular-nums text-[10px] font-semibold text-indigo-700">
                    ({interp.product - totalShownItems} {theme.plural} left)
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Optional compact array preview */}
      {showArrayPreview && (
        <div className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
              Compact Array Connection
            </span>
            <span className="tabular-nums text-xs font-extrabold text-emerald-950">
              {showQuotient
                ? `${arrayRows} rows × ${arrayCols} cols = ${interp.product}`
                : kind === 'share'
                  ? `${arrayRows} rows × ? cols = ${interp.product}`
                  : `? rows × ${arrayCols} cols = ${interp.product}`}
            </span>
          </div>

          <div className="flex justify-start overflow-x-auto px-1 @min-[640px]:justify-center">
            <svg
              viewBox={`0 0 ${vbW} ${vbH}`}
              className="h-auto w-full min-w-[210px] max-w-[360px] shrink-0"
              role="img"
              aria-label={`Array connection for ${interp.product} divided by ${interp.divisor}`}
            >
              <text
                x={leftPad + gridW / 2}
                y={16}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="#1e293b"
              >
                {showQuotient || kind === 'group' ? `${arrayCols} per row` : '? per row'}
              </text>
              <text
                x={20}
                y={topPad + gridH / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="11"
                fontWeight="800"
                fill="#92400e"
                transform={`rotate(-90 20 ${topPad + gridH / 2})`}
              >
                {showQuotient || kind === 'share' ? `${arrayRows} rows` : '? rows'}
              </text>

              {Array.from({ length: arrayRows }, (_, r) =>
                Array.from({ length: arrayCols }, (_, c) => {
                  const x = leftPad + c * (cell + gap);
                  const y = topPad + r * (cell + gap);
                  const isHidden = !showQuotient && ((kind === 'group' && r > 0) || (kind === 'share' && c > 0));
                  return (
                    <circle
                      key={`${r}-${c}`}
                      cx={x + cell / 2}
                      cy={y + cell / 2}
                      r={cell * 0.36}
                      fill={isHidden ? '#e0e7ff' : theme.dotFill}
                      stroke={isHidden ? '#6366f1' : theme.dotStroke}
                      strokeWidth="1.3"
                      strokeDasharray={isHidden ? '3 2' : undefined}
                      opacity={isHidden ? 0.55 : 1}
                    />
                  );
                })
              )}

              <text
                x={leftPad + gridW / 2}
                y={vbH - 4}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="800"
                fill="#065f46"
              >
                Total = {interp.product} (Quotient = {showQuotient ? quotient : '?'})
              </text>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
