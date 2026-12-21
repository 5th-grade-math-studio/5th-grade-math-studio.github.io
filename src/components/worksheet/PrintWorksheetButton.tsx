import { useCallback, useState, type ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Printer } from 'lucide-react';
import { useClassroom } from '../../context/ClassroomContext.tsx';
import { WorksheetPrintLayout } from './WorksheetPrintLayout.tsx';
import type { WorksheetSpec } from './types.ts';

export function useWorksheetPrint(buildWorksheet: () => WorksheetSpec): {
  triggerPrint: () => void;
  printOverlay: ReactNode;
} {
  const [sheet, setSheet] = useState<WorksheetSpec | null>(null);

  const triggerPrint = useCallback(() => {
    flushSync(() => {
      setSheet(buildWorksheet());
    });
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }, [buildWorksheet]);

  const printOverlay =
    sheet && typeof document !== 'undefined'
      ? createPortal(<WorksheetPrintLayout spec={sheet} />, document.body)
      : null;

  return { triggerPrint, printOverlay };
}

interface PrintWorksheetButtonProps {
  buildWorksheet: () => WorksheetSpec;
  label?: string;
  className?: string;
}

export function PrintWorksheetButton({
  buildWorksheet,
  label = 'Print Worksheet',
  className = '',
}: PrintWorksheetButtonProps) {
  const { playSound } = useClassroom();
  const { triggerPrint, printOverlay } = useWorksheetPrint(buildWorksheet);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          playSound('click');
          triggerPrint();
        }}
        className={`no-print inline-flex shrink-0 items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] shadow-xs transition hover:border-teal-600/50 hover:bg-teal-50/70 hover:text-teal-900 ${className}`}
      >
        <Printer className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
        <span>{label}</span>
      </button>
      {printOverlay}
    </>
  );
}
