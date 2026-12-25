import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Download, Printer } from 'lucide-react';
import { useClassroom } from '../../context/ClassroomContext.tsx';
import {
  CloudApiError,
  downloadWorksheetPdf,
  isCloudServiceEnabled,
  savePdfBlob,
  type RequestOpts,
} from '../../services/cloudApi.ts';
import { WorksheetPrintLayout } from './WorksheetPrintLayout.tsx';
import {
  buildWorksheetPdfRequest,
  extractStandards,
  extractUnitLabel,
  formatWorksheetPromptForPdf,
  resolveWorksheetGrade,
  selectWorkStyle,
} from './worksheetPdfRequest.ts';
import type { WorksheetSpec } from './types.ts';

export {
  buildWorksheetPdfRequest,
  extractStandards,
  extractUnitLabel,
  formatWorksheetPromptForPdf,
  resolveWorksheetGrade,
  selectWorkStyle,
};

export const PDF_FALLBACK_NOTICE = 'PDF download is unavailable right now — use Print Worksheet instead.';

export interface WorksheetPdfExecutionResult {
  ok: boolean;
  aborted: boolean;
  notice: string | null;
  filename?: string;
}

export function executeWorksheetPrint(
  buildWorksheet: () => WorksheetSpec,
  onSetSheet: (spec: WorksheetSpec) => void
): WorksheetSpec {
  const spec = buildWorksheet();
  onSetSheet(spec);
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print();
  }
  return spec;
}

export async function executeWorksheetPdfDownload(
  buildWorksheet: () => WorksheetSpec,
  opts?: RequestOpts
): Promise<WorksheetPdfExecutionResult> {
  if (!isCloudServiceEnabled()) {
    return {
      ok: false,
      aborted: false,
      notice: PDF_FALLBACK_NOTICE,
    };
  }

  if (opts?.signal?.aborted) {
    return {
      ok: false,
      aborted: true,
      notice: null,
    };
  }

  const spec = buildWorksheet();
  const payload = buildWorksheetPdfRequest(spec);

  try {
    const { blob, filename } = await downloadWorksheetPdf(payload, opts);
    if (opts?.signal?.aborted) {
      return {
        ok: false,
        aborted: true,
        notice: null,
      };
    }
    savePdfBlob(blob, filename);
    return {
      ok: true,
      aborted: false,
      notice: null,
      filename,
    };
  } catch (err) {
    if ((err instanceof CloudApiError && err.code === 'ABORTED') || opts?.signal?.aborted) {
      return {
        ok: false,
        aborted: true,
        notice: null,
      };
    }
    return {
      ok: false,
      aborted: false,
      notice: PDF_FALLBACK_NOTICE,
    };
  }
}

export function useWorksheetPrint(buildWorksheet: () => WorksheetSpec): {
  triggerPrint: () => void;
  triggerDownloadPdf: () => Promise<void>;
  pdfLoading: boolean;
  pdfNotice: string | null;
  printOverlay: ReactNode;
} {
  const [sheet, setSheet] = useState<WorksheetSpec | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const pdfAbortRef = useRef<AbortController | null>(null);
  const printCleanupTimerRef = useRef<number | null>(null);
  const afterPrintHandlerRef = useRef<(() => void) | null>(null);

  const clearPendingPrintCleanup = useCallback(() => {
    if (printCleanupTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(printCleanupTimerRef.current);
      printCleanupTimerRef.current = null;
    }
    if (
      afterPrintHandlerRef.current &&
      typeof window !== 'undefined' &&
      typeof window.removeEventListener === 'function'
    ) {
      window.removeEventListener('afterprint', afterPrintHandlerRef.current);
      afterPrintHandlerRef.current = null;
    }
  }, []);

  const triggerPrint = useCallback(() => {
    clearPendingPrintCleanup();

    let cleared = false;
    const finishPrint = () => {
      if (cleared) return;
      cleared = true;
      clearPendingPrintCleanup();
      setSheet(null);
    };

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      afterPrintHandlerRef.current = finishPrint;
      window.addEventListener('afterprint', finishPrint, { once: true });
    }

    executeWorksheetPrint(buildWorksheet, (nextSheet) => {
      flushSync(() => {
        setSheet(nextSheet);
      });
    });

    if (!cleared && typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
      printCleanupTimerRef.current = window.setTimeout(finishPrint, 300);
    }
  }, [buildWorksheet, clearPendingPrintCleanup]);

  const triggerDownloadPdf = useCallback(async () => {
    if (!isCloudServiceEnabled() || pdfAbortRef.current || pdfLoading) return;

    const controller = new AbortController();
    pdfAbortRef.current = controller;

    setPdfLoading(true);
    setPdfNotice(null);

    try {
      const outcome = await executeWorksheetPdfDownload(buildWorksheet, {
        signal: controller.signal,
      });
      if (controller.signal.aborted || outcome.aborted) return;
      if (!outcome.ok && outcome.notice) {
        setPdfNotice(outcome.notice);
      }
    } finally {
      if (pdfAbortRef.current === controller) {
        setPdfLoading(false);
        pdfAbortRef.current = null;
      }
    }
  }, [buildWorksheet, pdfLoading]);

  useEffect(() => {
    return () => {
      pdfAbortRef.current?.abort();
      pdfAbortRef.current = null;
      clearPendingPrintCleanup();
    };
  }, [clearPendingPrintCleanup]);

  const printOverlay =
    sheet && typeof document !== 'undefined'
      ? createPortal(<WorksheetPrintLayout spec={sheet} />, document.body)
      : null;

  return { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay };
}

export interface WorksheetActionButtonsProps {
  onPrint: () => void;
  onDownloadPdf?: () => void;
  pdfLoading?: boolean;
  pdfNotice?: string | null;
  printLabel?: string;
  className?: string;
  showDownload?: boolean;
  hideNotice?: boolean;
}

export function WorksheetActionButtons({
  onPrint,
  onDownloadPdf,
  pdfLoading = false,
  pdfNotice = null,
  printLabel = 'Print Worksheet',
  className = '',
  showDownload,
  hideNotice = false,
}: WorksheetActionButtonsProps) {
  const { playSound } = useClassroom();
  const canDownload = (showDownload ?? isCloudServiceEnabled()) && Boolean(onDownloadPdf);

  return (
    <>
      <div className={`no-print flex flex-wrap items-center gap-2 ${className}`}>
        {canDownload && (
          <button
            type="button"
            disabled={pdfLoading}
            onClick={() => {
              playSound('click');
              onDownloadPdf?.();
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download
              className={`h-4 w-4 shrink-0 ${pdfLoading ? 'animate-pulse' : ''}`}
              aria-hidden="true"
            />
            <span>{pdfLoading ? 'Creating PDF...' : 'Download PDF'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playSound('click');
            onPrint();
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] shadow-xs transition hover:border-teal-600/50 hover:bg-teal-50/70 hover:text-teal-900"
        >
          <Printer className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
          <span>{printLabel}</span>
        </button>
      </div>

      {!hideNotice && pdfNotice && (
        <div
          role="status"
          className="no-print rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950"
        >
          {pdfNotice}
        </div>
      )}
    </>
  );
}

export interface PrintWorksheetButtonProps {
  buildWorksheet: () => WorksheetSpec;
  label?: string;
  className?: string;
}

export function PrintWorksheetButton({
  buildWorksheet,
  label = 'Print Worksheet',
  className = '',
}: PrintWorksheetButtonProps) {
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } =
    useWorksheetPrint(buildWorksheet);

  return (
    <>
      <WorksheetActionButtons
        onPrint={triggerPrint}
        onDownloadPdf={() => {
          void triggerDownloadPdf();
        }}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
        printLabel={label}
        className={className}
      />
      {printOverlay}
    </>
  );
}
