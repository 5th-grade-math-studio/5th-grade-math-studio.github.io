import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Link2, QrCode, X } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { generateQrMatrix } from '../utils/qrCode.ts';

export interface QrShareModalProps {
  open: boolean;
  url: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

function useOptionalPlaySound() {
  try {
    return useClassroom().playSound;
  } catch {
    return () => {};
  }
}

export function QrShareModal({
  open,
  url,
  title,
  subtitle,
  onClose,
}: QrShareModalProps) {
  const playSound = useOptionalPlaySound();
  const [copied, setCopied] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    setCopied(false);
    if (copyTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [open, url]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!open || typeof document === 'undefined' || typeof window === 'undefined') return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.documentElement.classList.add('modal-open');

    const focusTarget = closeButtonRef.current ?? dialogRef.current;
    if (focusTarget) {
      focusTarget.focus();
    }

    const getFocusableElements = (): HTMLElement[] => {
      const dialog = dialogRef.current;
      if (!dialog) return [];
      const candidates = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      return Array.from(candidates).filter((el) => {
        if (el === document.activeElement) return true;
        if (el.closest('[hidden]')) return false;
        if (typeof window.getComputedStyle === 'function') {
          const cs = window.getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        }
        return true;
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = getFocusableElements();
      if (focusables.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('modal-open');
      window.removeEventListener('keydown', onKeyDown);
      const opener = previousFocusRef.current;
      previousFocusRef.current = null;
      if (opener && opener.isConnected) {
        opener.focus();
      }
    };
  }, [open]);

  const qrResult = useMemo(() => {
    if (!open) return { matrix: null, error: null as string | null };
    try {
      return { matrix: generateQrMatrix(url), error: null as string | null };
    } catch (err) {
      return {
        matrix: null,
        error: err instanceof Error ? err.message : 'Unable to generate QR code for this link.',
      };
    }
  }, [open, url]);

  const handleCopyLink = async () => {
    playSound('click');
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (typeof document !== 'undefined') {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      if (typeof window !== 'undefined') {
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      setCopied(false);
    }
  };

  if (!open) return null;

  const qr = qrResult.matrix;

  const modalOverlay = (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/55 p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xs sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-share-modal-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-warm)] bg-[#fffdf9] shadow-2xl focus:outline-none sm:max-h-[90dvh] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-[var(--border-warm)] bg-white px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold leading-none text-emerald-900 sm:text-xs">
              <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Zero-Data · Scan to Open Activity</span>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => {
                playSound('click');
                onClose();
              }}
              aria-label="Close QR code dialog"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <h2
            id="qr-share-modal-title"
            className="mt-1.5 text-lg font-black leading-snug text-[var(--ink)] sm:text-xl"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs font-semibold text-[var(--ink-muted)] sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>

        {/* Body */}
        <div
          tabIndex={0}
          aria-label="QR code sharing details"
          className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/50 focus-visible:ring-inset sm:p-5"
        >
          <div className="flex flex-col items-center">
            {qr ? (
              <div className="rounded-2xl border-2 border-slate-900 bg-white p-3 shadow-xs">
                <svg
                  viewBox={`0 0 ${qr.svgViewBoxSize} ${qr.svgViewBoxSize}`}
                  role="img"
                  aria-label={`QR code for ${title}`}
                  shapeRendering="crispEdges"
                  className="h-56 w-56 sm:h-64 sm:w-64"
                >
                  <rect
                    x={0}
                    y={0}
                    width={qr.svgViewBoxSize}
                    height={qr.svgViewBoxSize}
                    fill="#FFFFFF"
                  />
                  <path d={qr.pathData} fill="#0F172A" />
                </svg>
              </div>
            ) : (
              <div
                role="alert"
                className="w-full rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-4 text-center text-xs font-bold text-rose-900 sm:text-sm"
              >
                Unable to generate a QR code for this link
                {qrResult.error ? ` (${qrResult.error})` : ''}. You can still copy the link below.
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2">
            <div className="text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
              Stateless Share Link
            </div>
            <p
              tabIndex={0}
              aria-label="Stateless share link URL"
              className="mt-0.5 max-h-20 overflow-y-auto break-all font-mono text-[11px] font-semibold text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/50 focus-visible:ring-inset"
            >
              {url}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold transition ${
              copied
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-teal-700 text-white shadow-xs hover:bg-teal-800'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalOverlay, document.body) : modalOverlay;
}
