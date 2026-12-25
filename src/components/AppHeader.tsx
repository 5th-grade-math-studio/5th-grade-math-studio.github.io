import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  AudioLines,
  BookOpenText,
  Check,
  Keyboard,
  Link2,
  Monitor,
  PenLine,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { QrShareModal } from './QrShareModal.tsx';

interface AppHeaderProps {
  title: string;
  subtitle: string;
  showBack?: boolean;
  onBack?: () => void;
  onHome?: () => void;
  backLabel?: string;
  shareUrl: string;
  onOpenGlossary?: () => void;
}

export function AppHeader({
  title,
  subtitle,
  showBack,
  onBack,
  onHome,
  backLabel,
  shareUrl,
  onOpenGlossary,
}: AppHeaderProps) {
  const {
    classDisplay,
    toggleClassDisplay,
    soundEnabled,
    toggleSound,
    readAloudEnabled,
    toggleReadAloud,
    keypadOpen,
    toggleKeypad,
    scratchPadOpen,
    effectiveScratchPadPolicy,
    toggleScratchPad,
    playSound,
  } = useClassroom();
  const headerRef = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const scratchPadAllowed = effectiveScratchPadPolicy !== 'off';
  const mobileTrayCount = 5 + (scratchPadAllowed ? 1 : 0) + (onOpenGlossary ? 1 : 0);
  const qrSpansTwoCols = mobileTrayCount % 2 === 1;
  const isFocusScratchOpen = effectiveScratchPadPolicy === 'focus' && scratchPadOpen;
  const hasActiveMobileTool =
    classDisplay || readAloudEnabled || keypadOpen || (scratchPadAllowed && scratchPadOpen);
  const expandLabelClass = 'hidden 2xl:inline';
  const desktopNavClass = classDisplay
    ? 'no-print hidden min-w-0 items-center gap-[3px] md:flex md:max-w-[58%] md:flex-wrap md:justify-end lg:max-w-none lg:flex-nowrap 2xl:gap-1.5'
    : 'no-print hidden min-w-0 items-center gap-1 md:flex md:max-w-[58%] md:flex-wrap md:justify-end lg:max-w-none lg:flex-nowrap xl:gap-1.5';
  const desktopBtnBase = classDisplay
    ? 'inline-flex min-h-[38px] items-center justify-center gap-[3px] whitespace-nowrap rounded-full border px-[5px] py-1 text-[11px] font-bold transition 2xl:gap-1.5 2xl:px-3 2xl:py-1.5 2xl:text-xs'
    : 'inline-flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[11px] font-bold transition xl:gap-1.5 xl:px-2.5 xl:py-1.5 xl:text-xs 2xl:px-3';
  const desktopIconClass = classDisplay
    ? 'h-[13px] w-[13px] shrink-0 2xl:h-3.5 2xl:w-3.5'
    : 'h-3.5 w-3.5 shrink-0';
  const headerInnerClass = classDisplay
    ? 'mx-auto flex max-w-6xl items-center justify-between gap-2 px-2.5 py-2 sm:px-3 sm:py-2.5 xl:max-w-[78rem] 2xl:max-w-[84rem] 2xl:px-5'
    : 'mx-auto flex max-w-6xl items-center justify-between gap-2 px-2.5 py-2 sm:px-5 sm:py-2.5 xl:max-w-[78rem] 2xl:max-w-[84rem]';
  const headerLogoClass = classDisplay
    ? 'flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-sm 2xl:h-10 2xl:w-10'
    : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-sm xl:h-10 xl:w-10';

  useLayoutEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const updateHeaderBottom = () => {
      const headerEl = headerRef.current;
      if (!headerEl) return;
      const rect = headerEl.getBoundingClientRect();
      document.documentElement.style.setProperty('--app-header-bottom', `${Math.ceil(rect.bottom)}px`);
    };
    updateHeaderBottom();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && headerRef.current) {
      observer = new ResizeObserver(updateHeaderBottom);
      observer.observe(headerRef.current);
    }
    window.addEventListener('resize', updateHeaderBottom);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateHeaderBottom);
    };
  }, [classDisplay, mobileToolsOpen, showBack]);

  useEffect(() => {
    if (!mobileToolsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileToolsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileToolsOpen]);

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
    <header ref={headerRef} className="sticky top-0 z-30 border-b border-[var(--border-warm)] bg-[#fffdf9]/95 backdrop-blur-sm">
      <div className={headerInnerClass}>
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          {showBack && onBack && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              aria-label={backLabel ?? 'Back'}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] transition hover:border-teal-600/40 hover:bg-teal-50 hover:text-teal-800 md:min-h-[38px] md:min-w-[38px]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const homeAction = onHome ?? onBack;
              if (homeAction) {
                playSound('click');
                homeAction();
              }
            }}
            className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left"
          >
            <span
              className={headerLogoClass}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.95" />
                <rect x="13" y="3" width="8" height="8" rx="2" fill="#D1FAE5" />
                <rect x="3" y="13" width="8" height="8" rx="2" fill="#FEF3C7" />
                <rect x="13" y="13" width="8" height="8" rx="2" fill="#E0E7FF" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-sm font-extrabold leading-tight tracking-tight text-[var(--ink)] sm:text-base xl:text-lg">
                {title}
              </span>
              <span className="hidden flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium leading-snug text-[var(--ink-soft)] sm:flex xl:text-xs">
                <span className="break-words">{subtitle}</span>
                {!showBack && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    <ShieldCheck className="h-3 w-3" />
                    No data saved
                  </span>
                )}
              </span>
            </span>
          </button>
        </div>

        {/* Mobile compact actions (< md) so page title stays readable */}
        <div className="no-print flex shrink-0 items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            aria-label="Copy stateless link to this lesson"
            className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border transition ${
              copied
                ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            {copied ? <Check className="h-4 w-4 shrink-0" /> : <Link2 className="h-4 w-4 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setMobileToolsOpen((prev) => !prev);
            }}
            aria-expanded={mobileToolsOpen}
            aria-label="Toggle classroom controls"
            className={`relative inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border transition ${
              mobileToolsOpen
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            {mobileToolsOpen ? <X className="h-4 w-4 shrink-0" /> : <SlidersHorizontal className="h-4 w-4 shrink-0" />}
            {!mobileToolsOpen && hasActiveMobileTool && (
              <span
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-teal-600 ring-2 ring-white"
                aria-hidden="true"
              />
            )}
          </button>
        </div>

        {/* Desktop / Chromebook toolbar (md+) */}
        <nav
          aria-label="Classroom controls"
          className={desktopNavClass}
        >
          <button
            type="button"
            onClick={() => {
              playSound('click');
              toggleClassDisplay();
            }}
            aria-pressed={classDisplay}
            aria-label={classDisplay ? 'Class Display Mode On — click to turn off' : 'Class Display Mode Off — click to enlarge for projector'}
            className={`${desktopBtnBase} ${
              classDisplay
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            <Monitor className={desktopIconClass} />
            <span>
              Class<span className={expandLabelClass}> Display</span>
            </span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Sound On — click to mute' : 'Sound Muted — click to enable'}
            className={`${desktopBtnBase} ${
              soundEnabled
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)] hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className={desktopIconClass} />
            ) : (
              <VolumeX className={desktopIconClass} />
            )}
            {soundEnabled ? (
              <span>
                Sound<span className={expandLabelClass}> On</span>
              </span>
            ) : (
              <span>Muted</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              toggleReadAloud();
            }}
            aria-pressed={readAloudEnabled}
            aria-label={
              readAloudEnabled
                ? 'Read Aloud On — click to turn off'
                : 'Read Aloud Off — click to read prompts and feedback aloud'
            }
            className={`${desktopBtnBase} ${
              readAloudEnabled
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            <AudioLines className={desktopIconClass} />
            <span>
              Read<span className={expandLabelClass}> Aloud</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              toggleKeypad();
            }}
            aria-pressed={keypadOpen}
            aria-label="Toggle on-screen keypad"
            className={`${desktopBtnBase} ${
              keypadOpen
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400 hover:bg-indigo-50/70'
            }`}
          >
            <Keyboard className={desktopIconClass} />
            <span>Keypad</span>
          </button>

          {onOpenGlossary && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onOpenGlossary();
              }}
              aria-label="Open bilingual math vocabulary glossary"
              className={`${desktopBtnBase} border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70 hover:text-teal-900`}
            >
              <BookOpenText className={desktopIconClass} />
              <span>Glossary</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            aria-label="Copy stateless link to this lesson"
            className={`${desktopBtnBase} ${
              copied
                ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            {copied ? (
              <>
                <Check className={desktopIconClass} />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Link2 className={desktopIconClass} />
                <span>
                  Copy<span className={expandLabelClass}> Link</span>
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setQrOpen(true);
            }}
            aria-label="Show QR code for this lesson"
            className={`${desktopBtnBase} border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70 hover:text-teal-900`}
          >
            <QrCode className={desktopIconClass} />
            <span>
              QR<span className={expandLabelClass}> Code</span>
            </span>
          </button>

          {scratchPadAllowed && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                toggleScratchPad();
              }}
              aria-pressed={scratchPadOpen}
              aria-label={
                isFocusScratchOpen
                  ? 'Scratch Pad Open (Focus Mode) — click to hide and clear'
                  : scratchPadOpen
                    ? 'Scratch Pad Open — click to hide'
                    : 'Scratch Pad Closed — click to open'
              }
              className={`${desktopBtnBase} ${
                scratchPadOpen
                  ? 'border-amber-700 bg-amber-700 text-white shadow-sm'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-amber-700/40 hover:bg-amber-50/70'
              }`}
            >
              {isFocusScratchOpen && (
                <span
                  className={
                    classDisplay
                      ? 'h-[7px] w-[7px] shrink-0 rounded-full bg-white 2xl:h-2 2xl:w-2'
                      : 'h-2 w-2 shrink-0 rounded-full bg-white'
                  }
                  aria-hidden="true"
                />
              )}
              <PenLine className={desktopIconClass} />
              <span>{isFocusScratchOpen ? 'Scratch Pad Open' : 'Scratch Pad'}</span>
            </button>
          )}
        </nav>
      </div>

      {/* Expandable mobile classroom controls tray */}
      {mobileToolsOpen && (
        <nav
          aria-label="Classroom controls"
          className="no-print grid grid-cols-2 gap-2 border-t border-[var(--border-warm)] bg-[#fffdf9] p-2.5 md:hidden"
        >
          <button
            type="button"
            onClick={() => {
              playSound('click');
              toggleClassDisplay();
            }}
            aria-pressed={classDisplay}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              classDisplay
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            <Monitor className="h-4 w-4 shrink-0" />
            <span>Class Display</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              soundEnabled
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)] hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 shrink-0" /> : <VolumeX className="h-4 w-4 shrink-0" />}
            <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              toggleReadAloud();
            }}
            aria-pressed={readAloudEnabled}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              readAloudEnabled
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            <AudioLines className="h-4 w-4 shrink-0" />
            <span>Read Aloud</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              toggleKeypad();
              setMobileToolsOpen(false);
            }}
            aria-pressed={keypadOpen}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              keypadOpen
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400 hover:bg-indigo-50/70'
            }`}
          >
            <Keyboard className="h-4 w-4 shrink-0" />
            <span>Keypad</span>
          </button>

          {onOpenGlossary && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setMobileToolsOpen(false);
                onOpenGlossary();
              }}
              aria-label="Open bilingual math vocabulary glossary"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink-muted)] transition hover:border-teal-600/40 hover:bg-teal-50/70 hover:text-teal-900"
            >
              <BookOpenText className="h-4 w-4 shrink-0" />
              <span>Glossary</span>
            </button>
          )}

          {scratchPadAllowed && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                toggleScratchPad();
                setMobileToolsOpen(false);
              }}
              aria-pressed={scratchPadOpen}
              aria-label={
                isFocusScratchOpen
                  ? 'Scratch Pad Open (Focus Mode) — click to hide and clear'
                  : scratchPadOpen
                    ? 'Scratch Pad Open — click to hide'
                    : 'Scratch Pad Closed — click to open'
              }
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                scratchPadOpen
                  ? 'border-amber-700 bg-amber-700 text-white shadow-sm'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-amber-700/40 hover:bg-amber-50/70'
              }`}
            >
              {isFocusScratchOpen && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-white" aria-hidden="true" />
              )}
              <PenLine className="h-4 w-4 shrink-0" />
              <span>{isFocusScratchOpen ? 'Scratch Pad Open' : 'Scratch Pad'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setMobileToolsOpen(false);
              setQrOpen(true);
            }}
            aria-label="Show QR code for this lesson"
            className={`${
              qrSpansTwoCols ? 'col-span-2 ' : ''
            }inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink-muted)] transition hover:border-teal-600/40 hover:bg-teal-50/70 hover:text-teal-900`}
          >
            <QrCode className="h-4 w-4 shrink-0" />
            <span>QR Code</span>
          </button>
        </nav>
      )}

      <QrShareModal
        open={qrOpen}
        url={shareUrl}
        title={title}
        subtitle={subtitle}
        onClose={() => setQrOpen(false)}
      />
    </header>
  );
}
