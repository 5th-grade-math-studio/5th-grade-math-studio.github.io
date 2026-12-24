import { Suspense, useState, type MouseEvent } from 'react';
import { ArrowRight, Bookmark, BookOpen, BookOpenText, ClipboardCheck, Languages, Layers, Presentation, ShieldCheck } from 'lucide-react';
import { CurriculumSearchBar } from '../components/CurriculumSearchBar.tsx';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { GRADE_LIST, type GradeCurriculum, type GradeId } from '../data/curriculum.ts';
import { retryableLazy } from '../utils/retryableLazy.ts';

const SchoolApprovalModal = retryableLazy(() =>
  import('../components/SchoolApprovalModal.tsx').then((m) => ({ default: m.SchoolApprovalModal }))
);

interface LaunchPageProps {
  onNavigate: (path: string, params?: Record<string, string>) => void;
  onBookmarkGrade?: (grade: GradeId) => void;
  onOpenGlossary?: () => void;
}

function getStatusSummary(grade: GradeCurriculum): string {
  const studioCount = grade.units.reduce((sum, u) => sum + u.studios.length, 0);
  return `All ${grade.units.length} Units Active · ${studioCount} Studios`;
}

export function LaunchPage({ onNavigate, onBookmarkGrade, onOpenGlossary }: LaunchPageProps) {
  const { playSound } = useClassroom();
  const [approvalOpen, setApprovalOpen] = useState(false);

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
            Zero Student Data Saved · Grades 3–5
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
                  onClick={(e) => handleGradeLinkClick(e, grade.grade, grade.hubPath)}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-extrabold shadow-2xs transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5 ${grade.accentBorder} ${grade.accentBg} ${grade.accentText} ${grade.ringCls}`}
                >
                  <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{grade.label}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="mt-4 grid w-full max-w-3xl grid-cols-1 gap-2 @min-[640px]:flex @min-[640px]:flex-wrap @min-[640px]:items-center @min-[640px]:justify-center @min-[640px]:gap-2.5">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setApprovalOpen(true);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-950 shadow-2xs transition hover:bg-emerald-100 @min-[640px]:min-h-[40px] @min-[640px]:w-auto @min-[640px]:py-1.5"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              For Teachers &amp; School IT
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onNavigate('/exit-ticket');
              }}
              className="inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 @min-[640px]:min-h-[40px] @min-[640px]:w-auto @min-[640px]:py-1.5"
            >
              <ClipboardCheck className="h-4 w-4 shrink-0" />
              Exit Ticket Builder
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onNavigate('/word-problems');
              }}
              className="inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-950 shadow-2xs transition hover:bg-indigo-100 @min-[640px]:min-h-[40px] @min-[640px]:w-auto @min-[640px]:py-1.5"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-indigo-700" />
              Word Problem &amp; PDF Studio
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 border-t border-[var(--border-warm)]/80 pt-3.5 @min-[640px]:mt-5 @min-[640px]:gap-2 @min-[640px]:pt-4">
          {[
            { label: 'Whole', cls: 'role-slate' },
            { label: 'Tenths / Divisor', cls: 'role-amber' },
            { label: 'Hundredths / Answer', cls: 'role-emerald' },
            { label: 'Subtracted / Shrink', cls: 'role-rose' },
            { label: 'Carry / Pattern', cls: 'role-indigo' },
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
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5"
            >
              <Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open 5-Min Warm-Up</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
            {GRADE_LIST.map((g) => (
              <button
                key={g.grade}
                type="button"
                onClick={() => {
                  playSound('click');
                  onNavigate('/warm-up', { grade: String(g.grade) });
                }}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 py-2 text-xs font-extrabold shadow-2xs transition @min-[640px]:min-h-[40px] @min-[640px]:py-1.5 ${g.buttonCls}`}
              >
                {g.label} Warm-Up
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Instant Standards & Skill Search */}
      <section aria-label="Search standards and skills" className="mb-5 @min-[640px]:mb-6">
        <CurriculumSearchBar onNavigate={onNavigate} />
      </section>

      {/* Multi-Unit Spiral Review Packet Builder */}
      <section
        aria-label="Multi-Unit Spiral Review Packet Builder"
        className="studio-card mb-5 rounded-3xl p-4 @min-[640px]:mb-6 @min-[640px]:p-5"
      >
        <div className="flex flex-col gap-3 @min-[1024px]:flex-row @min-[1024px]:items-center @min-[1024px]:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-900">
                <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                2–4 Units · 1-Page Print &amp; Answer Key
              </span>
              <span className="text-xs font-bold text-[var(--ink-soft)]">
                Balanced Spiral Practice · Grades 3–5
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-black tracking-tight text-[var(--ink)] @min-[640px]:text-xl">
              Multi-Unit Spiral Review Packet Builder
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[var(--ink-muted)] @min-[640px]:text-sm">
              Combine 2 to 4 units into one printable student front sheet with a matching Teacher Answer Key back and instant QR sharing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onNavigate('/review-packet');
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5"
            >
              <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open Review Packet Builder</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
            {GRADE_LIST.map((g) => (
              <button
                key={g.grade}
                type="button"
                onClick={() => {
                  playSound('click');
                  onNavigate('/review-packet', { grade: String(g.grade) });
                }}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 py-2 text-xs font-extrabold shadow-2xs transition @min-[640px]:min-h-[40px] @min-[640px]:py-1.5 ${g.buttonCls}`}
              >
                {g.label} Review Packet
              </button>
            ))}
          </div>
        </div>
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
                All 21 Units · Local Read Aloud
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
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 @min-[640px]:min-h-[40px] @min-[640px]:py-1.5"
          >
            <BookOpenText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Open Math Glossary</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Grade Selector Cards */}
      <section aria-label="Choose a grade level" className="grid gap-4 @min-[768px]:grid-cols-3">
        {GRADE_LIST.map((grade) => {
          const activeStudios = grade.units.flatMap((u) => u.studios);
          const previewStudios = activeStudios.slice(0, 3);
          const extraCount = activeStudios.length - previewStudios.length;

          return (
            <button
              key={grade.grade}
              type="button"
              onClick={() => openGrade(grade.hubPath)}
              className={`studio-card group flex h-full w-full flex-col justify-between rounded-3xl p-5 text-left transition duration-150 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 @min-[640px]:p-6 ${grade.ringCls}`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`inline-flex items-center rounded-xl px-3 py-1 text-xs font-black uppercase tracking-wider shadow-xs ${grade.badgeCls}`}
                  >
                    {grade.label}
                  </span>
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 text-2xl font-black tabular-nums shadow-2xs ${grade.accentBorder} ${grade.accentBg} ${grade.accentText}`}
                    aria-hidden="true"
                  >
                    {grade.grade}
                  </span>
                </div>

                <h2 className="mt-4 text-xl font-black tracking-tight text-[var(--ink)] @min-[640px]:text-2xl">
                  {grade.label} Math
                </h2>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--ink-muted)] @min-[640px]:text-sm">
                  {grade.tagline}
                </p>

                <div
                  className={`mt-3 inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-[11px] font-extrabold leading-snug ${grade.accentBorder} ${grade.accentBg} ${grade.accentText}`}
                >
                  {getStatusSummary(grade)}
                </div>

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
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-900 hover:bg-emerald-100 @min-[640px]:min-h-[38px]"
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
