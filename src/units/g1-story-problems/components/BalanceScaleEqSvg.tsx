export interface BalanceScaleEqSvgProps {
  leftText: string;
  rightText: string;
  leftVal: number;
  rightVal: number;
  eqKind: 'true-false' | 'missing-number';
  hideTruth?: boolean;
  hideUnknown?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function BalanceScaleEqSvg({
  leftText,
  rightText,
  leftVal,
  rightVal,
  eqKind,
  hideTruth = false,
  hideUnknown = false,
  ariaLabel,
  className = '',
}: BalanceScaleEqSvgProps) {
  const showTilt = eqKind === 'true-false' && !hideTruth && leftVal !== rightVal;
  const isEqual = leftVal === rightVal;
  const leftHeavier = leftVal > rightVal;

  // Compute beam endpoints cleanly without inline CSS transform styles
  const leftY = showTilt ? (leftHeavier ? 86 : 62) : 74;
  const rightY = showTilt ? (leftHeavier ? 62 : 86) : 74;
  const centerY = 74;

  const fulcrumSymbol =
    eqKind === 'true-false'
      ? hideTruth
        ? '?'
        : isEqual
          ? '='
          : '≠'
      : '=';

  const fulcrumColor =
    eqKind === 'true-false' && hideTruth
      ? '#4338ca'
      : isEqual || eqKind === 'missing-number'
        ? '#047857'
        : '#be123c';

  const computedAria =
    ariaLabel ??
    `Balance scale showing ${leftText} on the left pan and ${rightText} on the right pan${
      hideTruth || hideUnknown ? '' : isEqual ? ', balanced equal' : ', not equal'
    }`;

  return (
    <div
      className={`flex w-full max-w-[480px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role="img"
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Equal-Sign Balance Scale
        </span>
        <span
          className={`inline-flex min-h-[28px] items-center rounded-lg border px-2.5 py-0.5 text-xs font-black ${
            (eqKind === 'true-false' && hideTruth) || hideUnknown
              ? 'border-2 border-dashed border-indigo-500 bg-indigo-50 text-indigo-900'
              : isEqual
                ? 'border-emerald-400 bg-emerald-100 text-emerald-950'
                : 'border-rose-400 bg-rose-100 text-rose-900'
          }`}
        >
          {eqKind === 'true-false'
            ? hideTruth
              ? 'Balanced?'
              : isEqual
                ? 'True (=)'
                : 'False (≠)'
            : hideUnknown
              ? 'Find ?'
              : `Both = ${leftVal}`}
        </span>
      </div>

      <div className="min-w-0 overflow-x-auto px-1">
        <div className="flex justify-start sm:justify-center">
          <svg
            viewBox="0 0 380 176"
            className="h-auto w-full min-w-[290px] max-w-[420px] select-none"
          >
            {/* Base and pillar */}
            <rect x="130" y="152" width="120" height="14" rx="7" fill="#334155" />
            <rect x="183" y="80" width="14" height="74" rx="4" fill="#475569" />

            {/* Tilting / level beam */}
            <line
              x1="68"
              y1={leftY}
              x2="312"
              y2={rightY}
              stroke="#1e293b"
              strokeWidth="6"
              strokeLinecap="round"
            />

            {/* Left pan */}
            <line x1="68" y1={leftY} x2="42" y2={leftY + 26} stroke="#64748b" strokeWidth="2.5" />
            <line x1="68" y1={leftY} x2="94" y2={leftY + 26} stroke="#64748b" strokeWidth="2.5" />
            <rect
              x="16"
              y={leftY + 24}
              width="126"
              height="40"
              rx="10"
              fill="#fef3c7"
              stroke="#d97706"
              strokeWidth="2.5"
              strokeDasharray={leftText.includes('?') ? '5 3' : undefined}
            />
            <text
              x="79"
              y={leftY + 50}
              textAnchor="middle"
              fontSize="17"
              fontWeight="900"
              fill="#78350f"
            >
              {leftText}
            </text>

            {/* Right pan */}
            <line x1="312" y1={rightY} x2="286" y2={rightY + 26} stroke="#64748b" strokeWidth="2.5" />
            <line x1="312" y1={rightY} x2="338" y2={rightY + 26} stroke="#64748b" strokeWidth="2.5" />
            <rect
              x="238"
              y={rightY + 24}
              width="126"
              height="40"
              rx="10"
              fill="#ffe4e6"
              stroke="#e11d48"
              strokeWidth="2.5"
              strokeDasharray={rightText.includes('?') ? '5 3' : undefined}
            />
            <text
              x="301"
              y={rightY + 50}
              textAnchor="middle"
              fontSize="17"
              fontWeight="900"
              fill="#881337"
            >
              {rightText}
            </text>

            {/* Fulcrum badge */}
            <circle
              cx="190"
              cy={centerY}
              r="22"
              fill="#ffffff"
              stroke={fulcrumColor}
              strokeWidth="3.5"
              strokeDasharray={eqKind === 'true-false' && hideTruth ? '5 3' : undefined}
            />
            <text
              x="190"
              y={centerY + 7}
              textAnchor="middle"
              fontSize="21"
              fontWeight="900"
              fill={fulcrumColor}
            >
              {fulcrumSymbol}
            </text>
          </svg>
        </div>
      </div>

      {!hideTruth && !hideUnknown && (
        <div className="flex items-center justify-around text-xs font-extrabold text-slate-700 tabular-nums">
          <span>Left value: {leftVal}</span>
          <span>Right value: {rightVal}</span>
        </div>
      )}
    </div>
  );
}
