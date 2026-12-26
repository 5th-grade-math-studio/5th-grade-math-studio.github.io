import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { EarlyReaderToggle } from '../../components/EarlyReaderToggle.tsx';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { OpenNumberLineSvg, TenFrameSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  GK_COMPARE_PRESETS,
  formatCompareMoreWord,
  generateGkUnit2SprintProblem,
  getCompareChoiceFeedback,
  getCompareNumericFeedback,
  getGkUnit2SprintKey,
  solveCompareNumbers,
  validateComparePair,
  type CompareRelation,
  type CompareSymbol,
  type GkUnit2SprintProblem,
  type GkUnit2Tab,
} from '../../math/gkCompareNumbers.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildGkCompareNumbersWorksheet } from './worksheet.ts';

interface CompareNumbersStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Group A (First)', swatchClass: 'role-amber' },
  { label: 'Group B (Second)', swatchClass: 'role-indigo' },
  { label: 'Match / Result', swatchClass: 'role-emerald' },
  { label: 'Extra Left Over', swatchClass: 'role-rose' },
];

function parseTab(raw?: string): GkUnit2Tab {
  return raw === 'compare-numerals' ? 'compare-numerals' : 'compare-groups';
}

function CompareMatchingLinesSvg({
  a,
  b,
  itemA,
  itemB,
  showMatchLines,
  hideCounts,
  spacedWiderB = false,
}: {
  a: number;
  b: number;
  itemA: string;
  itemB: string;
  showMatchLines: boolean;
  hideCounts: boolean;
  spacedWiderB?: boolean;
}) {
  const matched = Math.min(a, b);
  const stepA = 25;
  const stepB = spacedWiderB ? 30 : 25;
  const startX = 24;

  return (
    <div
      className="flex w-full max-w-[380px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role="img"
      aria-label={`Group A has ${hideCounts ? 'unknown' : a} ${itemA} and Group B has ${hideCounts ? 'unknown' : b} ${itemB}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          One-to-One Matching Mat
        </span>
        {hideCounts ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
            Compare: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            {a} vs. {b}
          </span>
        )}
      </div>

      <svg viewBox="0 0 340 156" className="h-40 w-full select-none" aria-hidden="true">
        <rect
          x="6"
          y="6"
          width="328"
          height="144"
          rx="14"
          fill="#faf7f2"
          stroke="#dfd7cb"
          strokeWidth="2"
        />

        {/* Labels */}
        <text x="16" y="25" fontSize="11" fontWeight="800" fill="#92400e">
          Group A ({itemA}): {hideCounts ? '?' : a}
        </text>
        <text x="16" y="140" fontSize="11" fontWeight="800" fill="#3730a3">
          Group B ({itemB}): {hideCounts ? '?' : b}
        </text>

        {/* Matching dashed lines */}
        {showMatchLines &&
          Array.from({ length: matched }, (_, i) => {
            const x1 = startX + i * stepA;
            const x2 = startX + i * stepB;
            return (
              <line
                key={`line-${i}`}
                x1={x1}
                y1="56"
                x2={x2}
                y2="100"
                stroke="#10b981"
                strokeWidth="2.4"
                strokeDasharray="4 3"
              />
            );
          })}

        {/* Group A objects */}
        {Array.from({ length: a }, (_, i) => {
          const cx = startX + i * stepA;
          const extra = showMatchLines && i >= matched;
          return (
            <circle
              key={`a-${i}`}
              cx={cx}
              cy="46"
              r="10"
              fill={extra ? '#fb7185' : '#f59e0b'}
              stroke={extra ? '#9f1239' : '#92400e'}
              strokeWidth="2.2"
            />
          );
        })}

        {/* Group B objects */}
        {Array.from({ length: b }, (_, i) => {
          const cx = startX + i * stepB;
          const extra = showMatchLines && i >= matched;
          return (
            <rect
              key={`b-${i}`}
              x={cx - 9}
              y="100"
              width="18"
              height="18"
              rx="4"
              fill={extra ? '#fb7185' : '#6366f1'}
              stroke={extra ? '#9f1239' : '#3730a3'}
              strokeWidth="2.2"
            />
          );
        })}
      </svg>
    </div>
  );
}

export function CompareNumbersStudio({ params, updateParams }: CompareNumbersStudioProps) {
  const [a, setA] = useState<number>(6);
  const [b, setB] = useState<number>(4);
  const [itemA, setItemA] = useState<string>('bears');
  const [itemB, setItemB] = useState<string>('frogs');
  const [showMatchLines, setShowMatchLines] = useState<boolean>(true);
  const [spacedWiderB, setSpacedWiderB] = useState<boolean>(false);

  // Custom Demo draft
  const [draftA, setDraftA] = useState<string>('6');
  const [draftB, setDraftB] = useState<string>('4');
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState<number>(0);

  // Guided state
  const [guidedNumMode, setGuidedNumMode] = useState<'choice' | 'greater'>('choice');
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | GkUnit2Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<GkUnit2SprintProblem>(() =>
    generateGkUnit2SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const sol = useMemo(() => {
    const check = validateComparePair(a, b);
    if (check.valid) return solveCompareNumbers(a, b, itemA, itemB);
    return solveCompareNumbers(6, 4, 'bears', 'frogs');
  }, [a, b, itemA, itemB]);

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = sol.steps[speechStep] ?? sol.steps[0];
      return s ? `${s.title}. ${s.narration}` : sol.equationText;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'compare-numerals' && guidedNumMode === 'greater' && a !== b) {
        return `Compare ${a} and ${b}. Which number is greater?`;
      }
      if (currentTabFromParams === 'compare-numerals') {
        return `Compare the numbers ${a} and ${b}. Is ${a} greater than, less than, or equal to ${b}?`;
      }
      return `Compare ${itemA} and ${itemB}. Does Group A have more, fewer, or the same?`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    return `${sol.equationText}. ${sol.steps[2].narration}`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    sol,
    speechStep,
    guidedFeedback,
    guidedNumMode,
    a,
    b,
    itemA,
    itemB,
    sprintFeedback,
    sprintProblem,
  ]);

  const checkGuidedRef = useRef<(override?: string) => void>(() => {});
  const checkSprintRef = useRef<(override?: string) => void>(() => {});

  const keypadHandler = useMemo(() => {
    if (currentModeFromParams === 'guided' && !guidedDone) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkGuidedRef.current();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    if (
      currentModeFromParams === 'sprint' &&
      !sprintSolved &&
      sprintProblem.kind === 'compare-greater-number'
    ) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    return null;
  }, [currentModeFromParams, guidedDone, sprintSolved, sprintProblem.kind]);

  const {
    mode,
    setMode,
    tab,
    setTab,
    demoStep,
    setDemoStep,
    autoPlay,
    setAutoPlay,
    speed,
    setSpeed,
    stepDemoPrev,
    stepDemoNext,
    resetDemo,
    earlyReaderMode,
    setEarlyReaderMode,
    triggerPrint,
    triggerDownloadPdf,
    pdfLoading,
    pdfNotice,
    printOverlay,
    playSound,
  } = useStudioShell<GkUnit2Tab>({
    grade: 0,
    params,
    updateParams,
    buildWorksheet: buildGkCompareNumbersWorksheet,
    defaultMode: 'explore',
    defaultTab: 'compare-groups',
    parseTab,
    demoStepCount: sol.steps.length,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  const resetGuidedState = useCallback(() => {
    setGuidedInput('');
    setGuidedShowStep(false);
    setGuidedDone(false);
    setGuidedFeedback(null);
  }, []);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    setCustomError(null);
    resetGuidedState();
    setSprintInput('');
    setSprintFeedback(null);
    sprintCheckLockRef.current = false;
    setSprintSolved(false);
  };

  const handleTabChange = (nextTab: GkUnit2Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const applyPair = useCallback(
    (nextA: number, nextB: number, nextItemA = itemA, nextItemB = itemB, wider = false) => {
      const check = validateComparePair(nextA, nextB);
      if (!check.valid) return;
      setA(nextA);
      setB(nextB);
      setItemA(nextItemA);
      setItemB(nextItemB);
      setSpacedWiderB(wider);
      setDraftA(String(nextA));
      setDraftB(String(nextB));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
    },
    [itemA, itemB, resetGuidedState, setAutoPlay, setDemoStep]
  );

  const handleApplyCustom = () => {
    const numA = Number.parseInt(draftA.trim(), 10);
    const numB = Number.parseInt(draftB.trim(), 10);
    const check = validateComparePair(numA, numB);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Keep both numbers from 1 to 10.');
      return;
    }
    playSound('step');
    applyPair(numA, numB);
  };

  const handleGuidedChoice = (choice: CompareRelation | CompareSymbol) => {
    if (guidedDone) return;
    const fb = getCompareChoiceFeedback(choice, sol, spacedWiderB);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  };

  const handleGuidedNumericCheck = useCallback(
    (override?: string) => {
      if (guidedDone) return;
      const guess = override ?? guidedInput;
      const targetKind = tab === 'compare-numerals' && guidedNumMode === 'greater' && a !== b ? 'greater' : 'difference';
      const expected = targetKind === 'greater' ? sol.greaterValue : sol.extraCount;
      const fb = getCompareNumericFeedback(guess, expected, sol, targetKind);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedInput(guess);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    },
    [guidedDone, guidedInput, tab, guidedNumMode, a, b, sol, playSound]
  );

  checkGuidedRef.current = handleGuidedNumericCheck;

  const handleNextGuided = () => {
    playSound('click');
    const next = generateGkUnit2SprintProblem(tab);
    setGuidedNumMode(next.kind === 'compare-greater-number' ? 'greater' : 'choice');
    applyPair(
      next.solution.a,
      next.solution.b,
      next.solution.itemA,
      next.solution.itemB,
      next.kind === 'compare-groups-choice' ? next.spacedWiderB : false
    );
  };

  const handleSprintCheck = useCallback(
    (override?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const guess = override ?? sprintInput;
      const fb =
        sprintProblem.kind === 'compare-greater-number'
          ? getCompareNumericFeedback(
              guess,
              Number(sprintProblem.answer),
              sprintProblem.solution,
              sprintProblem.targetKind
            )
          : getCompareChoiceFeedback(
              guess,
              sprintProblem.solution,
              sprintProblem.kind === 'compare-groups-choice' ? sprintProblem.spacedWiderB : false
            );

      if (fb.ok) {
        sprintCheckLockRef.current = true;
        playSound('correct');
        setSprintSolved(true);
        setSprintInput(guess);
        setSprintFeedback({ kind: 'ok', text: fb.message });
        setSprintStats((prev) => ({
          score: prev.score + 20,
          streak: prev.streak + 1,
          attempts: prev.attempts + 1,
          correct: prev.correct + 1,
          solved: prev.solved + 1,
        }));
      } else {
        playSound('nudge');
        setSprintFeedback({ kind: 'err', text: fb.message });
        if (fb.kind !== 'invalid') {
          setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
        }
      }
    },
    [sprintSolved, sprintInput, sprintProblem, playSound]
  );

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprint = (nextFilter: 'all' | GkUnit2Tab = sprintFilter) => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateGkUnit2SprintProblem(nextFilter, Math.random, getGkUnit2SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(
    () =>
      buildWordProblem({
        kind: 'gk-compare-numbers',
        sub: tab === 'compare-numerals' ? 'compare-numerals' : 'compare-groups',
        a,
        b,
        itemA,
        itemB,
      }),
    [tab, a, b, itemA, itemB]
  );

  const currentDemoStep = sol.steps[demoStep] ?? sol.steps[0];
  const hideCompareAnswer =
    (mode === 'demo' && !currentDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const guidedPrompt =
    tab === 'compare-numerals' && guidedNumMode === 'greater' && a !== b
      ? `Compare ${a} and ${b}. Which number is GREATER (more)?`
      : tab === 'compare-numerals'
        ? `Compare ${a} and ${b}. Pick >, <, or =.`
        : `Compare Group A (${itemA}) to Group B (${itemB}). Does Group A have MORE, FEWER, or the SAME?`;

  return (
    <section className="@container mx-auto max-w-6xl space-y-4">
      <div className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-800">
              Kindergarten · Unit 2 · K.CC.C.6–7
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Comparing Groups &amp; Numbers 1–10
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EarlyReaderToggle
              enabled={earlyReaderMode}
              onToggle={() => {
                playSound('click');
                setEarlyReaderMode(!earlyReaderMode);
              }}
              accent="rose"
            />
            <div
              role="tablist"
              aria-label="Unit 2 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'compare-groups', label: 'Compare Groups' },
                  { id: 'compare-numerals', label: 'Compare Numerals' },
                ] as const
              ).map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(t.id)}
                    className={`min-h-[44px] cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? 'bg-rose-700 text-white shadow-xs hover:bg-rose-800'
                        : 'text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <ModeSwitcher
          mode={mode}
          onChange={handleModeChange}
          colorKey={COLOR_KEY}
          onPrintWorksheet={triggerPrint}
          onDownloadPdf={() => {
            void triggerDownloadPdf();
          }}
          pdfLoading={pdfLoading}
          pdfNotice={pdfNotice}
        />

        <QuickTipCard
          title="Match One-to-One & Compare Numbers"
          steps={[
            {
              label: 'Match Pairs First',
              detail: 'Line up one object from Group A with one from Group B to see which group has extras.',
              roleClass: 'role-emerald',
            },
            {
              label: 'More, Fewer, Same',
              detail: 'The group with extras has MORE. The group that runs out first has FEWER.',
              roleClass: 'role-amber',
            },
            {
              label: 'Compare Numerals',
              detail: 'Numbers farther right on the 0–10 line are greater (>).',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="A row spread out wider does NOT always have more! Always match pairs one-to-one or count both groups."
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyProblem} />
          </div>
        )}

        {mode !== 'sprint' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_350px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-black tabular-nums text-slate-900">
                  {hideCompareAnswer ? sol.questionText : sol.equationText}
                </span>

                {tab === 'compare-groups' && mode === 'explore' && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setShowMatchLines((v) => !v);
                      }}
                      aria-pressed={showMatchLines}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                        showMatchLines
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-[var(--border-warm)] bg-white text-slate-800'
                      }`}
                    >
                      {showMatchLines ? 'Hide Match Lines' : 'Show Match Lines'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setSpacedWiderB((v) => !v);
                      }}
                      aria-pressed={spacedWiderB}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                        spacedWiderB
                          ? 'border-rose-600 bg-rose-50 text-rose-950'
                          : 'border-[var(--border-warm)] bg-white text-slate-800'
                      }`}
                    >
                      Spread Group B
                    </button>
                  </div>
                )}
              </div>

              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex flex-wrap items-start justify-start gap-4 sm:justify-center">
                  {tab === 'compare-groups' ? (
                    <>
                      <CompareMatchingLinesSvg
                        a={a}
                        b={b}
                        itemA={itemA}
                        itemB={itemB}
                        showMatchLines={
                          mode === 'demo' ? currentDemoStep.revealMatchLines : showMatchLines
                        }
                        hideCounts={
                          (mode === 'demo' && !currentDemoStep.revealCounts) ||
                          (mode === 'guided' && !guidedDone)
                        }
                        spacedWiderB={spacedWiderB}
                      />
                      <div className="flex flex-col gap-2">
                        <TenFrameSvg
                          variant="10-frame"
                          countA={a}
                          hideCount={hideCompareAnswer}
                          ariaLabel={`Group A 10-frame with ${a} counters`}
                        />
                        <TenFrameSvg
                          variant="10-frame"
                          countA={0}
                          countB={b}
                          hideCount={hideCompareAnswer}
                          ariaLabel={`Group B 10-frame with ${b} counters`}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex w-full flex-col items-center gap-4">
                      <div className="flex flex-wrap items-center justify-center gap-4">
                        <TenFrameSvg
                          variant="10-frame"
                          countA={a}
                          hideCount={false}
                          ariaLabel={`First number ${a}`}
                        />
                        <TenFrameSvg
                          variant="10-frame"
                          countA={0}
                          countB={b}
                          hideCount={false}
                          ariaLabel={`Second number ${b}`}
                        />
                      </div>
                      <OpenNumberLineSvg
                        range="0-10"
                        start={sol.lesserValue}
                        jumps={
                          sol.extraCount > 0
                            ? [{ delta: sol.extraCount, label: `+${sol.extraCount}` }]
                            : []
                        }
                        hideTarget={hideCompareAnswer}
                      />
                    </div>
                  )}
                </div>
              </div>

              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`tabular-nums text-rose-950 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug sm:text-lg'
                          : 'text-sm font-bold'
                      }`}
                    >
                      {sol.equationText} ·{' '}
                      {sol.relation === 'same'
                        ? 'Same amount!'
                        : sol.relation === 'more'
                          ? `${formatCompareMoreWord(sol.extraCount)} in Group A`
                          : `${sol.extraCount} fewer in Group A`}
                    </div>
                    <SpeakButton
                      text={sol.steps[2].narration}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-950">Group A:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPair(Math.max(1, a - 1), b);
                        }}
                        aria-label="Decrease Group A"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                        {a}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPair(Math.min(10, a + 1), b);
                        }}
                        aria-label="Increase Group A"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-indigo-950">Group B:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPair(a, Math.max(1, b - 1));
                        }}
                        aria-label="Decrease Group B"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950 hover:bg-indigo-50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                        {b}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPair(a, Math.min(10, b + 1));
                        }}
                        aria-label="Increase Group B"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950 hover:bg-indigo-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Compare Presets
                  </h2>
                  <div className="grid gap-2">
                    {GK_COMPARE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setTab(preset.tab);
                          applyPair(
                            preset.a,
                            preset.b,
                            preset.itemA,
                            preset.itemB,
                            Boolean(preset.spacedWiderB)
                          );
                        }}
                        className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          a === preset.a && b === preset.b && tab === preset.tab
                            ? 'border-rose-600 bg-rose-50 text-rose-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-rose-50/40'
                        }`}
                      >
                        <div className="text-xs font-black">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {preset.note}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-rose-900">
                      Step {currentDemoStep.stepNumber} of {sol.steps.length}
                    </span>
                    <SpeakButton
                      text={`${currentDemoStep.title}. ${currentDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-rose-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentDemoStep.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }`}
                    >
                      {currentDemoStep.narration}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={stepDemoPrev}
                      disabled={demoStep <= 0}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={stepDemoNext}
                      disabled={demoStep >= sol.steps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-rose-700 px-2.5 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-rose-500 bg-rose-50 px-3 text-xs font-extrabold text-rose-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink-muted)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        aria-pressed={speed === sp}
                        className={`min-h-[44px] min-w-[44px] flex-1 cursor-pointer rounded-xl border text-xs font-extrabold capitalize ${
                          speed === sp
                            ? 'border-rose-700 bg-rose-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Numbers (1–10)</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftA}
                        onChange={(e) => setDraftA(e.target.value)}
                        aria-label="First compare number"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <span className="text-xs font-black text-slate-600">vs</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftB}
                        onChange={(e) => setDraftB(e.target.value)}
                        aria-label="Second compare number"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCustom}
                        className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800"
                      >
                        Load
                      </button>
                    </div>
                    {customError && (
                      <p className="text-xs font-bold text-rose-700" role="alert">
                        {customError}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-rose-900">
                      Guided Practice
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-rose-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-bold text-[var(--ink)]'
                      }
                    >
                      {guidedPrompt}
                    </p>

                    {tab === 'compare-numerals' && guidedNumMode === 'greater' && a !== b ? (
                      <div className="mt-2.5 space-y-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          {[a, b].map((val) => (
                            <button
                              key={val}
                              type="button"
                              disabled={guidedDone}
                              onClick={() => handleGuidedNumericCheck(String(val))}
                              className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-rose-50/70 text-lg font-black tabular-nums text-rose-950 hover:bg-rose-100 disabled:opacity-50"
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="numeric"
                            value={guidedInput}
                            disabled={guidedDone}
                            onChange={(e) => setGuidedInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleGuidedNumericCheck();
                            }}
                            aria-label="Greater number answer"
                            placeholder="?"
                            className="min-h-[56px] w-20 rounded-xl border-2 border-dashed border-rose-400/80 bg-rose-50 px-3 text-center text-base font-black tabular-nums text-rose-950"
                          />
                          <button
                            type="button"
                            onClick={() => handleGuidedNumericCheck()}
                            disabled={guidedDone}
                            className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Check
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-2.5">
                        <div className="grid grid-cols-3 gap-2">
                          {(tab === 'compare-numerals'
                            ? ([
                                { id: '>', label: '> Greater' },
                                { id: '<', label: '< Less' },
                                { id: '=', label: '= Same' },
                              ] as const)
                            : ([
                                { id: 'more', label: 'More' },
                                { id: 'fewer', label: 'Fewer' },
                                { id: 'same', label: 'Same' },
                              ] as const)
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={guidedDone}
                              onClick={() => handleGuidedChoice(opt.id)}
                              className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-rose-50/70 px-2 text-xs font-black text-rose-950 hover:bg-rose-100 disabled:opacity-50 sm:text-sm"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        <div className="border-t border-slate-200 pt-2">
                          <label className="block text-[11px] font-bold text-slate-700">
                            How many more is {sol.greaterValue} than {sol.lesserValue}?
                          </label>
                          <div className="mt-1.5 flex items-center gap-2">
                            <input
                              ref={guidedInputRef}
                              type="text"
                              inputMode="numeric"
                              value={guidedInput}
                              disabled={guidedDone}
                              onChange={(e) => setGuidedInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleGuidedNumericCheck();
                              }}
                              aria-label="How many more"
                              placeholder="?"
                              className="min-h-[56px] w-20 rounded-xl border-2 border-dashed border-rose-400/80 bg-rose-50 px-3 text-center text-base font-black tabular-nums text-rose-950"
                            />
                            <button
                              type="button"
                              onClick={() => handleGuidedNumericCheck()}
                              disabled={guidedDone}
                              className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Check Difference
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedShowStep((v) => !v);
                      }}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      New Problem
                    </button>
                  </div>

                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {sol.guidedHint}
                    </div>
                  )}

                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-black' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span>{guidedFeedback.text}</span>
                      <SpeakButton
                        text={guidedFeedback.text}
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SPRINT MODE */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All Topics' },
                  { id: 'compare-groups', label: 'Compare Groups' },
                  { id: 'compare-numerals', label: 'Compare Numerals' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    handleNextSprint(f.id);
                  }}
                  aria-pressed={sprintFilter === f.id}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                    sprintFilter === f.id
                      ? 'border-rose-700 bg-rose-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 rounded-2xl border border-[var(--border-warm)] bg-white p-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex justify-start sm:justify-center">
                  {sprintProblem.kind === 'compare-groups-choice' ? (
                    <CompareMatchingLinesSvg
                      a={sprintProblem.solution.a}
                      b={sprintProblem.solution.b}
                      itemA={sprintProblem.solution.itemA}
                      itemB={sprintProblem.solution.itemB}
                      showMatchLines={sprintSolved}
                      hideCounts={!sprintSolved}
                      spacedWiderB={sprintProblem.spacedWiderB}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex flex-wrap justify-center gap-3">
                        <TenFrameSvg
                          variant="10-frame"
                          countA={sprintProblem.solution.a}
                          hideCount={false}
                        />
                        <TenFrameSvg
                          variant="10-frame"
                          countA={0}
                          countB={sprintProblem.solution.b}
                          hideCount={false}
                        />
                      </div>
                      <OpenNumberLineSvg
                        range="0-10"
                        start={sprintProblem.solution.lesserValue}
                        jumps={
                          sprintProblem.solution.extraCount > 0
                            ? [
                                {
                                  delta: sprintProblem.solution.extraCount,
                                  label: `+${sprintProblem.solution.extraCount}`,
                                },
                              ]
                            : []
                        }
                        hideTarget={!sprintSolved}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-sm font-bold text-[var(--ink)]'
                    }
                  >
                    {sprintProblem.prompt}
                  </h2>
                  <SpeakButton
                    text={sprintProblem.prompt}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>

                {sprintProblem.kind === 'compare-greater-number' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {[sprintProblem.solution.a, sprintProblem.solution.b].map((val) => (
                        <button
                          key={val}
                          type="button"
                          disabled={sprintSolved}
                          onClick={() => handleSprintCheck(String(val))}
                          className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-white text-lg font-black tabular-nums text-rose-950 hover:bg-rose-50 disabled:opacity-50"
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={sprintInputRef}
                        type="text"
                        inputMode="numeric"
                        value={sprintInput}
                        disabled={sprintSolved}
                        onChange={(e) => setSprintInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSprintCheck();
                        }}
                        aria-label="Sprint answer"
                        placeholder="?"
                        className="min-h-[56px] w-20 rounded-xl border-2 border-dashed border-rose-400/80 bg-rose-50 px-3 text-center text-base font-black tabular-nums text-rose-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleSprintCheck()}
                        disabled={sprintSolved}
                        className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {(sprintProblem.kind === 'compare-numerals-symbol'
                      ? ([
                          { id: '>', label: '> Greater' },
                          { id: '<', label: '< Less' },
                          { id: '=', label: '= Same' },
                        ] as const)
                      : ([
                          { id: 'more', label: 'More' },
                          { id: 'fewer', label: 'Fewer' },
                          { id: 'same', label: 'Same' },
                        ] as const)
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={sprintSolved}
                        onClick={() => handleSprintCheck(opt.id)}
                        className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-white px-2 text-xs font-black text-rose-950 hover:bg-rose-50 disabled:opacity-50 sm:text-sm"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {sprintFeedback && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      earlyReaderMode ? 'text-sm font-black' : 'text-xs font-bold'
                    } ${
                      sprintFeedback.kind === 'ok'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                    <span>{sprintFeedback.text}</span>
                    <SpeakButton
                      text={sprintFeedback.text}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleNextSprint()}
                  className="inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-rose-50/50"
                >
                  <Dices className="h-4 w-4" />
                  Next Sprint Problem
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {printOverlay}
    </section>
  );
}
