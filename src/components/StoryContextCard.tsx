import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Highlighter, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import type { WordProblemContext } from '../math/wordProblems.ts';
import {
  CloudApiError,
  formatStoryRemixErrorNotice,
  isCloudServiceEnabled,
  READING_LEVEL_OPTIONS,
  remixStory,
  STORY_LANGUAGE_OPTIONS,
  STORY_THEME_OPTIONS,
  type ReadingLevel,
  type RemixedStoryResult,
  type StoryLanguage,
  type StoryTheme,
} from '../services/cloudApi.ts';
import type { SpeechLanguage } from '../utils/speech.ts';
import { SpeakButton } from './SpeakButton.tsx';

interface StoryContextCardProps {
  problem: WordProblemContext;
  className?: string;
}

const FALLBACK_NOTICE = 'Story Remix is unavailable right now — showing built-in story.';
const BOUNDARY_WORD_CHAR = /[A-Za-zÀ-ÖØ-öø-ÿ0-9⁰¹²³⁴⁵]/;
const BOUNDARY_SEP_CHAR = /[.,/]/;
const DIGIT_CHAR = /\d/;

export interface HighlightSegment {
  text: string;
  highlight: boolean;
}

export function hasTokenBoundaries(text: string, start: number, end: number): boolean {
  if (start < 0 || end > text.length || start >= end) return false;
  const prev = start > 0 ? text[start - 1] : '';
  const next = end < text.length ? text[end] : '';
  if (prev && BOUNDARY_WORD_CHAR.test(prev)) return false;
  if (next && BOUNDARY_WORD_CHAR.test(next)) return false;
  if (start >= 2 && BOUNDARY_SEP_CHAR.test(prev) && DIGIT_CHAR.test(text[start - 2])) {
    return false;
  }
  if (end + 1 < text.length && BOUNDARY_SEP_CHAR.test(next) && DIGIT_CHAR.test(text[end + 1])) {
    return false;
  }
  return true;
}

export function renderHighlightedSegments(text: string, clues: string[]): HighlightSegment[] {
  if (!text) return [];
  const uniqueClues = Array.from(new Set(clues.filter((c) => c.length > 0))).sort(
    (a, b) => b.length - a.length
  );
  if (uniqueClues.length === 0) return [{ text, highlight: false }];

  const escaped = uniqueClues.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(escaped.join('|'), 'gi');

  const segments: HighlightSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }
    const start = match.index;
    const end = start + match[0].length;
    if (!hasTokenBoundaries(text, start, end)) {
      regex.lastIndex = start + 1;
      continue;
    }
    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start), highlight: false });
    }
    segments.push({ text: match[0], highlight: true });
    lastIndex = end;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlight: false });
  }
  return segments.length > 0 ? segments : [{ text, highlight: false }];
}

export function renderHighlightedScenario(scenario: string, clues: string[]): ReactNode {
  const segments = renderHighlightedSegments(scenario, clues);
  if (segments.length === 1 && !segments[0].highlight) return scenario;

  return segments.map((seg, idx) =>
    seg.highlight ? (
      <mark
        key={`${seg.text}-${idx}`}
        className="rounded-md border border-amber-300 bg-amber-100 px-1 py-0.5 font-extrabold text-amber-950"
      >
        {seg.text}
      </mark>
    ) : (
      <span key={`${idx}`}>{seg.text}</span>
    )
  );
}

export function StoryContextCard({ problem, className = '' }: StoryContextCardProps) {
  const { playSound } = useClassroom();
  const [open, setOpen] = useState(false);
  const [showClues, setShowClues] = useState(false);
  const [remixDrawerOpen, setRemixDrawerOpen] = useState(false);
  const [theme, setTheme] = useState<StoryTheme>('space');
  const [readingLevel, setReadingLevel] = useState<ReadingLevel>('standard');
  const [language, setLanguage] = useState<StoryLanguage>('en');
  const [variationSeed, setVariationSeed] = useState(1);
  const [remixed, setRemixed] = useState<RemixedStoryResult | null>(null);
  const [remixedMeta, setRemixedMeta] = useState<{
    theme: StoryTheme;
    readingLevel: ReadingLevel;
    language: StoryLanguage;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const canRemix =
    isCloudServiceEnabled() &&
    Boolean(problem.grade !== undefined && problem.operationSummary && (problem.requiredNumbers?.length ?? 0) > 0);

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setRemixed(null);
    setRemixedMeta(null);
    setLoading(false);
    setFallbackNotice(null);
  }, [problem.scenario, problem.operationSummary, problem.category]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const activeScenario = remixed?.scenario ?? problem.scenario;
  const activeCluePhrases = remixed?.cluePhrases ?? problem.cluePhrases;
  const activeClueReason = remixed?.clueReason ?? problem.clueReason;
  const activeVocab = remixed?.vocab ?? [];
  const activeLanguage: SpeechLanguage = remixed ? (remixedMeta?.language ?? 'en') : 'en';

  const handleFreshStory = async () => {
    if (!canRemix || loading || problem.grade === undefined || !problem.operationSummary || !problem.requiredNumbers?.length) {
      return;
    }

    playSound('click');
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const requestedTheme = theme;
    const requestedLevel = readingLevel;
    const requestedLanguage = language;
    const nextSeed = (variationSeed % 999) + 1;
    setVariationSeed(nextSeed);
    setLoading(true);
    setFallbackNotice(null);

    try {
      const result = await remixStory(
        {
          grade: problem.grade,
          category: problem.category.slice(0, 60),
          standard: problem.standard,
          operationSummary: problem.operationSummary.slice(0, 160),
          requiredNumbers: problem.requiredNumbers.slice(0, 8),
          baseScenario: problem.scenario.slice(0, 500),
          baseClueReason: problem.clueReason.slice(0, 300),
          theme: requestedTheme,
          readingLevel: requestedLevel,
          language: requestedLanguage,
          variationSeed: nextSeed,
        },
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;

      if (result.usedFallback) {
        setRemixed(null);
        setRemixedMeta(null);
        setFallbackNotice(FALLBACK_NOTICE);
      } else {
        setRemixed(result);
        setRemixedMeta({
          theme: requestedTheme,
          readingLevel: requestedLevel,
          language: requestedLanguage,
        });
        setFallbackNotice(null);
      }
    } catch (err) {
      if (err instanceof CloudApiError && err.code === 'ABORTED') {
        return;
      }
      if (controller.signal.aborted) return;
      const isRetryableTransient =
        err instanceof CloudApiError && (err.code === 'RATE_LIMITED' || err.code === 'TIMEOUT');
      if (!isRetryableTransient) {
        setRemixed(null);
        setRemixedMeta(null);
      }
      setFallbackNotice(formatStoryRemixErrorNotice(err, false));
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  };

  const handleResetStory = () => {
    playSound('click');
    abortRef.current?.abort();
    abortRef.current = null;
    setRemixed(null);
    setRemixedMeta(null);
    setLoading(false);
    setFallbackNotice(null);
  };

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
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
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
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                showClues
                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
              }`}
            >
              <Highlighter className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              <span>{showClues ? 'Clues Shown' : 'Highlight Math Clues'}</span>
            </button>
            <SpeakButton text={activeScenario} lang={activeLanguage} />
            {canRemix && (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setRemixDrawerOpen((v) => !v);
                }}
                aria-expanded={remixDrawerOpen}
                aria-pressed={remixDrawerOpen}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                  remixDrawerOpen || remixed
                    ? 'border-teal-600 bg-teal-50 text-teal-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-teal-600/50 hover:bg-teal-50/70 hover:text-teal-900'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Remix this story</span>
              </button>
            )}
          </>
        )}
      </div>

      {open && (
        <div className="animate-step-pop mt-2 space-y-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="role-indigo rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              {problem.category}
            </span>
            {remixed && (
              <span className="rounded-full border border-teal-300 bg-teal-100 px-2 py-0.5 text-[10px] font-extrabold text-teal-900">
                {STORY_THEME_OPTIONS.find((t) => t.id === (remixedMeta?.theme ?? theme))?.label ?? 'Theme'} ·{' '}
                {READING_LEVEL_OPTIONS.find((l) => l.id === (remixedMeta?.readingLevel ?? readingLevel))?.label ??
                  'Standard'}
                {remixedMeta?.language === 'es' ? ' · Spanish (Español)' : ''}
              </span>
            )}
          </div>

          {canRemix && remixDrawerOpen && (
            <div className="space-y-2.5 rounded-xl border border-teal-200 bg-white/95 p-3">
              <div>
                <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
                  Theme
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STORY_THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setTheme(opt.id);
                      }}
                      aria-pressed={theme === opt.id}
                      className={`min-h-[44px] rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition ${
                        theme === opt.id
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-teal-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
                  Reading Level
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {READING_LEVEL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setReadingLevel(opt.id);
                      }}
                      aria-pressed={readingLevel === opt.id}
                      className={`min-h-[44px] rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition ${
                        readingLevel === opt.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-indigo-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
                  Language
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STORY_LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setLanguage(opt.id);
                      }}
                      aria-pressed={language === opt.id}
                      className={`min-h-[44px] rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition ${
                        language === opt.id
                          ? 'border-slate-800 bg-slate-800 text-white'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleFreshStory()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{loading ? 'Writing Story...' : 'Fresh Story'}</span>
                </button>

                {(remixed || fallbackNotice) && (
                  <button
                    type="button"
                    onClick={handleResetStory}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[var(--ink-muted)] transition hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Story</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {fallbackNotice && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950"
            >
              {fallbackNotice}
            </div>
          )}

          <p className="text-xs font-semibold leading-relaxed text-slate-900 sm:text-sm">
            {showClues ? renderHighlightedScenario(activeScenario, activeCluePhrases) : activeScenario}
          </p>

          {activeVocab.length > 0 && (
            <div className="rounded-xl border border-indigo-200 bg-white/90 px-3 py-2">
              <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-900">
                Math Words
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeVocab.map((item) => (
                  <span
                    key={item.term}
                    className="inline-flex flex-wrap items-baseline gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] text-indigo-950"
                  >
                    <strong className="font-extrabold">{item.term}:</strong>
                    <span className="font-medium">{item.definition}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {showClues && (
            <div className="mt-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950">
              Math Clue: {activeClueReason}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
