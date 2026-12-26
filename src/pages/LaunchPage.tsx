import { Suspense, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  BookOpenText,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  Languages,
  Layers,
  Presentation,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CurriculumSearchBar } from '../components/CurriculumSearchBar.tsx';
import { useClassroom } from '../context/ClassroomContext.tsx';
import {
  GRADE_LIST,
  formatGradeParam,
  getCurriculumTotals,
  getGradeAccent,
  type GradeId,
} from '../data/curriculum.ts';
import { retryableLazy } from '../utils/retryableLazy.ts';

const SchoolApprovalModal = retryableLazy(() =>
  import('../components/SchoolApprovalModal.tsx').then((m) => ({ default: m.SchoolApprovalModal }))
);

interface LaunchPageProps {
  onNavigate: (path: string, params?: Record<string, string>) => void;
  onBookmarkGrade?: (grade: GradeId) => void;
  onOpenGlossary?: () => void;
}

type GradeBand = 'all' | 'k2' | '35';

export function LaunchPage({ onNavigate, onBookmarkGrade, onOpenGlossary }: LaunchPageProps) {
  const { playSound } = useClassroom();
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [teacherToolsOpen, setTeacherToolsOpen] = useState(false);
  const [gradeBand, setGradeBand] = useState<GradeBand>('all');
  const totals = getCurriculumTotals(GRADE_LIST);
  const visibleGrades = GRADE_LIST.filter((grade) => {
    if (gradeBand === 'k2') return grade.grade <= 2;
    if (gradeBand === '35') return grade.grade >= 3;
    return true;
  });

  const openGrade = (path: string) => {
    playSound('click');
    onNavigate(path);
  };

  const handleGradeLinkClick = (e: MouseEvent<HTMLAnchorElement>, grade: GradeId, path: string) => {
    if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onBookmarkGrade?.(grade);
      openGrade(path);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 @min-[640px]:px-5 @min-[640px]:py-7 xl:max-w-[78rem] 2xl:max-w-[84rem]">
      {/* Hero Banner */}
      <section className="studio-card mb-5 rounded-3xl p-4 @min-[640px]:mb-6 @min-[640px]:p-7">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-900 @min-[640px]:px-3 @min-[640px]:py-1 @min-[640px]:text-xs">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            Zero Student Data Saved · {totals.gradeRangeLabel}
          </div>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-[var(--ink)] @min-[640px]:mt-2.5 @min-[640px]:text-4xl">
            Elementary Math
          </h1>
          <p className="mt-2 max-w-2xl text-xs font-medium leading-relaxed text-[var(--ink-muted)] @min-[640px]:mt-2.5 @min-[640px]:text-base">
            Pick your grade below to launch interactive visual math studios with <strong>Sandbox</strong>,{' '}
            <strong>Demo</strong>, <strong>Guided</strong>, and <strong>Sprint</strong> modes.
          </p>

          <div className="mt-4 flex w-full flex-col items-center gap-2 @min-[640px]:flex-row @min-[640px]:flex-wrap @min-[640px]:justify-center">
            <span className="text-[11px] font-bold text-[var(--ink-soft)] @min-[640px]:text-xs">
              Quick teacher bookmarks (drag to bar or click):
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {GRADE_LIST.map((grade) => (
                <a
                  key={grade.grade}
                  href={`#${grade.hubPath}`}
                  draggable={true}
                  title={`Drag ${grade.label} Math to your bookmarks bar, or click to open & bookmark`}
                  aria-label={`${grade.label} Math — ${grade.shortLabel} — drag to bookmarks bar or click to open`}
                  onClick={(e) => handleGradeLinkClick(e, grade.grade, grade.hubPath)}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full border px-3 py-2 text-xs font-extrabold shadow-2xs transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${grade.accentBorder} ${grade.accentBg} ${grade.accentText} ${grade.ringCls}`}
                >
                  <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{grade.shortLabel}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="mt-4 flex w-full max-w-3xl flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setApprovalOpen(true);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-950 shadow-2xs transition hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 @min-[640px]:w-auto"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              For Teachers &amp; School IT
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 border-t border-[var(--border-warm)]/80 pt-3.5 @min-[640px]:mt-5 @min-[640px]:gap-2 @min-[640px]:pt-4">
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
      </section>

      {/* For Students — Grade Selector Cards */}
      <section aria-label="Choose a grade level" className="mb-5 @min-[640px]:mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-extrabold text-teal-900">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              For Students
            </span>
            <h2 className="text-lg font-black tracking-tight text-[var(--ink)] @min-[640px]:text-xl">
              Choose Your Grade Studio Hub
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
            <div
              role="tablist"
              aria-label="Filter grades by band"
              className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'all', label: 'All (K–5)' },
                  { id: 'k2', label: 'Primary (K–2)' },
                  { id: '35', label: 'Upper (3–5)' },
                ] as const
              ).map((band) => {
                const isSelected = gradeBand === band.id;
                return (
                  <button
                    key={band.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      playSound('click');
                      setGradeBand(band.id);
                    }}
                    className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 py-1.5 text-xs font-extrabold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1 ${
                      isSelected
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                    }`}
                  >
                    {band.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-bold text-[var(--ink-soft)]">
              {totals.unitCount} Units · {totals.studioCount} Interactive Visual Studios
            </span>
          </div>
        </div>

        <div className="grid gap-4 @min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-3">
          {visibleGrades.map((grade) => {
            const activeStudios = grade.units.flatMap((u) => u.studios);
            const previewStudios = activeStudios.slice(0, 2);
            const extraCount = activeStudios.length - previewStudios.length;
            const accent = getGradeAccent(grade.grade);

            return (
              <button
                key={grade.grade}
                type="button"
                onClick={() => openGrade(grade.hubPath)}
                className={`studio-card group flex h-full w-full flex-col justify-between rounded-3xl p-5 text-left transition duration-150 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 @min-[640px]:p-6 ${grade.ringCls}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-xl px-3 py-1 text-xs font-black uppercase tracking-wider shadow-xs ${grade.badgeCls}`}
                      >
                        {grade.label}
                      </span>
                      <span className="text-[11px] font-extrabold text-[var(--ink-soft)] tabular-nums">
                        {grade.units.length} Units · {activeStudios.length} Studios
                      </span>
                    </div>
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 text-2xl font-black tabular-nums shadow-2xs ${grade.accentBorder} ${grade.accentBg} ${grade.accentText}`}
                      aria-hidden="true"
                    >
                      {accent.badgeNumeral}
                    </span>
                  </div>

                  <h3 className="mt-4 text-xl font-black tracking-tight text-[var(--ink)] @min-[640px]:text-2xl">
                    {grade.label} Math
                  </h3>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--ink-muted)] @min-[640px]:text-sm">
                    {grade.tagline}
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {previewStudios.map((studio) => (
                      <span
                        key={studio.path}
                        className="rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-muted)]"
                      >
                        {studio.title}
                      </span>
                    ))}
                    {extraCount > 0 && (
                      <span className="rounded-lg border border-[var(--border-warm)] bg-white px-2 py-0.5 text-[10px] font-extrabold text-[var(--ink-soft)] tabular-nums">
                        +{extraCount} more
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className={`mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-extrabold shadow-xs transition ${grade.buttonCls}`}
                >
                  <span>Open {grade.label}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* For Teachers — Collapsible Teacher Prep & Print Tools */}
      <section
        aria-label="Teacher Prep & Print Tools"
        className="studio-card mb-5 rounded-3xl p-4 @min-[640px]:mb-6 @min-[640px]:p-5"
      >
        <div className="flex flex-col gap-3 @min-[768px]:flex-row @min-[768px]:items-center @min-[768px]:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-900">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                For Teachers
              </span>
              <span className="text-xs font-bold text-[var(--ink-soft)]">
                Printable Packets · PDFs · Exit Tickets
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-black tracking-tight text-[var(--ink)] @min-[640px]:text-xl">
              Teacher Prep &amp; Print Tools
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[var(--ink-muted)] @min-[640px]:text-sm">
              Build and print classroom materials in <strong>Word Problem &amp; PDF Studio</strong>,{' '}
              <strong>Review Packet Builder</strong>, and <strong>Exit Ticket Builder</strong>.
            </p>
          </div>

          <button
            type="button"
            aria-expanded={teacherToolsOpen}
            aria-controls="teacher-prep-tools-panel"
            onClick={() => {
              playSound('click');
              setTeacherToolsOpen((prev) => !prev);
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-extrabold text-indigo-950 shadow-2xs transition hover:bg-indigo-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1"
          >
            <span>{teacherToolsOpen ? 'Hide Teacher Tools' : 'Open Teacher Prep & Print Tools'}</span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform ${teacherToolsOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div
          id="teacher-prep-tools-panel"
          hidden={!teacherToolsOpen}
          className={
            teacherToolsOpen
              ? 'mt-4 grid gap-4 border-t border-[var(--border-warm)] pt-4 @min-[1024px]:grid-cols-3'
              : 'hidden'
          }
        >
          {/* Word Problem & PDF Studio */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="text-base font-black text-[var(--ink)]">Word Problem &amp; PDF Studio</h3>
              </div>
              <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--ink-muted)]">
                Create themed word problems with reading-level and EN/ES options, downloadable PDFs with optional Page 2 Answer Keys, and locked Student View links.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onNavigate('/word-problems');
              }}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-950 shadow-2xs transition hover:bg-indigo-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
              <span>Word Problem &amp; PDF Studio</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* Review Packet Builder */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="text-base font-black text-[var(--ink)]">Review Packet Builder</h3>
              </div>
              <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--ink-muted)]">
                Combine 2 to 4 units into one printable student front sheet with a matching Teacher Answer Key back and instant QR sharing.
              </p>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onNavigate('/review-packet');
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
              >
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Open Review Packet Builder</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
              <div className="grid grid-cols-3 gap-1.5 @min-[480px]:grid-cols-6">
                {GRADE_LIST.map((g) => (
                  <button
                    key={g.grade}
                    type="button"
                    aria-label={`Open ${g.label} Review Packet`}
                    title={`${g.label} Review Packet`}
                    onClick={() => {
                      playSound('click');
                      onNavigate('/review-packet', { grade: formatGradeParam(g.grade) });
                    }}
                    className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-2 py-2 text-xs font-extrabold shadow-2xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${g.buttonCls}`}
                  >
                    {g.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Exit Ticket Builder */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700">
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="text-base font-black text-[var(--ink)]">Exit Ticket Builder</h3>
              </div>
              <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--ink-muted)]">
                Generate quick 3-question checks for any unit or mixed review, print student slips with Teacher Keys, or copy locked student links.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onNavigate('/exit-ticket');
              }}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
            >
              <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Exit Ticket Builder</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Instant Standards & Skill Search */}
      <section aria-label="Search standards and skills" className="mb-5 @min-[640px]:mb-6">
        <CurriculumSearchBar onNavigate={onNavigate} />
      </section>

      {/* Bilingual Math Vocabulary Glossary */}
      <section
        aria-label="Bilingual Math Vocabulary Glossary"
        className="studio-card mb-5 rounded-3xl p-4 @min-[640px]:mb-6 @min-[640px]:p-5"
      >
        <div className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-extrabold text-teal-900">
                <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                EN ↔ ES Classroom Support
              </span>
              <span className="text-xs font-bold text-[var(--ink-soft)]">
                All {totals.unitCount} Units · Local Read Aloud
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-black tracking-tight text-[var(--ink)] @min-[640px]:text-xl">
              Math Vocabulary Glossary (EN ↔ ES)
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[var(--ink-muted)] @min-[640px]:text-sm">
              Search kid-friendly English and Spanish math terms, hear definitions read aloud locally, and open matching visual studios.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              onOpenGlossary?.();
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
          >
            <BookOpenText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Open Math Glossary</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Bell-to-Bell Lesson Cycle & Daily Warm-Up */}
      <section
        aria-label="Bell-to-Bell Lesson Cycle and Daily Warm-Up"
        className="studio-card mb-5 rounded-3xl p-4 @min-[640px]:mb-6 @min-[640px]:p-5"
      >
        <div className="flex flex-col gap-3 @min-[1024px]:flex-row @min-[1024px]:items-center @min-[1024px]:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-extrabold text-teal-900">
                <Presentation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Bell-to-Bell Lesson Cycle
              </span>
              <span className="text-xs font-bold text-[var(--ink-soft)]">
                Warm-Up → Visual Studio → Guided / Sprint → Exit Ticket
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-black tracking-tight text-[var(--ink)] @min-[640px]:text-xl">
              Start Class with a 5-Minute Daily Warm-Up
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[var(--ink-muted)] @min-[640px]:text-sm">
              Project Mental Math, Find the Error, Notice &amp; Wonder, and Which One Doesn&apos;t Belong with a Hide/Reveal curtain and silent visual timer.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onNavigate('/warm-up');
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
            >
              <Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open 5-Min Warm-Up</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
            {GRADE_LIST.map((g) => (
              <button
                key={g.grade}
                type="button"
                aria-label={`Open ${g.label} Daily Warm-Up`}
                title={`${g.label} Daily Warm-Up`}
                onClick={() => {
                  playSound('click');
                  onNavigate('/warm-up', { grade: formatGradeParam(g.grade) });
                }}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-3 py-2 text-xs font-extrabold shadow-2xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${g.buttonCls}`}
              >
                {g.grade === 0 ? 'K' : g.label}
              </button>
            ))}
          </div>
        </div>
      </section>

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
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-900 hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1"
        >
          For Teachers &amp; School IT
        </button>
      </footer>

      {approvalOpen && (
        <Suspense fallback={null}>
          <SchoolApprovalModal
            open={approvalOpen}
            onClose={() => setApprovalOpen(false)}
            onNavigate={onNavigate}
          />
        </Suspense>
      )}
    </main>
  );
}
