import { useEffect, useState } from 'react';
import { Bookmark, Check, Link2, X } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { getGradeAccent, getGradeCurriculum, type GradeId } from '../data/curriculum.ts';

interface BookmarkToastProps {
  grade: GradeId;
  shareUrl: string;
  onDismiss: () => void;
}

export function BookmarkToast({ grade, shareUrl, onDismiss }: BookmarkToastProps) {
  const { keypadOpen, playSound } = useClassroom();
  const [copied, setCopied] = useState(false);
  const accent = getGradeAccent(grade);
  const curriculum = getGradeCurriculum(grade);
  const gradeLabel = curriculum?.label ?? accent.label;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      onDismiss();
    }, 14000);
    return () => window.clearTimeout(timeoutId);
  }, [grade, onDismiss]);

  const handleCopyLink = async () => {
    playSound('click');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print fixed left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 rounded-2xl border-2 border-[var(--border-warm)] bg-[#fffdf9] px-3.5 py-3 shadow-xl sm:px-4 ${
        keypadOpen ? 'bottom-[272px] sm:bottom-5' : 'bottom-4 sm:bottom-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:flex-nowrap">
        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:mt-0 ${accent.accentBorder} ${accent.accentBg} ${accent.accentText}`}
            aria-hidden="true"
          >
            <Bookmark className="h-4 w-4" />
          </span>
          <p className="min-w-0 text-xs font-semibold leading-snug text-[var(--ink-muted)] sm:text-[13px]">
            <strong className="font-black text-[var(--ink)]">Bookmark {gradeLabel} Math:</strong>{' '}
            Press{' '}
            <kbd className="rounded border border-[var(--border-warm)] bg-[var(--surface-strip)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--ink)]">
              Ctrl+D
            </kbd>{' '}
            (
            <kbd className="rounded border border-[var(--border-warm)] bg-[var(--surface-strip)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--ink)]">
              ⌘+D
            </kbd>{' '}
            on Mac) to save this page, or copy the link.
          </p>
        </div>

        <div className="flex w-full shrink-0 items-center justify-end gap-1.5 sm:w-auto">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition sm:min-h-[36px] ${
              copied
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                : 'border-teal-600/30 bg-teal-50 text-teal-900 hover:bg-teal-100'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              onDismiss();
            }}
            aria-label="Dismiss bookmark tip"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] transition hover:bg-slate-100 sm:min-h-[36px] sm:min-w-[36px]"
          >
            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
