import { Suspense, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenText,
  ClipboardCheck,
  Compass,
  Layers,
  Presentation,
  Puzzle,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { StudioMode } from '../components/ModeSwitcher.tsx';
import { CurriculumSearchBar } from '../components/CurriculumSearchBar.tsx';
import { useClassroom } from '../context/ClassroomContext.tsx';
import {
  GRADE_LIST,
  formatGradeParam,
  getGradeCurriculum,
  type GradeId,
} from '../data/curriculum.ts';
import { retryableLazy } from '../utils/retryableLazy.ts';

const SchoolApprovalModal = retryableLazy(() =>
  import('../components/SchoolApprovalModal.tsx').then((m) => ({ default: m.SchoolApprovalModal }))
);

interface GradeHubPageProps {
  grade: GradeId;
  onNavigate: (path: string, params?: Record<string, string>) => void;
  onOpenGlossary?: () => void;
}

const MODE_BUTTONS: Array<{ id: StudioMode; label: string; icon: typeof Compass }> = [
  { id: 'explore', label: 'Sandbox', icon: Compass },
  { id: 'demo', label: 'Demo', icon: Presentation },
  { id: 'guided', label: 'Guided', icon: Puzzle },
  { id: 'sprint', label: 'Sprint', icon: Zap },
];

export function GradeHubPage({ grade, onNavigate, onOpenGlossary }: GradeHubPageProps) {
  const { playSound } = useClassroom();
  const [approvalOpen, setApprovalOpen] = useState(false);

  const curriculum = getGradeCurriculum(grade);
  if (!curriculum) return null;

  const gradeParam = formatGradeParam(grade);
  const unitAnchorPrefix = grade === 0 ? 'gk' : `g${grade}`;
  const activeStudioCount = curriculum.units.reduce((sum, u) => sum + u.studios.length, 0);

  const launch = (path: string, mode: StudioMode) => {
    playSound('click');
    onNavigate(path, { mode });
  };

  const scrollToUnit = (id: string) => {
    playSound('click');
    const el = document.getElementById(`${unitAnchorPrefix}-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const statusBadgeText = `Zero Student Data Saved · All ${curriculum.units.length} Units Active (${activeStudioCount} Studios)`;

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 @min-[640px]:px-5 @min-[640px]:py-7 xl:max-w-[78rem] 2xl:max-w-[84rem]">
      {/* Top Bar: Back + Grade Switcher */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 @min-[640px]:mb-4">
        <button
          type="button"
          onClick={() => {
            playSound('click');
            onNavigate('/');
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink)] shadow-2xs transition hover:border-teal-600/40 hover:bg-teal-50/70 @min-[640px]:min-h-[38px] @min-[640px]:py-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span>All Grades</span>
        </button>

        <nav
          aria-label="Switch grade"
          className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
        >
          {GRADE_LIST.map((g) => {
            const isActive = g.grade === grade;
            return (
              <button
                key={g.grade}
                type="button"
                aria-label={g.label}
                title={g.label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  if (isActive) return;
                  playSound('click');
                  onNavigate(g.hubPath);
                }}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  isActive
                    ? g.pillActiveCls
                    : 'border-transparent bg-transparent text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]'
                }`}
              >
                <span className="@min-[640px]:hidden">{g.shortLabel}</span>
                <span className="hidden @min-[640px]:inline">{g.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Grade Hero Banner */}
      <section className={`studio-card mb-4 rounded-3xl p-4 @min-[640px]:mb-5 @min-[640px]:p-6 ${curriculum.accentBorder}`}>
        <div className="flex flex-col gap-3 @min-[640px]:gap-4 @min-[768px]:flex-row @min-[768px]:items-center @min-[768px]:justify-between">
          <div className="min-w-0 max-w-2xl flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5 @min-[640px]:mb-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider @min-[640px]:px-3 @min-[640px]:py-1 @min-[640px]:text-xs ${curriculum.badgeCls}`}
              >
                {curriculum.label}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-900 @min-[640px]:px-3 @min-[640px]:py-1 @min-[640px]:text-xs">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="tabular-nums">{statusBadgeText}</span>
              </span>
            </div>
            <h1 className="text-xl font-black tracking-tight text-[var(--ink)] @min-[640px]:text-4xl">
              {curriculum.label} Math
            </h1>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--ink-muted)] @min-[640px]:mt-2 @min-[640px]:text-base">
              {curriculum.heroSummary}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setApprovalOpen(true);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-950 shadow-2xs transition hover:bg-emerald-100 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                For Teachers &amp; School IT
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onNavigate('/warm-up', { grade: gradeParam });
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-extrabold text-teal-950 shadow-2xs transition hover:bg-teal-100 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5"
              >
                <Presentation className="h-4 w-4 shrink-0 text-teal-700" />
                5-Min Daily Warm-Up
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onNavigate('/exit-ticket', { grade: gradeParam });
                }}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold shadow-xs transition @min-[640px]:min-h-[40px] @min-[640px]:py-1.5 ${curriculum.buttonCls}`}
              >
                <ClipboardCheck className="h-4 w-4 shrink-0" />
                Exit Ticket Builder
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onNavigate('/review-packet', { grade: gradeParam });
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-950 shadow-2xs transition hover:bg-indigo-100 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5"
              >
                <Layers className="h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
                Spiral Review Packet
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onNavigate('/word-problems', { grade: gradeParam });
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-950 shadow-2xs transition hover:bg-indigo-100 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-indigo-700" />
                Word Problem &amp; PDF Studio
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onOpenGlossary?.();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink)] shadow-2xs transition hover:border-teal-600/40 hover:bg-teal-50/70 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5"
              >
                <BookOpenText className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                Math Glossary (EN ↔ ES)
              </button>
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap gap-1.5 @min-[640px]:gap-2 @min-[768px]:max-w-[19rem] @min-[768px]:justify-end">
            {[
              { label: 'Whole / Total', cls: 'role-slate' },
              { label: 'Part / Divisor', cls: 'role-amber' },
              { label: 'Answer / Match', cls: 'role-emerald' },
              { label: 'Take Away / Product', cls: 'role-rose' },
              { label: 'Regroup / Pattern', cls: 'role-indigo' },
            ].map((chip) => (
              <span
                key={chip.label}
                className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-bold @min-[640px]:text-[11px] ${chip.cls}`}
              >
                {chip.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Instant Standards & Skill Search */}
      <section aria-label="Search standards and skills" className="mb-5">
        <CurriculumSearchBar gradeFilter={grade} onNavigate={onNavigate} />
      </section>

      {/* Quick Jump Strip for Units */}
      <nav aria-label={`Jump to ${curriculum.label} unit`} className="mb-5 flex flex-wrap gap-1.5 pb-1">
        {curriculum.units.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => scrollToUnit(u.id)}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] shadow-xs transition hover:border-teal-600/40 hover:bg-teal-50 @min-[640px]:min-h-[40px]"
          >
            <span aria-hidden="true">{u.emoji}</span>
            <span className="tabular-nums">Unit {u.unitNumber}</span>
          </button>
        ))}
      </nav>

      {/* Curriculum Units */}
      <div className="space-y-6">
        {curriculum.units.map((unit) => (
          <section key={unit.id} id={`${unitAnchorPrefix}-${unit.id}`} className="scroll-mt-20">
            <div className="mb-2.5 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider tabular-nums ${unit.badgeCls}`}
                >
                  Unit {unit.unitNumber}
                </span>
                <h2 className="text-base font-black text-[var(--ink)] @min-[640px]:text-lg">
                  <span className="mr-1.5" aria-hidden="true">
                    {unit.emoji}
                  </span>
                  {unit.title}
                </h2>
              </div>
              <p className="mt-0.5 text-xs font-medium text-[var(--ink-soft)] @min-[640px]:text-sm">{unit.summary}</p>
            </div>

            <div className={`grid gap-3.5 ${unit.studios.length === 1 ? '' : '@min-[768px]:grid-cols-2'}`}>
              {unit.studios.map((studio) => {
                const Icon = studio.icon;
                const isSingle = unit.studios.length === 1;
                return (
                  <div
                    key={studio.path}
                    className={`studio-card rounded-3xl p-4 transition hover:border-teal-600/40 @min-[640px]:p-5 ${
                      isSingle
                        ? 'flex flex-col gap-4 @min-[1024px]:flex-row @min-[1024px]:items-center @min-[1024px]:justify-between'
                        : 'flex flex-col justify-between gap-4'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 shadow-xs ${studio.accentBox}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-black leading-snug text-[var(--ink)] @min-[640px]:text-lg">
                            {studio.title}
                          </h3>
                          <span className="role-slate inline-block whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-extrabold">
                            {studio.standardTag}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--ink-muted)] @min-[640px]:text-sm">
                          {studio.desc}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`grid grid-cols-2 gap-2 @min-[640px]:grid-cols-4 ${isSingle ? '@min-[1024px]:flex @min-[1024px]:shrink-0 @min-[1024px]:items-center' : ''}`}
                    >
                      {MODE_BUTTONS.map((m) => {
                        const ModeIcon = m.icon;
                        const isPrimary = m.id === studio.primaryMode;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => launch(studio.path, m.id)}
                            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition @min-[640px]:min-h-[38px] @min-[640px]:gap-1 @min-[640px]:py-1.5 ${
                              isPrimary
                                ? `${studio.primaryBtn} text-white shadow-xs`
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
        ))}
      </div>

      {/* Privacy Footer */}
      <footer className="mt-8 flex flex-col items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-white/75 px-4 py-3 text-center text-xs font-medium text-[var(--ink-soft)] @min-[640px]:flex-row @min-[640px]:text-left">
        <span>
          <strong className="text-[var(--ink-muted)]">Safe for School:</strong> No accounts, no cookies, no
          analytics, no localStorage, and no external trackers. Sprint scores live only in this tab and reset
          when closed.
        </span>
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setApprovalOpen(true);
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-900 hover:bg-emerald-100 @min-[640px]:min-h-[38px]"
        >
          For Teachers &amp; School IT
        </button>
      </footer>

      {approvalOpen && (
        <Suspense fallback={null}>
          <SchoolApprovalModal
            open={approvalOpen}
            initialGrade={grade}
            onClose={() => setApprovalOpen(false)}
            onNavigate={onNavigate}
          />
        </Suspense>
      )}
    </main>
  );
}
