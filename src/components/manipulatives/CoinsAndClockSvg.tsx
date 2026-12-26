export type UsCoinKind = 'penny' | 'nickel' | 'dime' | 'quarter';

export interface CoinsTraySvgProps {
  coins: readonly UsCoinKind[];
  hideTotal?: boolean;
  interactive?: boolean;
  onToggleCoin?: (index: number, coin: UsCoinKind) => void;
  onAddCoin?: (coin: UsCoinKind) => void;
  ariaLabel?: string;
  className?: string;
}

const COIN_META: Record<
  UsCoinKind,
  { value: number; short: string; label: string; radius: number; fill: string; stroke: string; text: string }
> = {
  penny: { value: 1, short: '1¢', label: 'Penny', radius: 18, fill: '#f5d0b5', stroke: '#9a3412', text: '#7c2d12' },
  nickel: { value: 5, short: '5¢', label: 'Nickel', radius: 21, fill: '#e2e8f0', stroke: '#334155', text: '#0f172a' },
  dime: { value: 10, short: '10¢', label: 'Dime', radius: 16.5, fill: '#ffffff', stroke: '#1e293b', text: '#0f172a' },
  quarter: { value: 25, short: '25¢', label: 'Quarter', radius: 24.5, fill: '#cbd5e1', stroke: '#0f172a', text: '#0f172a' },
};

const COIN_ORDER: readonly UsCoinKind[] = ['penny', 'nickel', 'dime', 'quarter'];

export function CoinsTraySvg({
  coins,
  hideTotal = false,
  interactive = false,
  onToggleCoin,
  onAddCoin,
  ariaLabel,
  className = '',
}: CoinsTraySvgProps) {
  const totalCents = coins.reduce((sum, coin) => sum + COIN_META[coin].value, 0);

  const computedAria =
    ariaLabel ??
    `Coins tray with ${coins.length} ${coins.length === 1 ? 'coin' : 'coins'}${
      hideTotal ? '' : `, total ${totalCents} cents`
    }`;

  return (
    <div
      className={`flex w-full max-w-[540px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          US Coins Tray
        </span>
        {hideTotal ? (
          <span
            aria-label="Unknown coin total"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Total: ?¢
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            Total: {totalCents}¢
          </span>
        )}
      </div>

      <div className="flex min-h-[76px] flex-wrap items-center gap-2 rounded-xl border border-slate-300 bg-white p-2.5">
        {coins.length === 0 ? (
          <div className="flex w-full items-center justify-center py-2 text-xs font-bold text-slate-600">
            <svg viewBox="0 0 120 36" className="h-8 w-28" aria-hidden="true">
              <rect
                x="4"
                y="4"
                width="112"
                height="28"
                rx="8"
                fill="#f8fafc"
                stroke="#cbd5e1"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
              <text x="60" y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                No coins yet
              </text>
            </svg>
          </div>
        ) : (
          coins.map((coin, idx) => {
            const meta = COIN_META[coin];
            const coinSvg = (
              <svg viewBox="0 0 56 56" className="h-11 w-11 shrink-0" aria-hidden="true">
                <circle
                  cx="28"
                  cy="28"
                  r={meta.radius}
                  fill={meta.fill}
                  stroke={meta.stroke}
                  strokeWidth={coin === 'quarter' ? '2.8' : '2.4'}
                />
                {coin === 'penny' && (
                  <circle
                    cx="28"
                    cy="28"
                    r={meta.radius - 3.5}
                    fill="none"
                    stroke={meta.stroke}
                    strokeWidth="1.2"
                    strokeDasharray="3 2"
                  />
                )}
                {coin === 'nickel' && (
                  <circle
                    cx="28"
                    cy="28"
                    r={meta.radius - 3.5}
                    fill="none"
                    stroke={meta.stroke}
                    strokeWidth="1"
                  />
                )}
                {coin === 'dime' && (
                  <circle
                    cx="28"
                    cy="28"
                    r={meta.radius - 3}
                    fill="none"
                    stroke={meta.stroke}
                    strokeWidth="1.3"
                    strokeDasharray="1.5 2"
                  />
                )}
                {coin === 'quarter' && (
                  <circle
                    cx="28"
                    cy="28"
                    r={meta.radius - 3.8}
                    fill="none"
                    stroke={meta.stroke}
                    strokeWidth="1.3"
                  />
                )}
                <text
                  x="28"
                  y="32"
                  textAnchor="middle"
                  fontSize={coin === 'dime' ? '10' : '11.5'}
                  fontWeight="800"
                  fill={meta.text}
                >
                  {meta.short}
                </text>
              </svg>
            );

            if (interactive) {
              return (
                <button
                  key={`${coin}-${idx}`}
                  type="button"
                  onClick={() => onToggleCoin?.(idx, coin)}
                  aria-label={`${meta.label} (${meta.short}), tap to remove`}
                  className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50/70 p-1 transition hover:border-rose-400 hover:bg-rose-50"
                >
                  {coinSvg}
                </button>
              );
            }

            return (
              <div
                key={`${coin}-${idx}`}
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50/50 p-1"
              >
                {coinSvg}
              </div>
            );
          })
        )}
      </div>

      {interactive && onAddCoin && (
        <div className="flex flex-wrap items-center gap-2">
          {COIN_ORDER.map((coin) => {
            const meta = COIN_META[coin];
            return (
              <button
                key={coin}
                type="button"
                onClick={() => onAddCoin(coin)}
                aria-label={`Add ${meta.label} (${meta.short})`}
                className="inline-flex min-h-[48px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-950 transition hover:bg-amber-100"
              >
                +{meta.label} ({meta.short})
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface AnalogClockK2SvgProps {
  hour: number;
  minute: number;
  precision?: 'hour' | 'half-hour' | '5-min';
  hideDigital?: boolean;
  interactive?: boolean;
  onStepMinutes?: (deltaMinutes: number) => void;
  ariaLabel?: string;
  className?: string;
}

export function AnalogClockK2Svg({
  hour,
  minute,
  precision = '5-min',
  hideDigital = false,
  interactive = false,
  onStepMinutes,
  ariaLabel,
  className = '',
}: AnalogClockK2SvgProps) {
  const safeHour = ((Math.round(hour) - 1 + 12) % 12) + 1;
  const safeMinute = Math.max(0, Math.min(59, Math.round(minute)));
  const digitalText = `${safeHour}:${String(safeMinute).padStart(2, '0')}`;

  const minuteAngle = safeMinute * 6;
  const hourAngle = (safeHour % 12) * 30 + safeMinute * 0.5;
  const stepDelta = precision === 'hour' ? 60 : precision === 'half-hour' ? 30 : 5;

  const computedAria =
    ariaLabel ??
    `Analog clock (${precision} precision)${hideDigital ? ' with hidden digital readout' : ` showing ${digitalText}`}`;

  return (
    <div
      className={`inline-flex w-full max-w-[320px] flex-col items-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={computedAria}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Analog Clock
        </span>
        {hideDigital ? (
          <span
            aria-label="Unknown digital time"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-2.5 py-0.5 text-xs font-black tabular-nums text-indigo-950"
          >
            ?:??
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-indigo-400 bg-indigo-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-indigo-950">
            {digitalText}
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 220 220"
        className="h-44 w-44 select-none"
        aria-hidden={interactive ? true : undefined}
      >
        <circle cx="110" cy="110" r="98" fill="#faf7f2" stroke="#1e293b" strokeWidth="4" />
        <circle cx="110" cy="110" r="91" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

        {/* Minute & 5-minute ticks */}
        {Array.from({ length: 60 }, (_, idx) => {
          const isFive = idx % 5 === 0;
          if (precision === 'hour' && idx !== 0) return null;
          if (precision === 'half-hour' && idx !== 0 && idx !== 30) return null;
          const angle = idx * 6;
          return (
            <line
              key={idx}
              x1="110"
              y1={isFive ? '19' : '22'}
              x2="110"
              y2={isFive ? '28' : '27'}
              stroke={isFive ? '#0f172a' : '#94a3b8'}
              strokeWidth={isFive ? '2.5' : '1.2'}
              transform={`rotate(${angle} 110 110)`}
            />
          );
        })}

        {/* Hour numerals 1..12 with radial clearance from hands and ticks */}
        {Array.from({ length: 12 }, (_, idx) => {
          const num = idx + 1;
          const rad = ((num * 30 - 90) * Math.PI) / 180;
          const x = 110 + Math.cos(rad) * 73;
          const y = 110 + Math.sin(rad) * 73 + 5;
          return (
            <text
              key={num}
              x={x}
              y={y}
              textAnchor="middle"
              fontSize="14"
              fontWeight="800"
              fill="#0f172a"
            >
              {num}
            </text>
          );
        })}

        {/* Hour hand (short, thick, amber) */}
        <line
          x1="110"
          y1="110"
          x2="110"
          y2="70"
          stroke="#b45309"
          strokeWidth="6.5"
          strokeLinecap="round"
          transform={`rotate(${hourAngle} 110 110)`}
        />

        {/* Minute hand (long, thinner, indigo with crisp arrowhead tip inside numeral ring) */}
        <line
          x1="110"
          y1="110"
          x2="110"
          y2="50"
          stroke="#4338ca"
          strokeWidth="3.2"
          strokeLinecap="round"
          transform={`rotate(${minuteAngle} 110 110)`}
        />
        <polygon
          points="110,45 106,54 114,54"
          fill="#4338ca"
          transform={`rotate(${minuteAngle} 110 110)`}
        />

        <circle cx="110" cy="110" r="6" fill="#0f172a" />
      </svg>

      {interactive && onStepMinutes && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onStepMinutes(-stepDelta)}
            aria-label={`−${stepDelta} min — move clock back ${stepDelta} minutes`}
            className="inline-flex min-h-[48px] min-w-[64px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-900 transition hover:bg-slate-100"
          >
            −{stepDelta} min
          </button>
          <button
            type="button"
            onClick={() => onStepMinutes(stepDelta)}
            aria-label={`+${stepDelta} min — move clock forward ${stepDelta} minutes`}
            className="inline-flex min-h-[48px] min-w-[64px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-950 transition hover:bg-indigo-100"
          >
            +{stepDelta} min
          </button>
        </div>
      )}
    </div>
  );
}

export type CoinsAndClockSvgProps =
  | ({ kind: 'coins' } & CoinsTraySvgProps)
  | ({ kind: 'clock' } & AnalogClockK2SvgProps);

export function CoinsAndClockSvg(props: CoinsAndClockSvgProps) {
  if (props.kind === 'coins') {
    const { kind: _kind, ...rest } = props;
    return <CoinsTraySvg {...rest} />;
  }
  const { kind: _kind, ...rest } = props;
  return <AnalogClockK2Svg {...rest} />;
}
