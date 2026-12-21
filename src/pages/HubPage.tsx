import {
  ArrowRight,
  Compass,
  Grid2x2,
  Plus,
  Presentation,
  Puzzle,
  ShieldCheck,
  Slash,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { StudioMode } from '../components/ModeSwitcher.tsx';
import { useClassroom } from '../context/ClassroomContext.tsx';

interface HubPageProps {
  onNavigate: (path: string, params?: Record<string, string>) => void;
}

const MODE_BUTTONS: Array<{ id: StudioMode; label: string; icon: typeof Compass }> = [
  { id: 'explore', label: 'Sandbox', icon: Compass },
  { id: 'demo', label: 'Demo', icon: Presentation },
  { id: 'guided', label: 'Guided', icon: Puzzle },
  { id: 'sprint', label: 'Sprint', icon: Zap },
];

const DECIMAL_LESSONS = [
  {
    badge: 'Lesson 1',
    title: 'Place Value, Compare & Round',
    desc: 'Hundreds–Thousandths chart with ×10 / ÷10 digit shifts, Base-10 blocks, length-trap comparison grid, and rounding number line.',
    path: '/decimals/place-value',
    primaryMode: 'explore' as StudioMode,
    accentBox: 'border-indigo-300 bg-indigo-50 text-indigo-800',
    primaryBtn: 'bg-indigo-700 hover:bg-indigo-800',
    icon: Sparkles,
  },
  {
    badge: 'Lesson 2',
    title: 'Add & Subtract Decimals',
    desc: 'Decimal-aligned column grids with animated carrying, borrowing across zeros, annexed trailing zeros, and 10×10 hundredths grids.',
    path: '/decimals/add-subtract',
    primaryMode: 'guided' as StudioMode,
    accentBox: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    primaryBtn: 'bg-emerald-700 hover:bg-emerald-800',
    icon: Plus,
  },
  {
    badge: 'Lesson 3',
    title: 'Multiply Decimals',
    desc: '10×10 overlap area grids (e.g., 0.4 × 0.6) plus color-coded multi-digit box area models with decimal-place checks.',
    path: '/decimals/multiply',
    primaryMode: 'explore' as StudioMode,
    accentBox: 'border-amber-300 bg-amber-50 text-amber-800',
    primaryBtn: 'bg-amber-600 hover:bg-amber-700',
    icon: X,
  },
  {
    badge: 'Lesson 4',
    title: 'Divide Decimals',
    desc: 'Decimal Box Division with floating decimal points, ×10 / ×100 divisor shifting, annexed zeros, and equal-sharing grids.',
    path: '/decimals/divide',
    primaryMode: 'guided' as StudioMode,
    accentBox: 'border-rose-300 bg-rose-50 text-rose-800',
    primaryBtn: 'bg-rose-700 hover:bg-rose-800',
    icon: Slash,
  },
];

export function HubPage({ onNavigate }: HubPageProps) {
  const { playSound } = useClassroom();

  const launch = (path: string, mode: StudioMode) => {
    playSound('click');
    onNavigate(path, { mode });
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 sm:px-5 sm:py-8">
      {/* Hero Banner */}
      <section className="studio-card mb-4 rounded-3xl p-4 sm:mb-6 sm:p-7">
        <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-900 sm:mb-2 sm:px-3 sm:py-1 sm:text-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero Student Data Saved
            </div>
            <h1 className="text-xl font-black tracking-tight text-[var(--ink)] sm:text-4xl">
              Visual math studios built for 5th grade.
            </h1>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:mt-2 sm:text-base">
              Pick a unit below for <strong>Sandbox</strong> modeling, <strong>Demo</strong> walkthroughs,{' '}
              <strong>Guided</strong> practice, or <strong>Sprint</strong> fluency.
            </p>
          </div>

          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:shrink-0 sm:flex-wrap sm:gap-2">
            {[
              { label: 'Whole', cls: 'role-slate' },
              { label: 'Tenths / Divisor', cls: 'role-amber' },
              { label: 'Hundredths / Quotient', cls: 'role-emerald' },
              { label: 'Thousandths / Product', cls: 'role-rose' },
              { label: 'Carry / Midpoint', cls: 'role-indigo' },
            ].map((chip) => (
              <span
                key={chip.label}
                className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-bold sm:text-[11px] ${chip.cls}`}
              >
                {chip.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Unit 1: Box Division */}
      <section className="mb-6">
        <div className="mb-2.5 flex items-center gap-2 px-1">
          <span className="rounded-lg bg-teal-700 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
            Unit 1
          </span>
          <h2 className="text-base font-extrabold text-[var(--ink)] sm:text-lg">
            Whole-Number Division
          </h2>
        </div>

        <div className="studio-card rounded-3xl p-5 transition hover:border-teal-600/40">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-300 bg-amber-50 text-amber-800 shadow-xs">
                <Grid2x2 className="h-7 w-7" />
              </div>
              <div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
                  <h3 className="text-xl font-black text-[var(--ink)]">Box Division Studio</h3>
                  <span className="role-emerald rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold">
                    Active
                  </span>
                </div>
                <p className="mt-1 max-w-xl text-sm font-medium text-[var(--ink-muted)]">
                  3-digit and 4-digit place-value area model with clickable Easy Multiples, leading-zero
                  scaffolding, curved carry arrows, and multiplication check.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center lg:flex-nowrap">
              {MODE_BUTTONS.map((m) => {
                const Icon = m.icon;
                const isPrimary = m.id === 'guided';
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => launch('/division', m.id)}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:min-h-[40px] sm:text-sm ${
                      isPrimary
                        ? 'bg-teal-700 text-white shadow-xs hover:bg-teal-800'
                        : 'border border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink)] hover:bg-slate-200/70'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{m.label}</span>
                    {isPrimary && <ArrowRight className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Unit 2: Full 5th-Grade Decimals Suite */}
      <section className="mb-8">
        <div className="mb-2.5 flex items-center gap-2 px-1">
          <span className="rounded-lg bg-indigo-700 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
            Unit 2
          </span>
          <h2 className="text-base font-extrabold text-[var(--ink)] sm:text-lg">
            5th-Grade Decimals Suite (Complete)
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {DECIMAL_LESSONS.map((lesson) => {
            const Icon = lesson.icon;
            return (
              <div
                key={lesson.path}
                className="studio-card flex flex-col justify-between gap-4 rounded-3xl p-5 transition hover:border-teal-600/40"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 shadow-xs ${lesson.accentBox}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
                        {lesson.badge}
                      </span>
                      <span className="role-emerald rounded-full border px-2 py-0.5 text-[10px] font-extrabold">
                        Active
                      </span>
                    </div>
                    <h3 className="text-lg font-black leading-snug text-[var(--ink)]">{lesson.title}</h3>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                      {lesson.desc}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
                  {MODE_BUTTONS.map((m) => {
                    const ModeIcon = m.icon;
                    const isPrimary = m.id === lesson.primaryMode;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => launch(lesson.path, m.id)}
                        className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition sm:min-h-[38px] sm:gap-1 sm:py-1.5 ${
                          isPrimary
                            ? `${lesson.primaryBtn} text-white shadow-xs`
                            : 'border border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink)] hover:bg-slate-200/70'
                        }`}
                      >
                        <ModeIcon className="h-3.5 w-3.5" />
                        <span>{m.label}</span>
                        {isPrimary && <ArrowRight className="h-3 w-3" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy Footer */}
      <footer className="rounded-2xl border border-[var(--border-warm)] bg-white/75 px-4 py-3 text-center text-xs font-medium text-[var(--ink-soft)]">
        <strong className="text-[var(--ink-muted)]">Safe for School:</strong> No accounts, no cookies, no
        analytics, no localStorage, and no external trackers. Sprint scores live only in this tab and reset
        when closed.
      </footer>
    </main>
  );
}
