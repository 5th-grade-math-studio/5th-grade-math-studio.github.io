import { CornerDownLeft, Delete, X } from 'lucide-react';
import { useClassroom, type KeypadKey } from '../context/ClassroomContext.tsx';

const DIGIT_ROWS: KeypadKey[][] = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['.', '0', 'BACKSPACE'],
];

export function OnScreenKeypad() {
  const { keypadOpen, closeKeypad, dispatchKeypadKey } = useClassroom();

  if (!keypadOpen) return null;

  return (
    <aside
      aria-label="On-screen number keypad"
      className="fixed right-3 bottom-3 z-40 w-[236px] rounded-2xl border-2 border-[var(--border-warm)] bg-[#fffdf9]/98 p-3 shadow-xl backdrop-blur-sm sm:right-5 sm:bottom-5"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
          Touch Keypad
        </span>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={closeKeypad}
          aria-label="Close touch keypad"
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {DIGIT_ROWS.flat().map((key) => {
          const isBackspace = key === 'BACKSPACE';
          return (
            <button
              key={key}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => dispatchKeypadKey(key)}
              aria-label={isBackspace ? 'Backspace' : key === '.' ? 'Decimal point' : `Digit ${key}`}
              className="tabular-nums flex h-11 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-lg font-extrabold text-[var(--ink)] shadow-[0_2px_0_rgba(30,41,59,0.06)] transition active:translate-y-[1px] hover:border-teal-600/40 hover:bg-teal-50"
            >
              {isBackspace ? <Delete className="h-4 w-4" /> : key}
            </button>
          );
        })}
      </div>

      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => dispatchKeypadKey('CLEAR')}
          className="h-10 rounded-xl border border-rose-200 bg-rose-50 text-xs font-extrabold text-rose-800 transition hover:bg-rose-100"
        >
          Clear
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => dispatchKeypadKey('ENTER')}
          className="col-span-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-teal-700 text-sm font-extrabold text-white shadow-[0_2px_0_rgba(15,118,110,0.4)] transition hover:bg-teal-800 active:translate-y-[1px]"
        >
          <span>Enter</span>
          <CornerDownLeft className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
