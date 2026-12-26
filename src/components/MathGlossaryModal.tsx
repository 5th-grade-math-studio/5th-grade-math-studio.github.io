import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, BookOpenText, Languages, Search, X } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import {
  GRADE_LIST,
  formatGradeLabel,
  formatGradeShort,
  getCurriculumTotals,
  getGradeAccent,
  getGradeCurriculum,
  type GradeId,
} from '../data/curriculum.ts';
import {
  MATH_GLOSSARY_ENTRIES,
  filterGlossaryEntries,
  type GlossaryUnitRef,
} from '../data/mathGlossary.ts';
import { SpeakButton } from './SpeakButton.tsx';

export interface MathGlossaryModalProps {
  open: boolean;
  initialGrade?: GradeId | 'all';
  onClose: () => void;
  onNavigate: (path: string, params?: Record<string, string>) => void;
}

function getStudioTitle(ref: GlossaryUnitRef): string {
  const grade = getGradeCurriculum(ref.grade);
  const unit = grade?.units.find((u) => u.unitNumber === ref.unitNumber);
  const studio = unit?.studios.find((s) => s.path === ref.studioPath);
  return studio?.title ?? `${formatGradeLabel(ref.grade)} Unit ${ref.unitNumber}`;
}

export function MathGlossaryModal({
  open,
  initialGrade = 'all',
  onClose,
  onNavigate,
}: MathGlossaryModalProps) {
  const { playSound } = useClassroom();
  const [selectedGrade, setSelectedGrade] = useState<GradeId | 'all'>(initialGrade);
  const [selectedUnit, setSelectedUnit] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');

  const contentRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    setSelectedGrade(initialGrade);
    setSelectedUnit('all');
  }, [open, initialGrade]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.documentElement.classList.add('modal-open');
    contentRef.current?.scrollTo({ top: 0 });

    const focusTarget = closeButtonRef.current ?? dialogRef.current;
    if (focusTarget) {
      focusTarget.focus();
    }

    const getFocusableElements = (): HTMLElement[] => {
      const dialog = dialogRef.current;
      if (!dialog) return [];
      const candidates = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      return Array.from(candidates).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = getFocusableElements();
      if (focusables.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('modal-open');
      window.removeEventListener('keydown', onKeyDown);
      const opener = previousFocusRef.current;
      previousFocusRef.current = null;
      if (opener && opener.isConnected) {
        opener.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    contentRef.current?.scrollTo({ top: 0 });
  }, [open, selectedGrade, selectedUnit]);

  const filteredEntries = useMemo(
    () =>
      filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, {
        grade: selectedGrade,
        unitNumber: selectedGrade === 'all' ? 'all' : selectedUnit,
        query,
      }),
    [selectedGrade, selectedUnit, query]
  );

  if (!open) return null;

  const totals = getCurriculumTotals(GRADE_LIST);
  const activeUnits = selectedGrade === 'all' ? [] : (getGradeCurriculum(selectedGrade)?.units ?? []);

  const handleSelectGrade = (grade: GradeId | 'all') => {
    playSound('click');
    setSelectedGrade(grade);
    setSelectedUnit('all');
  };

  const handleResetFilters = () => {
    playSound('click');
    setSelectedGrade('all');
    setSelectedUnit('all');
    setQuery('');
  };

  const modalOverlay = (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xs sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="glossary-modal-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-warm)] bg-[#fffdf9] shadow-2xl focus:outline-none sm:max-h-[88dvh] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-[var(--border-warm)] bg-white px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[10px] font-extrabold leading-none text-teal-900 sm:text-xs">
              <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Zero-Data · {totals.gradeRangeLabel} Bilingual Support</span>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close Math Vocabulary Glossary dialog"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <BookOpenText className="h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
            <h2 id="glossary-modal-title" className="text-lg font-black leading-snug text-[var(--ink)] sm:text-xl">
              Math Vocabulary Glossary (EN ↔ ES)
            </h2>
          </div>
          <p className="mt-0.5 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
            Search terms in English or Spanish, hear definitions read aloud locally, and jump right into a matching studio.
          </p>
        </div>

        {/* Search & Grade/Unit Filter Strip */}
        <div className="shrink-0 space-y-2.5 border-b border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-3 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <label htmlFor="glossary-search-input" className="sr-only">
                Search English or Spanish math vocabulary
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]"
                aria-hidden="true"
              />
              <input
                id="glossary-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search English or Spanish (e.g. quotient, cociente, fracción)..."
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-warm)] bg-white py-2 pl-9 pr-20 text-sm font-semibold text-[var(--ink)] placeholder:font-normal placeholder:text-[var(--ink-soft)] focus:border-teal-600 focus:outline-none"
              />
              {query.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setQuery('');
                  }}
                  aria-label="Clear glossary search"
                  className="absolute right-1.5 top-1/2 inline-flex min-h-[36px] -translate-y-1/2 items-center rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] px-2.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-200/70"
                >
                  Clear
                </button>
              )}
            </div>

            <p
              role="status"
              aria-live="polite"
              className="shrink-0 text-xs font-extrabold text-[var(--ink-muted)] tabular-nums"
            >
              Showing {filteredEntries.length} of {MATH_GLOSSARY_ENTRIES.length} terms
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div role="tablist" aria-label="Filter glossary by grade" className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                role="tab"
                aria-selected={selectedGrade === 'all'}
                onClick={() => handleSelectGrade('all')}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-extrabold transition sm:min-h-[38px] ${
                  selectedGrade === 'all'
                    ? 'border-slate-800 bg-slate-800 text-white shadow-xs'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100'
                }`}
              >
                All Grades
              </button>
              {GRADE_LIST.map((g) => {
                const isActive = selectedGrade === g.grade;
                return (
                  <button
                    key={g.grade}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={g.label}
                    title={g.label}
                    onClick={() => handleSelectGrade(g.grade)}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      isActive
                        ? getGradeAccent(g.grade).pillActiveCls
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100'
                    }`}
                  >
                    <span className="sm:hidden">{g.shortLabel}</span>
                    <span className="hidden sm:inline">{g.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedGrade !== 'all' && (
            <div
              role="group"
              aria-label={`Filter ${formatGradeLabel(selectedGrade)} units`}
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                aria-pressed={selectedUnit === 'all'}
                onClick={() => {
                  playSound('click');
                  setSelectedUnit('all');
                }}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-full border px-3 py-1 text-xs font-extrabold transition sm:min-h-[34px] ${
                  selectedUnit === 'all'
                    ? getGradeAccent(selectedGrade).pillActiveCls
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100'
                }`}
              >
                All Units
              </button>
              {activeUnits.map((unit) => {
                const isActive = selectedUnit === unit.unitNumber;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      playSound('click');
                      setSelectedUnit(unit.unitNumber);
                    }}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full border px-3 py-1 text-xs font-extrabold tabular-nums transition sm:min-h-[34px] ${
                      isActive
                        ? getGradeAccent(selectedGrade).pillActiveCls
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100'
                    }`}
                  >
                    <span aria-hidden="true">{unit.emoji}</span>
                    <span>Unit {unit.unitNumber}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Glossary Entries List */}
        <div
          ref={contentRef}
          tabIndex={0}
          aria-label="Math vocabulary glossary entries"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/50 focus-visible:ring-inset sm:p-6"
        >
          {filteredEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-warm)] bg-white p-8 text-center">
              <p className="text-sm font-black text-[var(--ink)]">No matching math terms found</p>
              <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
                Try another English or Spanish word, or clear your grade and unit filters.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredEntries.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-[var(--border-warm)] bg-white p-4 shadow-2xs"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    {/* English Column */}
                    <div className="rounded-xl border border-[var(--border-warm)]/80 bg-[#fffdf9] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
                            English
                          </span>
                          <h3 className="text-base font-black leading-snug text-[var(--ink)]">
                            {entry.termEn}
                          </h3>
                        </div>
                        <SpeakButton text={entry.termEn} lang="en" label="EN" />
                      </div>
                      <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                        {entry.defEn}
                      </p>
                      <div className="mt-2.5 flex justify-end">
                        <SpeakButton
                          text={`${entry.termEn}. ${entry.defEn}`}
                          lang="en"
                          label="Listen EN"
                        />
                      </div>
                    </div>

                    {/* Spanish Column */}
                    <div className="rounded-xl border border-teal-200/80 bg-teal-50/35 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-800">
                            Español
                          </span>
                          <p className="text-base font-black leading-snug text-[var(--ink)]">
                            {entry.termEs}
                          </p>
                        </div>
                        <SpeakButton text={entry.termEs} lang="es" label="ES" />
                      </div>
                      <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                        {entry.defEs}
                      </p>
                      <div className="mt-2.5 flex justify-end">
                        <SpeakButton
                          text={`${entry.termEs}. ${entry.defEs}`}
                          lang="es"
                          label="Listen ES"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Example */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-bold text-[var(--ink)] tabular-nums">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${entry.roleClass}`}>
                      Example
                    </span>
                    <span className="font-semibold text-[var(--ink)]">{entry.example}</span>
                  </div>

                  {/* Unit / Studio Links */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {entry.unitRefs.map((ref) => {
                      const studioTitle = getStudioTitle(ref);
                      const accent = getGradeAccent(ref.grade);
                      return (
                        <div
                          key={`${entry.id}-g${ref.grade}-u${ref.unitNumber}-${ref.studioPath}`}
                          className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5"
                        >
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${accent.accentBorder} ${accent.accentBg} ${accent.accentText}`}
                          >
                            {formatGradeShort(ref.grade)} · Unit {ref.unitNumber}
                          </span>
                          <span className="text-[11px] font-bold text-[var(--ink-muted)]">
                            {studioTitle}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              playSound('click');
                              onClose();
                              onNavigate(ref.studioPath);
                            }}
                            aria-label={`Open Studio: ${studioTitle} (${formatGradeLabel(ref.grade)} Unit ${ref.unitNumber})`}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-teal-600/30 bg-teal-50 px-2.5 py-1 text-[11px] font-extrabold text-teal-900 transition hover:bg-teal-100 sm:min-h-[34px]"
                          >
                            <span>Open Studio</span>
                            <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalOverlay, document.body) : modalOverlay;
}
