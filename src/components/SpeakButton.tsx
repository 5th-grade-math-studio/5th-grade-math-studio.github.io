import { AudioLines } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';

interface SpeakButtonProps {
  text: string | null | undefined;
  label?: string;
  className?: string;
}

export function SpeakButton({ text, label = 'Listen', className = '' }: SpeakButtonProps) {
  const { speakNow } = useClassroom();
  const trimmed = text?.trim() ?? '';

  return (
    <button
      type="button"
      disabled={!trimmed}
      onClick={() => {
        if (trimmed) {
          speakNow(trimmed);
        }
      }}
      aria-label={trimmed ? `${label} — read this aloud` : `${label} — nothing to read`}
      className={`no-print inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--ink-muted)] shadow-2xs transition hover:border-teal-600/50 hover:bg-teal-50 hover:text-teal-900 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      <AudioLines className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
