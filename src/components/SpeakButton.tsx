import { AudioLines } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import type { SpeechLanguage } from '../utils/speech.ts';

interface SpeakButtonProps {
  text: string | null | undefined;
  lang?: SpeechLanguage;
  label?: string;
  prominent?: boolean;
  className?: string;
}

export function SpeakButton({
  text,
  lang = 'en',
  label = 'Listen',
  prominent = false,
  className = '',
}: SpeakButtonProps) {
  const { speakNow } = useClassroom();
  const trimmed = text?.trim() ?? '';

  const sizeToneClasses = prominent
    ? 'min-h-[48px] min-w-[48px] px-4 py-2 text-sm font-black border-teal-600/60 bg-teal-50 text-teal-950 shadow-xs hover:bg-teal-100'
    : 'min-h-[44px] min-w-[44px] px-3 py-1.5 text-[11px] font-bold border-[var(--border-warm)] bg-white text-[var(--ink-muted)] shadow-2xs hover:border-teal-600/50 hover:bg-teal-50 hover:text-teal-900';

  return (
    <button
      type="button"
      disabled={!trimmed}
      onClick={() => {
        if (trimmed) {
          speakNow(trimmed, lang);
        }
      }}
      aria-label={trimmed ? `${label} — read this aloud` : `${label} — nothing to read`}
      className={`no-print inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border transition disabled:cursor-not-allowed disabled:opacity-40 ${sizeToneClasses} ${className}`}
    >
      <AudioLines
        className={`shrink-0 text-teal-700 ${prominent ? 'h-4 w-4' : 'h-3.5 w-3.5'}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </button>
  );
}
