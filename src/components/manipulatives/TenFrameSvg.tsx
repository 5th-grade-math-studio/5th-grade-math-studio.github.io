import type { ReactElement } from 'react';

export interface TenFrameSvgProps {
  variant?: '5-frame' | '10-frame' | '20-frame';
  countA: number;
  countB?: number;
  hideCount?: boolean;
  interactive?: boolean;
  onToggleSlot?: (slotIndex: number) => void;
  ariaLabel?: string;
  className?: string;
}

function renderSingleFrame(
  frameOffset: number,
  rows: number,
  cols: number,
  countA: number,
  countB: number,
  interactive: boolean,
  onToggleSlot?: (slotIndex: number) => void
): ReactElement {
  const totalSlots = rows * cols;
  return (
    <div
      className={`grid gap-1.5 rounded-2xl border-2 border-slate-700 bg-white p-2 shadow-xs ${
        cols === 5 ? 'grid-cols-5' : 'grid-cols-5'
      }`}
    >
      {Array.from({ length: totalSlots }, (_, localIdx) => {
        const slotIndex = frameOffset + localIdx;
        const isA = slotIndex < countA;
        const isB = !isA && slotIndex < countA + countB;
        const slotStatus = isA ? 'group A counter' : isB ? 'group B counter' : 'empty';

        const counterSvg = (
          <svg viewBox="0 0 44 44" className="h-9 w-9 shrink-0" aria-hidden="true">
            {isA && (
              <g>
                <circle cx="22" cy="22" r="17" fill="#f59e0b" stroke="#78350f" strokeWidth="2.6" />
                <circle cx="22" cy="22" r="5" fill="#fef3c7" stroke="#78350f" strokeWidth="1.4" />
              </g>
            )}
            {isB && (
              <g>
                <circle cx="22" cy="22" r="17" fill="#fff1f2" stroke="#881337" strokeWidth="3.2" />
                <circle
                  cx="22"
                  cy="22"
                  r="13"
                  fill="none"
                  stroke="#9f1239"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
                <path d="M15.5 22h13M22 15.5v13" stroke="#881337" strokeWidth="2.8" strokeLinecap="round" />
              </g>
            )}
            {!isA && !isB && (
              <circle
                cx="22"
                cy="22"
                r="14"
                fill="#ffffff"
                stroke="#94a3b8"
                strokeWidth="1.8"
                strokeDasharray="4 3"
              />
            )}
          </svg>
        );

        if (interactive) {
          return (
            <button
              key={slotIndex}
              type="button"
              onClick={() => onToggleSlot?.(slotIndex)}
              aria-pressed={isA || isB}
              aria-label={`Slot ${slotIndex + 1}: ${slotStatus}`}
              className={`flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border-2 transition focus-visible:ring-2 focus-visible:ring-teal-600 ${
                isA
                  ? 'border-amber-600 bg-amber-50 hover:bg-amber-100'
                  : isB
                    ? 'border-dashed border-rose-600 bg-rose-50 hover:bg-rose-100'
                    : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              {counterSvg}
            </button>
          );
        }

        return (
          <div
            key={slotIndex}
            className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border-2 ${
              isA
                ? 'border-amber-600 bg-amber-50'
                : isB
                  ? 'border-dashed border-rose-600 bg-rose-50'
                  : 'border-slate-300 bg-white'
            }`}
          >
            {counterSvg}
          </div>
        );
      })}
    </div>
  );
}

export function TenFrameSvg({
  variant = '10-frame',
  countA,
  countB = 0,
  hideCount = false,
  interactive = false,
  onToggleSlot,
  ariaLabel,
  className = '',
}: TenFrameSvgProps) {
  const maxSlots = variant === '5-frame' ? 5 : variant === '20-frame' ? 20 : 10;
  const safeA = Math.max(0, Math.min(maxSlots, Math.round(countA)));
  const safeB = Math.max(0, Math.min(maxSlots - safeA, Math.round(countB)));
  const total = safeA + safeB;

  const computedAria =
    ariaLabel ??
    `${variant} showing ${
      hideCount ? 'hidden counter total' : `${safeA} amber${safeB > 0 ? ` and ${safeB} rose` : ''}, total ${total}`
    }`;

  return (
    <div
      className={`inline-flex max-w-full flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {variant === '5-frame' ? '5-Frame' : variant === '20-frame' ? 'Double 10-Frame' : '10-Frame'}
        </span>
        {hideCount ? (
          <span
            aria-label="Unknown counter total"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Total: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            <span>{total}</span>
            {safeB > 0 && (
              <span className="text-[11px] font-bold text-emerald-800">
                ({safeA} + {safeB})
              </span>
            )}
          </span>
        )}
      </div>

      {variant === '5-frame' && renderSingleFrame(0, 1, 5, safeA, safeB, interactive, onToggleSlot)}
      {variant === '10-frame' && renderSingleFrame(0, 2, 5, safeA, safeB, interactive, onToggleSlot)}
      {variant === '20-frame' && (
        <div className="flex flex-col gap-2">
          {renderSingleFrame(0, 2, 5, safeA, safeB, interactive, onToggleSlot)}
          {renderSingleFrame(10, 2, 5, safeA, safeB, interactive, onToggleSlot)}
        </div>
      )}
    </div>
  );
}
