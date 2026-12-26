export interface BaseTenBlocksSvgProps {
  hundreds?: number;
  tens: number;
  ones: number;
  showRegroupCue?: boolean;
  regroupDirection?: 'bundle' | 'unbundle';
  hideTotal?: boolean;
  interactive?: boolean;
  onBundleTen?: () => void;
  onUnbundleTen?: () => void;
  ariaLabel?: string;
  className?: string;
}

export function BaseTenBlocksSvg({
  hundreds = 0,
  tens,
  ones,
  showRegroupCue = false,
  regroupDirection,
  hideTotal = false,
  interactive = false,
  onBundleTen,
  onUnbundleTen,
  ariaLabel,
  className = '',
}: BaseTenBlocksSvgProps) {
  const safeH = Math.max(0, Math.min(10, Math.round(hundreds)));
  const safeT = Math.max(0, Math.min(19, Math.round(tens)));
  const safeO = Math.max(0, Math.min(19, Math.round(ones)));
  const total = safeH * 100 + safeT * 10 + safeO;
  const canBundle = safeO >= 10;
  const canUnbundle = safeT >= 1;
  const isUnbundleCue = showRegroupCue && regroupDirection === 'unbundle';
  const hCols = safeH > 9 ? 5 : 3;
  const hXStep = safeH > 9 ? 22 : 36;
  const hYStep = safeH > 9 ? 32 : 23;
  const hFlatW = safeH > 9 ? 19 : 30;
  const hFlatH = safeH > 9 ? 24 : 20;

  const computedAria =
    ariaLabel ??
    `Base-ten blocks: ${safeH} ${safeH === 1 ? 'hundred' : 'hundreds'}, ${safeT} ${
      safeT === 1 ? 'ten' : 'tens'
    }, ${safeO} ${safeO === 1 ? 'one' : 'ones'}${hideTotal ? '' : `, total ${total}`}`;

  return (
    <div
      className={`flex w-full max-w-[560px] flex-col gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Base-Ten Blocks
        </span>
        {hideTotal ? (
          <span
            aria-label="Unknown base-ten total"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Total: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            Total: {total}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {/* Hundreds column */}
        <div className="flex flex-col gap-1.5 rounded-xl border border-slate-300 bg-white p-2">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-800">
            <span>Hundreds</span>
            <span className="tabular-nums">{safeH}</span>
          </div>
          <svg viewBox="0 0 120 76" className="h-16 w-full" aria-hidden="true">
            {safeH === 0 ? (
              <rect
                x="14"
                y="10"
                width="92"
                height="56"
                rx="8"
                fill="#f8fafc"
                stroke="#cbd5e1"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
            ) : (
              Array.from({ length: safeH }, (_, i) => {
                const col = i % hCols;
                const row = Math.floor(i / hCols);
                const x = 6 + col * hXStep;
                const y = 4 + row * hYStep;
                return (
                  <g key={i}>
                    <rect
                      x={x}
                      y={y}
                      width={hFlatW}
                      height={hFlatH}
                      rx="3"
                      fill="#eef2f6"
                      stroke="#1e293b"
                      strokeWidth="1.6"
                    />
                    <line
                      x1={x + hFlatW / 3}
                      y1={y}
                      x2={x + hFlatW / 3}
                      y2={y + hFlatH}
                      stroke="#475569"
                      strokeWidth="0.9"
                    />
                    <line
                      x1={x + (hFlatW * 2) / 3}
                      y1={y}
                      x2={x + (hFlatW * 2) / 3}
                      y2={y + hFlatH}
                      stroke="#475569"
                      strokeWidth="0.9"
                    />
                    <line
                      x1={x}
                      y1={y + hFlatH / 2}
                      x2={x + hFlatW}
                      y2={y + hFlatH / 2}
                      stroke="#475569"
                      strokeWidth="0.9"
                    />
                  </g>
                );
              })
            )}
          </svg>
        </div>

        {/* Tens column */}
        <div
          className={`flex flex-col gap-1.5 rounded-xl border p-2 ${
            showRegroupCue && (isUnbundleCue || canUnbundle)
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-amber-400 bg-white'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-extrabold text-amber-950">
            <span>Tens</span>
            <span className="tabular-nums">{safeT}</span>
          </div>
          <svg viewBox="0 0 120 76" className="h-16 w-full" aria-hidden="true">
            {safeT === 0 ? (
              <rect
                x="14"
                y="10"
                width="92"
                height="56"
                rx="8"
                fill="#fffbeb"
                stroke="#f59e0b"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
            ) : (
              Array.from({ length: safeT }, (_, i) => {
                const col = i % 10;
                const row = Math.floor(i / 10);
                const x = 6 + col * 11;
                const y = 4 + row * 35;
                return (
                  <g key={i}>
                    <rect
                      x={x}
                      y={y}
                      width="8"
                      height="31"
                      rx="2"
                      fill="#f59e0b"
                      stroke="#78350f"
                      strokeWidth="1.4"
                    />
                    <line x1={x + 1} y1={y + 10} x2={x + 7} y2={y + 10} stroke="#78350f" strokeWidth="0.7" />
                    <line x1={x + 1} y1={y + 21} x2={x + 7} y2={y + 21} stroke="#78350f" strokeWidth="0.7" />
                  </g>
                );
              })
            )}
          </svg>
        </div>

        {/* Ones column */}
        <div
          className={`flex flex-col gap-1.5 rounded-xl border p-2 ${
            showRegroupCue && canBundle
              ? 'border-dashed border-indigo-500 bg-indigo-50/70'
              : 'border-emerald-400 bg-white'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-extrabold text-emerald-950">
            <span>Ones</span>
            <span className="tabular-nums">{safeO}</span>
          </div>
          <svg viewBox="0 0 120 76" className="h-16 w-full" aria-hidden="true">
            {safeO === 0 ? (
              <rect
                x="14"
                y="10"
                width="92"
                height="56"
                rx="8"
                fill="#ecfdf5"
                stroke="#10b981"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
            ) : (
              <>
                {showRegroupCue && canBundle && (
                  <rect
                    x="3"
                    y="1"
                    width="112"
                    height="38"
                    rx="5"
                    fill="#eef2ff"
                    stroke="#312e81"
                    strokeWidth="1.4"
                    strokeDasharray="4 2.5"
                  />
                )}
                {Array.from({ length: safeO }, (_, i) => {
                  const col = i % 5;
                  const row = Math.floor(i / 5);
                  const x = 8 + col * 21;
                  const y = 4 + row * 18;
                  const inBundle =
                    showRegroupCue &&
                    canBundle &&
                    (isUnbundleCue ? i >= safeO - 10 : i < 10);
                  return (
                    <g key={i}>
                      <rect
                        x={x}
                        y={y}
                        width="15"
                        height="14"
                        rx="3"
                        fill={inBundle ? '#6366f1' : '#ffffff'}
                        stroke={inBundle ? '#312e81' : '#065f46'}
                        strokeWidth={inBundle ? '1.6' : '2'}
                      />
                      {inBundle ? (
                        <circle cx={x + 7.5} cy={y + 7} r="2.6" fill="#eef2ff" />
                      ) : (
                        <rect x={x + 4} y={y + 3.5} width="7" height="7" rx="1" fill="#10b981" />
                      )}
                    </g>
                  );
                })}
              </>
            )}
          </svg>
        </div>
      </div>

      {showRegroupCue && (canBundle || canUnbundle) && (
        <div className="rounded-xl border border-dashed border-indigo-400 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-950">
          {isUnbundleCue
            ? '1 ten unbundled into 10 ones!'
            : canBundle
              ? '10 ones can bundle into 1 ten!'
              : '1 ten can unbundle into 10 ones!'}
        </div>
      )}

      {interactive && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBundleTen}
            disabled={!canBundle}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border border-indigo-500 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-950 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Bundle 10 Ones → 1 Ten
          </button>
          <button
            type="button"
            onClick={onUnbundleTen}
            disabled={!canUnbundle}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-500 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Unbundle 1 Ten → 10 Ones
          </button>
        </div>
      )}
    </div>
  );
}
