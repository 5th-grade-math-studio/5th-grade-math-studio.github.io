import { useState } from 'react';
import { ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { SpeakButton } from './SpeakButton.tsx';

export interface QuickTipStep {
  label: string;
  detail: string;
  roleClass: 'role-slate' | 'role-amber' | 'role-emerald' | 'role-rose' | 'role-indigo';
}

interface QuickTipCardProps {
  title: string;
  steps: QuickTipStep[];
  commonMistake?: string;
}

export function QuickTipCard({ title, steps, commonMistake }: QuickTipCardProps) {
  const { playSound } = useClassroom();
  const [open, setOpen] = useState(false);

  const spokenText = [
    title,
    ...steps.map((s, i) => `Step ${i + 1}: ${s.label}. ${s.detail}`),
    commonMistake ? `Watch out: ${commonMistake}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="no-print mb-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setOpen((v) => !v);
          }}
          aria-expanded={open}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
            open
              ? 'border-amber-400 bg-amber-100 text-amber-950 shadow-xs'
              : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-amber-400/70 hover:bg-amber-50/70 hover:text-amber-950'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          <span>Quick Guide</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
        {open && <SpeakButton text={spokenText} />}
      </div>

      {open && (
        <div className="animate-step-pop mt-2 rounded-2xl border border-amber-200 bg-[#fffdf7] p-3 sm:p-4">
          <div className="mb-2.5 text-xs font-black uppercase tracking-wide text-amber-900 sm:text-sm">
            {title}
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {steps.map((step, idx) => (
              <div
                key={step.label}
                className="rounded-xl border border-[var(--border-warm)] bg-white p-2.5 shadow-2xs"
              >
                <div className="mb-1 flex items-center gap-1.5">
                  <span
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] font-black ${step.roleClass}`}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-xs font-extrabold text-[var(--ink)]">{step.label}</span>
                </div>
                <p className="text-[11px] font-medium leading-snug text-[var(--ink-muted)] sm:text-xs">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
          {commonMistake && (
            <div className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2 text-[11px] font-bold text-rose-900 sm:text-xs">
              <span className="mr-1 uppercase tracking-wide text-rose-700">Watch Out:</span>
              {commonMistake}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
