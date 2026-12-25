import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, ClipboardCheck, Search, Sparkles, X } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import {
  GRADE_LIST,
  formatGradeLabel,
  formatGradeParam,
  formatGradeShort,
  getCurriculumTotals,
  type GradeId,
} from '../data/curriculum.ts';
import { searchCurriculum } from '../utils/curriculumSearch.ts';

export interface CurriculumSearchBarProps {
  onNavigate: (path: string, params?: Record<string, string>) => void;
  gradeFilter?: GradeId;
  placeholder?: string;
}

const LAUNCH_EXAMPLE_CHIPS = ['5.NBT.B.6', '4.NF', 'Area Model', 'Rounding'] as const;

const GRADE_EXAMPLE_CHIPS: Record<GradeId, readonly string[]> = {
  0: ['K.CC', 'K.OA.A.1', 'Ten Frame', 'Counting'],
  1: ['1.OA', '1.NBT.B.2', 'Number Bond', 'Place Value'],
  2: ['2.NBT', '2.MD.C.7', 'Base-Ten', 'Coins & Clock'],
  3: ['3.MD.C.7', '3.NF.A.1', 'Equal Groups', 'Elapsed Time'],
  4: ['4.NF', '4.OA.B.4', 'Factors', 'Protractor'],
  5: ['5.NBT.B.6', '5.NF.A.1', 'Volume', 'Powers of 10'],
};

export function CurriculumSearchBar({
  onNavigate,
  gradeFilter,
  placeholder,
}: CurriculumSearchBarProps) {
  const { playSound } = useClassroom();
  const [query, setQuery] = useState('');
  const [searchAllGrades, setSearchAllGrades] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSearchAllGrades(false);
  }, [gradeFilter]);

  const effectiveGradeFilter =
    gradeFilter !== undefined && !searchAllGrades ? gradeFilter : undefined;

  const result = useMemo(
    () => searchCurriculum(query, { gradeFilter: effectiveGradeFilter }),
    [query, effectiveGradeFilter]
  );

  const totals = getCurriculumTotals(GRADE_LIST);
  const shortGradeRange = totals.gradeRangeLabel.replace(/^Grades\s+/, '');
  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length > 0;
  const exampleChips =
    gradeFilter !== undefined ? GRADE_EXAMPLE_CHIPS[gradeFilter] : LAUNCH_EXAMPLE_CHIPS;

  const resolvedPlaceholder =
    placeholder ??
    (gradeFilter !== undefined
      ? `Search ${formatGradeLabel(gradeFilter)} standards (e.g. ${exampleChips[0]}), skills, or studios...`
      : 'Search CCSS standards (e.g. 5.NBT.B.6), skills, or studios...');

  const handleClear = () => {
    if (query.length > 0) {
      playSound('click');
      setQuery('');
    }
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && query.length > 0) {
      e.preventDefault();
      playSound('click');
      setQuery('');
    }
  };

  const handleChipClick = (chip: string) => {
    playSound('click');
    setQuery(chip);
    inputRef.current?.focus();
  };

  const statusText = !hasQuery
    ? ''
    : result.matches.length === 0
      ? `No studios matched "${trimmedQuery}"${
          effectiveGradeFilter !== undefined ? ` in ${formatGradeLabel(effectiveGradeFilter)}` : ''
        }.`
      : `Showing ${result.matches.length} ${result.matches.length === 1 ? 'studio' : 'studios'}${
          effectiveGradeFilter !== undefined
            ? ` in ${formatGradeLabel(effectiveGradeFilter)}`
            : ` across ${totals.gradeRangeLabel}`
        }.`;

  return (
    <div className="studio-card rounded-3xl p-4 sm:p-5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-800">
            <Search className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-black tracking-tight text-[var(--ink)] sm:text-base">
              Instant Standards &amp; Skill Search
            </h2>
            <p className="text-[11px] font-medium text-[var(--ink-soft)] sm:text-xs">
              Jump straight to any studio or Exit Ticket by CCSS code, skill, or unit.
            </p>
          </div>
        </div>

        {gradeFilter !== undefined && (
          <button
            type="button"
            aria-pressed={searchAllGrades}
            onClick={() => {
              playSound('click');
              setSearchAllGrades((prev) => !prev);
            }}
            className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
              searchAllGrades
                ? 'border-teal-700 bg-teal-700 text-white shadow-xs hover:bg-teal-800'
                : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink)] hover:border-teal-600/40 hover:bg-teal-50/70'
            }`}
          >
            <span>Search all grades</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                searchAllGrades
                  ? 'bg-white/20 text-white'
                  : 'border border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
              }`}
            >
              {searchAllGrades ? shortGradeRange : `${formatGradeShort(gradeFilter)} only`}
            </span>
          </button>
        )}
      </div>

      {/* Search Input Row */}
      <div className="relative mt-3 flex items-center">
        <Search
          className="pointer-events-none absolute left-3.5 h-4 w-4 shrink-0 text-[var(--ink-soft)]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={resolvedPlaceholder}
          aria-label="Search standards, skills, or studios"
          className="min-h-[44px] w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/55 py-2.5 pl-10 pr-12 text-sm font-semibold text-[var(--ink)] placeholder:font-medium placeholder:text-[var(--ink-soft)] focus:border-teal-600 focus:bg-white focus:outline-none"
        />
        {query.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-1 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--ink-muted)] transition hover:bg-slate-200/70 hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* One-Tap Example Chips (shown when empty) */}
      {!hasQuery && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-bold text-[var(--ink-soft)]">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Try:
          </span>
          {exampleChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleChipClick(chip)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-warm)] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[var(--ink)] shadow-2xs transition hover:border-teal-600/50 hover:bg-teal-50/70"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Live Status Region */}
      <div
        role="status"
        aria-live="polite"
        className={hasQuery ? 'mt-3 text-xs font-bold text-[var(--ink-muted)] tabular-nums' : 'sr-only'}
      >
        {statusText}
      </div>

      {/* Cross-Grade Matches Prompt */}
      {gradeFilter !== undefined && !searchAllGrades && hasQuery && result.otherGradeMatches > 0 && (
        <div className="role-amber mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5">
          <span className="text-xs font-extrabold tabular-nums">
            {result.otherGradeMatches}{' '}
            {result.otherGradeMatches === 1 ? 'match' : 'matches'} found in other grades.
          </span>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setSearchAllGrades(true);
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-amber-700/30 bg-white px-3.5 py-1.5 text-xs font-extrabold text-amber-950 shadow-2xs transition hover:bg-amber-50"
          >
            Search all grades
          </button>
        </div>
      )}

      {/* Live Matching Studio Cards */}
      {hasQuery && result.matches.length > 0 && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {result.matches.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/55 p-3.5 transition hover:border-teal-600/40 sm:p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${item.gradeBadgeCls}`}
                    >
                      {item.gradeLabel}
                    </span>
                    <span className="inline-flex items-center rounded-lg border border-[var(--border-warm)] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[var(--ink-muted)] tabular-nums">
                      Unit {item.unitNumber}
                    </span>
                    <span className="role-slate inline-block whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-extrabold">
                      {item.standardTag}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-start gap-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border shadow-2xs ${item.accentBox}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black leading-snug text-[var(--ink)] sm:text-base">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium leading-relaxed text-[var(--ink-muted)]">
                        {item.skillsSummary}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onNavigate(item.path);
                    }}
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition ${item.primaryBtn}`}
                  >
                    <span>Open Studio</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onNavigate('/exit-ticket', {
                        grade: formatGradeParam(item.grade),
                        u: item.exitTicketTopic,
                      });
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink)] shadow-2xs transition hover:border-teal-600/40 hover:bg-teal-50/70"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                    <span>Exit Ticket</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
