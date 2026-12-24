import { RotateCcw } from 'lucide-react';

export interface SprintStats {
  score: number;
  streak: number;
  attempts: number;
  correct: number;
  solved: number;
}

export const INITIAL_SPRINT_STATS: SprintStats = {
  score: 0,
  streak: 0,
  attempts: 0,
  correct: 0,
  solved: 0,
};

interface SprintScoreboardProps {
  stats: SprintStats;
  onReset: () => void;
}

export function SprintScoreboard({ stats, onReset }: SprintScoreboardProps) {
  const accuracy = stats.attempts === 0 ? 100 : Math.round((stats.correct / stats.attempts) * 100);

  return (
    <div className="mb-4 grid grid-cols-2 gap-2.5 @min-[640px]:grid-cols-5">
      <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-teal-800">Score</div>
        <div className="tabular-nums text-xl font-extrabold text-teal-950">{stats.score}</div>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Streak</div>
        <div className="tabular-nums text-xl font-extrabold text-amber-950">
          {stats.streak} {stats.streak > 0 ? <span aria-hidden="true">🔥</span> : null}
        </div>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">Accuracy</div>
        <div className="tabular-nums text-xl font-extrabold text-emerald-950">
          {stats.attempts === 0 ? '—' : `${accuracy}%`}
        </div>
      </div>

      <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-indigo-800">Solved</div>
        <div className="tabular-nums text-xl font-extrabold text-indigo-950">{stats.solved}</div>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-bold text-[var(--ink-muted)] transition hover:bg-slate-200/70 @min-[640px]:col-span-1"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Reset Stats</span>
      </button>
    </div>
  );
}
