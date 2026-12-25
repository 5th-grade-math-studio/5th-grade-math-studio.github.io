import type { BillKind } from '../../../math/g2GeometryTimeMoney.ts';

interface DollarBillsTrayProps {
  bills: readonly BillKind[];
  hideTotal?: boolean;
  interactive?: boolean;
  onRemoveBill?: (index: number) => void;
  onAddBill?: (bill: BillKind) => void;
  className?: string;
}

const BILL_OPTIONS: readonly BillKind[] = [1, 5, 10, 20];

export function DollarBillsTray({
  bills,
  hideTotal = false,
  interactive = false,
  onRemoveBill,
  onAddBill,
  className = '',
}: DollarBillsTrayProps) {
  const billTotal = bills.reduce((sum, b) => sum + b, 0);

  return (
    <div
      className={`flex w-full max-w-[540px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3 ${className}`}
      role={interactive ? 'group' : 'img'}
      aria-label={`Dollar bills tray with ${bills.length} ${bills.length === 1 ? 'bill' : 'bills'}${
        hideTotal ? '' : `, total $${billTotal}`
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          US Dollar Bills
        </span>
        {hideTotal ? (
          <span
            aria-label="Unknown bills total"
            className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
          >
            Bills: $?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            Bills: ${billTotal}
          </span>
        )}
      </div>

      <div className="flex min-h-[60px] flex-wrap items-center gap-2 rounded-xl border border-slate-300 bg-white p-2.5">
        {bills.length === 0 ? (
          <span className="text-xs font-bold text-slate-500">No dollar bills yet</span>
        ) : (
          bills.map((bill, idx) => {
            const billSvg = (
              <svg viewBox="0 0 84 42" className="h-9 w-18 shrink-0" aria-hidden="true">
                <rect x="2" y="2" width="80" height="38" rx="6" fill="#d1fae5" stroke="#047857" strokeWidth="2.2" />
                <rect
                  x="6"
                  y="6"
                  width="72"
                  height="30"
                  rx="4"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <text x="42" y="26" textAnchor="middle" fontSize="15" fontWeight="900" fill="#065f46">
                  ${bill}
                </text>
              </svg>
            );

            if (interactive && onRemoveBill) {
              return (
                <button
                  key={`${bill}-${idx}`}
                  type="button"
                  onClick={() => onRemoveBill(idx)}
                  aria-label={`$${bill} bill, tap to remove`}
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50/60 p-1 transition hover:border-rose-400 hover:bg-rose-50"
                >
                  {billSvg}
                </button>
              );
            }

            return (
              <div
                key={`${bill}-${idx}`}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50/40 p-1"
              >
                {billSvg}
              </div>
            );
          })
        )}
      </div>

      {interactive && onAddBill && (
        <div className="flex flex-wrap items-center gap-2">
          {BILL_OPTIONS.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => onAddBill(b)}
              aria-label={`Add $${b} bill`}
              className="inline-flex min-h-[48px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-emerald-500 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-950 transition hover:bg-emerald-100"
            >
              +${b}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
