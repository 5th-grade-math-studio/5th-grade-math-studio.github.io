import { useEffect } from 'react';
import { CornerDownLeft, Delete, X } from 'lucide-react';
import { useClassroom, type KeypadKey } from '../context/ClassroomContext.tsx';

const DESKTOP_ROWS: KeypadKey[][] = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['.', '0', 'BACKSPACE'],
];

const MOBILE_KEYS: KeypadKey[] = [
  '1', '2', '3', 'BACKSPACE',
  '4', '5', '6', 'CLEAR',
  '7', '8', '9', '.',
];

export function OnScreenKeypad() {
  const { keypadOpen, closeKeypad, dispatchKeypadKey } = useClassroom();

  useEffect(() => {
    if (!keypadOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeKeypad();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keypadOpen, closeKeypad]);

  if (!keypadOpen) return null;

  return (
    <aside
      aria-label="On-screen number keypad"
      className="no-print fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-t-2 border-[var(--border-warm)] bg-[#fffdf9]/98 px-3 pt-2.5 pb-3 shadow-2xl backdrop-blur-sm sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[236px] sm:rounded-2xl sm:border-2 sm:p-3 sm:shadow-xl"
    >
      <div className="mb-2 flex items-center justify-between px-1 sm:px-0">
        <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
          Touch Keypad
        </span>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={closeKeypad}
          aria-label="Close touch keypad"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Compact 4-column docked layout on mobile phones */}
      <div className="grid grid-cols-4 gap-1.5 sm:hidden">
        {MOBILE_KEYS.map((key) => {
          const isBack = key === 'BACKSPACE';
          const isClear = key === 'CLEAR';
          return (
            <button
              key={`m-${key}`}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => dispatchKeypadKey(key)}
              aria-label={isBack ? 'Backspace' : isClear ? 'Clear' : key === '.' ? 'Decimal point' : `Digit ${key}`}
              className={`tabular-nums flex h-11 items-center justify-center rounded-xl border font-extrabold shadow-[0_2px_0_rgba(30,41,59,0.06)] active:translate-y-[1px] ${
                isClear
                  ? 'border-rose-200 bg-rose-50 text-xs text-rose-800'
                  : 'border-[var(--border-warm)] bg-white text-lg text-[var(--ink)]'
              }`}
            >
              {isBack ? <Delete className="h-4 w-4" /> : isClear ? 'Clear' : key}
            </button>
          );
        })}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => dispatchKeypadKey('0')}
          aria-label="Digit 0"
          className="tabular-nums flex h-11 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-lg font-extrabold text-[var(--ink)] shadow-[0_2px_0_rgba(30,41,59,0.06)] active:translate-y-[1px]"
        >
          0
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => dispatchKeypadKey('ENTER')}
          className="col-span-3 inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-teal-700 text-sm font-extrabold text-white shadow-[0_2px_0_rgba(15,118,110,0.4)] active:translate-y-[1px]"
        >
          <span>Enter</span>
          <CornerDownLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Classic 3-column floating card on tablet/desktop */}
      <div className="hidden sm:block">
        <div className="grid grid-cols-3 gap-1.5">
          {DESKTOP_ROWS.flat().map((key) => {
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
            className="min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 text-xs font-extrabold text-rose-800 transition hover:bg-rose-100"
          >
            Clear
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => dispatchKeypadKey('ENTER')}
            className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 text-sm font-extrabold text-white shadow-[0_2px_0_rgba(15,118,110,0.4)] transition hover:bg-teal-800 active:translate-y-[1px]"
          >
            <span>Enter</span>
            <CornerDownLeft className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
