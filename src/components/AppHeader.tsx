import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  AudioLines,
  Check,
  Keyboard,
  Link2,
  Monitor,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';

interface AppHeaderProps {
  title: string;
  subtitle: string;
  showBack?: boolean;
  onBack?: () => void;
  onHome?: () => void;
  backLabel?: string;
  shareUrl: string;
}

export function AppHeader({
  title,
  subtitle,
  showBack,
  onBack,
  onHome,
  backLabel,
  shareUrl,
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
    playSound,
  } = useClassroom();
  const [copied, setCopied] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const hasActiveMobileTool = classDisplay || readAloudEnabled || keypadOpen;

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
    <header className="sticky top-0 z-30 border-b border-[var(--border-warm)] bg-[#fffdf9]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2.5 py-2 sm:px-5 sm:py-2.5">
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-sm sm:h-10 sm:w-10"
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
              <span className="block truncate text-base font-extrabold leading-tight tracking-tight text-[var(--ink)] sm:text-lg">
                {title}
              </span>
              <span className="hidden items-center gap-1.5 truncate text-xs font-medium text-[var(--ink-soft)] sm:flex">
                <span className="truncate">{subtitle}</span>
                {!showBack && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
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
        <nav aria-label="Classroom controls" className="no-print hidden shrink-0 items-center gap-1.5 md:flex lg:gap-2">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              toggleClassDisplay();
            }}
            aria-pressed={classDisplay}
            aria-label={classDisplay ? 'Class Display Mode On — click to turn off' : 'Class Display Mode Off — click to enlarge for projector'}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition lg:px-3 ${
              classDisplay
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            <Monitor className="h-3.5 w-3.5 shrink-0" />
            <span>Class Display</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Sound On — click to mute' : 'Sound Muted — click to enable'}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition lg:px-3 ${
              soundEnabled
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)] hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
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
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition lg:px-3 ${
              readAloudEnabled
                ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            <AudioLines className="h-3.5 w-3.5 shrink-0" />
            <span>Read Aloud</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              toggleKeypad();
            }}
            aria-pressed={keypadOpen}
            aria-label="Toggle on-screen keypad"
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition lg:px-3 ${
              keypadOpen
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400 hover:bg-indigo-50/70'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5 shrink-0" />
            <span>Keypad</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            aria-label="Copy stateless link to this lesson"
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition lg:px-3 ${
              copied
                ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 shrink-0" />
                <span>Copy Link</span>
              </>
            )}
          </button>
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
        </nav>
      )}
    </header>
  );
}
