export type NumberBondSlot = 'whole' | 'partA' | 'partB';

export interface NumberBondSvgProps {
  whole: number | null;
  partA: number | null;
  partB: number | null;
  unknownSlot?: NumberBondSlot | null;
  orientation?: 'top-down' | 'left-right';
  interactive?: boolean;
  onSelectSlot?: (slot: NumberBondSlot) => void;
  ariaLabel?: string;
  className?: string;
}

interface SlotStyle {
  fill: string;
  stroke: string;
  text: string;
  btnCls: string;
  dashedBtnCls: string;
  roleLabel: string;
}

const SLOT_STYLES: Record<NumberBondSlot, SlotStyle> = {
  whole: {
    fill: '#eef2f6',
    stroke: '#334155',
    text: '#0f172a',
    btnCls: 'border-slate-500 bg-slate-100 text-slate-900 hover:bg-slate-200',
    dashedBtnCls: 'border-dashed border-slate-500 bg-slate-50 text-slate-900 hover:bg-slate-100',
    roleLabel: 'Whole',
  },
  partA: {
    fill: '#fef3c7',
    stroke: '#b45309',
    text: '#78350f',
    btnCls: 'border-amber-500 bg-amber-100 text-amber-950 hover:bg-amber-200',
    dashedBtnCls: 'border-dashed border-amber-500 bg-amber-50 text-amber-950 hover:bg-amber-100',
    roleLabel: 'Part 1',
  },
  partB: {
    fill: '#e0e7ff',
    stroke: '#4338ca',
    text: '#312e81',
    btnCls: 'border-indigo-500 bg-indigo-100 text-indigo-950 hover:bg-indigo-200',
    dashedBtnCls: 'border-dashed border-indigo-500 bg-indigo-50 text-indigo-950 hover:bg-indigo-100',
    roleLabel: 'Part 2',
  },
};

export function NumberBondSvg({
  whole,
  partA,
  partB,
  unknownSlot = null,
  orientation = 'top-down',
  interactive = false,
  onSelectSlot,
  ariaLabel,
  className = '',
}: NumberBondSvgProps) {
  const isUnknown = (slot: NumberBondSlot, val: number | null) =>
    unknownSlot === slot || val === null;

  const displayVal = (slot: NumberBondSlot, val: number | null) =>
    isUnknown(slot, val) ? '?' : String(val);

  const coords =
    orientation === 'left-right'
      ? {
          vbW: 280,
          vbH: 180,
          whole: { x: 64, y: 90, r: 34 },
          partA: { x: 210, y: 46, r: 30 },
          partB: { x: 210, y: 134, r: 30 },
        }
      : {
          vbW: 260,
          vbH: 190,
          whole: { x: 130, y: 44, r: 34 },
          partA: { x: 64, y: 142, r: 30 },
          partB: { x: 196, y: 142, r: 30 },
        };

  const slots: Array<{ slot: NumberBondSlot; val: number | null; cx: number; cy: number; r: number }> = [
    { slot: 'whole', val: whole, cx: coords.whole.x, cy: coords.whole.y, r: coords.whole.r },
    { slot: 'partA', val: partA, cx: coords.partA.x, cy: coords.partA.y, r: coords.partA.r },
    { slot: 'partB', val: partB, cx: coords.partB.x, cy: coords.partB.y, r: coords.partB.r },
  ];

  const computedAria =
    ariaLabel ??
    `Number bond: whole ${displayVal('whole', whole)}, part 1 ${displayVal('partA', partA)}, part 2 ${displayVal('partB', partB)}`;

  return (
    <div
      className={`inline-flex w-full max-w-[340px] flex-col items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <svg
        viewBox={`0 0 ${coords.vbW} ${coords.vbH}`}
        className="h-auto w-full max-w-[280px] select-none"
        aria-hidden={interactive ? true : undefined}
      >
        <line
          x1={coords.whole.x}
          y1={coords.whole.y}
          x2={coords.partA.x}
          y2={coords.partA.y}
          stroke="#475569"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <line
          x1={coords.whole.x}
          y1={coords.whole.y}
          x2={coords.partB.x}
          y2={coords.partB.y}
          stroke="#475569"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {slots.map(({ slot, val, cx, cy, r }) => {
          const st = SLOT_STYLES[slot];
          const unknown = isUnknown(slot, val);
          return (
            <g key={slot}>
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={st.fill}
                stroke={st.stroke}
                strokeWidth="3"
                strokeDasharray={unknown ? '6 4' : undefined}
              />
              <text
                x={cx}
                y={cy + 6}
                textAnchor="middle"
                fontSize="20"
                fontWeight="800"
                fill={st.text}
              >
                {displayVal(slot, val)}
              </text>
            </g>
          );
        })}
      </svg>

      {interactive && (
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {slots.map(({ slot, val }) => {
            const st = SLOT_STYLES[slot];
            const unknown = isUnknown(slot, val);
            return (
              <button
                key={slot}
                type="button"
                onClick={() => onSelectSlot?.(slot)}
                aria-label={`${st.roleLabel}: ${unknown ? 'unknown' : val}`}
                className={`inline-flex min-h-[48px] min-w-[78px] cursor-pointer items-center justify-center gap-1 rounded-xl border-2 px-3 py-1.5 text-sm font-extrabold tabular-nums transition ${
                  unknown ? st.dashedBtnCls : st.btnCls
                }`}
              >
                <span>{st.roleLabel}:</span>
                <span>{displayVal(slot, val)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
