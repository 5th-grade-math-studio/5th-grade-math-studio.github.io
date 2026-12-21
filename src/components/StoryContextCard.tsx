import { useState, type ReactNode } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Highlighter } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import type { WordProblemContext } from '../math/wordProblems.ts';
import { SpeakButton } from './SpeakButton.tsx';

interface StoryContextCardProps {
  problem: WordProblemContext;
  className?: string;
}

function renderHighlightedScenario(scenario: string, clues: string[]): ReactNode {
  if (clues.length === 0) return scenario;
  const escaped = clues
    .filter((c) => c.length > 0)
    .sort((a, b) => b.length - a.length)
    .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return scenario;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = scenario.split(regex);
  const lowerClues = new Set(clues.map((c) => c.toLowerCase()));

  return parts.map((part, idx) =>
    lowerClues.has(part.toLowerCase()) ? (
      <mark
        key={`${part}-${idx}`}
        className="rounded-md border border-amber-300 bg-amber-100 px-1 py-0.5 font-extrabold text-amber-950"
      >
        {part}
      </mark>
    ) : (
      <span key={`${idx}`}>{part}</span>
    )
  );
}

export function StoryContextCard({ problem, className = '' }: StoryContextCardProps) {
  const { playSound } = useClassroom();
  const [open, setOpen] = useState(false);
  const [showClues, setShowClues] = useState(false);

  return (
    <div className={`no-print ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setOpen((v) => !v);
          }}
          aria-pressed={open}
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold transition ${
            open
              ? 'border-indigo-400 bg-indigo-100 text-indigo-950 shadow-xs'
              : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400/70 hover:bg-indigo-50/70 hover:text-indigo-900'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
          <span>Story Mode</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>

        {open && (
          <>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setShowClues((v) => !v);
              }}
              aria-pressed={showClues}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                showClues
                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
              }`}
            >
              <Highlighter className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              <span>{showClues ? 'Clues Shown' : 'Highlight Math Clues'}</span>
            </button>
            <SpeakButton text={problem.scenario} />
          </>
        )}
      </div>

      {open && (
        <div className="animate-step-pop mt-2 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3 sm:p-4">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="role-indigo rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              {problem.category}
            </span>
          </div>
          <p className="text-xs font-semibold leading-relaxed text-slate-900 sm:text-sm">
            {showClues ? renderHighlightedScenario(problem.scenario, problem.cluePhrases) : problem.scenario}
          </p>
          {showClues && (
            <div className="mt-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950">
              Math Clue: {problem.clueReason}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
