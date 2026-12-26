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
import { NumberBondSvg, TenFrameSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  GK_ADD_SUB_PRESETS,
  GK_STORY_ITEMS,
  formatStoryCountWord,
  generateGkUnit4SprintProblem,
  getGkAddSubFeedback,
  getGkUnit4SprintKey,
  solveGkAddSub,
  validateGkAddSub,
  type GkStoryItemSpec,
  type GkStoryOp,
  type GkUnit4SprintProblem,
  type GkUnit4Tab,
} from '../../math/gkAddSubStories.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildGkAddSubStoriesWorksheet } from './worksheet.ts';

interface AddSubStoriesStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Start / Whole', swatchClass: 'role-amber' },
  { label: 'Add / Take Away', swatchClass: 'role-rose' },
  { label: 'Total / Left Over', swatchClass: 'role-emerald' },
  { label: 'Number Bond Part', swatchClass: 'role-indigo' },
];

function parseTab(raw?: string): GkUnit4Tab {
  return raw === 'sub-stories' ? 'sub-stories' : 'add-stories';
}

function StoryMatSvg({
  op,
  a,
  b,
  itemId,
  revealPartB,
  revealAnswer,
}: {
  op: GkStoryOp;
  a: number;
  b: number;
  itemId: GkStoryItemSpec['id'];
  revealPartB: boolean;
  revealAnswer: boolean;
}) {
  const itemSpec = GK_STORY_ITEMS.find((x) => x.id === itemId) ?? GK_STORY_ITEMS[0];
  const totalShown = op === 'add' ? a + (revealPartB ? b : 0) : a;
  const answer = op === 'add' ? a + b : a - b;

  return (
    <div
      className="flex w-full max-w-[380px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role="img"
      aria-label={`Story mat for ${op === 'add' ? `${a} + ${b}` : `${a} - ${b}`} ${itemSpec.plural}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {op === 'add' ? 'Put-Together Mat' : 'Take-Away Mat'}
        </span>
        {revealAnswer ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            {op === 'add' ? `${a} + ${b} = ${answer}` : `${a} − ${b} = ${answer}`}
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-900">
            {op === 'add' ? `${a} + ${b} = ?` : `${a} − ${b} = ?`}
          </span>
        )}
      </div>

      <svg viewBox="0 0 320 132" className="h-32 w-full select-none" aria-hidden="true">
        <rect
          x="6"
          y="6"
          width="308"
          height="120"
          rx="14"
          fill="#faf7f2"
          stroke="#dfd7cb"
          strokeWidth="2"
        />
        {Array.from({ length: totalShown }, (_, idx) => {
          const col = idx % 5;
          const row = Math.floor(idx / 5);
          const cx = 42 + col * 58;
          const cy = 42 + row * 48;

          const isSecondAddPart = op === 'add' && idx >= a;
          const isCrossedOut = op === 'sub' && revealPartB && idx >= a - b;

          const fill = isSecondAddPart
            ? '#fb7185'
            : isCrossedOut
              ? '#e2e8f0'
              : '#f59e0b';
          const stroke = isSecondAddPart
            ? '#9f1239'
            : isCrossedOut
              ? '#94a3b8'
              : '#92400e';

          return (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="16" fill={fill} stroke={stroke} strokeWidth="2.4" />
              {itemId === 'apple' && <circle cx={cx} cy={cy + 1} r="7" fill="#ffffff" />}
              {itemId === 'block' && (
                <rect x={cx - 6} y={cy - 6} width="12" height="12" rx="2" fill="#ffffff" />
              )}
              {itemId === 'duck' && (
                <g>
                  <circle cx={cx - 1} cy={cy + 2} r="6" fill="#ffffff" />
                  <circle cx={cx + 4} cy={cy - 3} r="3.5" fill="#ffffff" />
                </g>
              )}
              {itemId === 'bird' && (
                <polygon
                  points={`${cx - 7},${cy + 4} ${cx},${cy - 6} ${cx + 7},${cy + 4}`}
                  fill="#ffffff"
                />
              )}
              {itemId === 'sticker' && (
                <polygon
                  points={`${cx},${cy - 8} ${cx + 2.5},${cy - 2.5} ${cx + 8.5},${cy - 2} ${cx + 4},${cy + 2} ${cx + 5.5},${cy + 8} ${cx},${cy + 4.5} ${cx - 5.5},${cy + 8} ${cx - 4},${cy + 2} ${cx - 8.5},${cy - 2} ${cx - 2.5},${cy - 2.5}`}
                  fill="#ffffff"
                />
              )}
              {isCrossedOut && (
                <line
                  x1={cx - 13}
                  y1={cy - 13}
                  x2={cx + 13}
                  y2={cy + 13}
                  stroke="#be123c"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function AddSubStoriesStudio({ params, updateParams }: AddSubStoriesStudioProps) {
  const [a, setA] = useState<number>(4);
  const [b, setB] = useState<number>(3);
  const [itemId, setItemId] = useState<GkStoryItemSpec['id']>('apple');

  // Custom Demo draft
  const [draftA, setDraftA] = useState<string>('4');
  const [draftB, setDraftB] = useState<string>('3');
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState<number>(0);

  // Guided state
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | GkUnit4Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<GkUnit4SprintProblem>(() =>
    generateGkUnit4SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const currentTabFromParams = parseTab(params.tab);
  const currentOp: GkStoryOp = currentTabFromParams === 'sub-stories' ? 'sub' : 'add';
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const sol = useMemo(() => {
    const check = validateGkAddSub(currentOp, a, b);
    if (check.valid) return solveGkAddSub(currentOp, a, b, itemId);
    return currentOp === 'add'
      ? solveGkAddSub('add', 4, 3, itemId)
      : solveGkAddSub('sub', 7, 3, itemId);
  }, [currentOp, a, b, itemId]);

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = sol.steps[speechStep] ?? sol.steps[0];
      return s ? `${s.title}. ${s.narration}` : sol.equationText;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      return `${sol.storyPrompt} Solve ${sol.questionEquationText}.`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    return `${sol.storyPrompt} ${sol.equationText}.`;
  }, [currentModeFromParams, sol, speechStep, guidedFeedback, sprintFeedback, sprintProblem]);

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
    if (currentModeFromParams === 'sprint' && !sprintSolved) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    return null;
  }, [currentModeFromParams, guidedDone, sprintSolved]);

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
  } = useStudioShell<GkUnit4Tab>({
    grade: 0,
    params,
    updateParams,
    buildWorksheet: buildGkAddSubStoriesWorksheet,
    defaultMode: 'explore',
    defaultTab: 'add-stories',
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

  const applyNumbers = useCallback(
    (nextOp: GkStoryOp, nextA: number, nextB: number, nextItem = itemId) => {
      const check = validateGkAddSub(nextOp, nextA, nextB);
      if (!check.valid) return false;
      setA(nextA);
      setB(nextB);
      setItemId(nextItem);
      setDraftA(String(nextA));
      setDraftB(String(nextB));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      return true;
    },
    [itemId, resetGuidedState, setAutoPlay, setDemoStep]
  );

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

  const handleTabChange = (nextTab: GkUnit4Tab) => {
    playSound('click');
    setTab(nextTab);
    if (nextTab === 'sub-stories') {
      applyNumbers('sub', 7, 3, itemId);
    } else {
      applyNumbers('add', 4, 3, itemId);
    }
  };

  const handleApplyCustom = () => {
    const numA = Number.parseInt(draftA.trim(), 10);
    const numB = Number.parseInt(draftB.trim(), 10);
    const check = validateGkAddSub(currentOp, numA, numB);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your numbers within 10.');
      return;
    }
    playSound('step');
    applyNumbers(currentOp, numA, numB);
  };

  const handleGuidedCheck = useCallback(
    (override?: string) => {
      if (guidedDone) return;
      const guess = override ?? guidedInput;
      const fb = getGkAddSubFeedback(guess, sol);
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
    [guidedDone, guidedInput, sol, playSound]
  );

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    const next = generateGkUnit4SprintProblem(tab);
    applyNumbers(next.solution.op, next.solution.a, next.solution.b, next.solution.itemId);
  };

  const handleSprintCheck = useCallback(
    (override?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const guess = override ?? sprintInput;
      const fb = getGkAddSubFeedback(guess, sprintProblem.solution);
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

  const handleNextSprint = (nextFilter: 'all' | GkUnit4Tab = sprintFilter) => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateGkUnit4SprintProblem(nextFilter, Math.random, getGkUnit4SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(() => {
    const itemSpec = GK_STORY_ITEMS.find((x) => x.id === itemId) ?? GK_STORY_ITEMS[0];
    return buildWordProblem({
      kind: 'gk-add-sub-stories',
      op: currentOp,
      a,
      b,
      itemWord: itemSpec.plural,
    });
  }, [currentOp, a, b, itemId]);

  const currentDemoStep = sol.steps[demoStep] ?? sol.steps[0];
  const hideAnswer =
    (mode === 'demo' && !currentDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const tenFrameCounts = (() => {
    if (currentOp === 'sub') {
      if (mode === 'demo') {
        if (!currentDemoStep.revealPartA) return { countA: 0, countB: 0 };
        if (!currentDemoStep.revealPartB) return { countA: sol.a, countB: 0 };
        if (!currentDemoStep.revealAnswer) return { countA: sol.a, countB: 0 };
        return { countA: sol.answer, countB: 0 };
      }
      if (mode === 'guided' && !guidedDone) {
        return { countA: sol.a, countB: 0 };
      }
      return { countA: sol.answer, countB: 0 };
    }

    if (mode === 'demo') {
      if (!currentDemoStep.revealPartA) return { countA: 0, countB: 0 };
      if (!currentDemoStep.revealPartB) return { countA: sol.a, countB: 0 };
      return { countA: sol.a, countB: sol.b };
    }
    return { countA: sol.a, countB: sol.b };
  })();

  return (
    <section className="@container mx-auto max-w-6xl space-y-4">
      <div className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-800">
              Kindergarten · Unit 4 · K.OA.A.1–2
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Addition &amp; Subtraction Stories Within 10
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
              aria-label="Unit 4 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'add-stories', label: 'Put Together (+)' },
                  { id: 'sub-stories', label: 'Take Away (−)' },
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
          title="Act Out Add-To & Take-Away Stories"
          steps={[
            {
              label: 'Put Together (+)',
              detail: 'Place the first group on the mat, add the second group, and count all together.',
              roleClass: 'role-amber',
            },
            {
              label: 'Take Away (−)',
              detail: 'Start with the whole group and cross out the part that leaves.',
              roleClass: 'role-rose',
            },
            {
              label: 'Check the Number Bond',
              detail: 'Parts join to make the whole; subtracting one part leaves the other part.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Read the story action carefully! Words like 'join' or 'in all' mean add (+), while 'fly away' or 'left' mean subtract (−)."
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
                <p
                  className={
                    earlyReaderMode
                      ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                      : 'text-sm font-bold text-[var(--ink)]'
                  }
                >
                  {sol.storyPrompt}
                </p>
                <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-black tabular-nums text-slate-900">
                  {hideAnswer ? sol.questionEquationText : sol.equationText}
                </span>
              </div>

              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex flex-wrap items-start justify-start gap-4 sm:justify-center">
                  <StoryMatSvg
                    op={currentOp}
                    a={sol.a}
                    b={sol.b}
                    itemId={itemId}
                    revealPartB={
                      mode === 'demo'
                        ? currentDemoStep.revealPartB
                        : mode === 'guided' && currentOp === 'sub'
                          ? guidedDone
                          : true
                    }
                    revealAnswer={!hideAnswer}
                  />
                  <TenFrameSvg
                    variant="10-frame"
                    countA={tenFrameCounts.countA}
                    countB={tenFrameCounts.countB}
                    hideCount={hideAnswer}
                  />
                  <NumberBondSvg
                    whole={hideAnswer && currentOp === 'add' ? null : currentOp === 'add' ? sol.answer : sol.a}
                    partA={currentOp === 'add' ? sol.a : sol.b}
                    partB={
                      hideAnswer && currentOp === 'sub'
                        ? null
                        : currentOp === 'add'
                          ? sol.b
                          : sol.answer
                    }
                    unknownSlot={hideAnswer ? (currentOp === 'add' ? 'whole' : 'partB') : null}
                  />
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
                      {sol.equationText} ({formatStoryCountWord(sol.answer, itemId)})
                    </div>
                    <SpeakButton
                      text={`${sol.storyPrompt} ${sol.equationText}.`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-950">
                        {currentOp === 'sub' ? 'Start:' : 'First:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyNumbers(currentOp, Math.max(currentOp === 'sub' ? b : 0, a - 1), b);
                        }}
                        aria-label="Decrease first number"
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
                          const maxA = currentOp === 'add' ? 10 - b : 10;
                          applyNumbers(currentOp, Math.min(maxA, a + 1), b);
                        }}
                        aria-label="Increase first number"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-rose-950">
                        {currentOp === 'sub' ? 'Take:' : 'Add:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyNumbers(currentOp, a, Math.max(0, b - 1));
                        }}
                        aria-label="Decrease second number"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-white text-rose-950 hover:bg-rose-50"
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
                          const maxB = currentOp === 'add' ? 10 - a : a;
                          applyNumbers(currentOp, a, Math.min(maxB, b + 1));
                        }}
                        aria-label="Increase second number"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-white text-rose-950 hover:bg-rose-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {GK_STORY_ITEMS.map((spec) => (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setItemId(spec.id);
                        }}
                        aria-pressed={itemId === spec.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold capitalize ${
                          itemId === spec.id
                            ? 'border-rose-700 bg-rose-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800'
                        }`}
                      >
                        {spec.plural}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Story Presets
                  </h2>
                  <div className="grid gap-2">
                    {GK_ADD_SUB_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setTab(preset.op === 'add' ? 'add-stories' : 'sub-stories');
                          applyNumbers(preset.op, preset.a, preset.b, preset.itemId);
                        }}
                        className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          currentOp === preset.op && a === preset.a && b === preset.b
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
                    <div className="text-xs font-extrabold text-slate-800">Custom Story (Within 10)</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftA}
                        onChange={(e) => setDraftA(e.target.value)}
                        aria-label="First number"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <span className="text-sm font-black">{currentOp === 'sub' ? '−' : '+'}</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftB}
                        onChange={(e) => setDraftB(e.target.value)}
                        aria-label="Second number"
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
                      text={`${sol.storyPrompt} Solve ${sol.questionEquationText}`}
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
                      {sol.storyPrompt}
                    </p>
                    <p className="mt-1 text-base font-black tabular-nums text-rose-900">
                      {sol.questionEquationText}
                    </p>

                    <div className="mt-2.5 grid grid-cols-6 gap-1">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                        <button
                          key={num}
                          type="button"
                          disabled={guidedDone}
                          onClick={() => handleGuidedCheck(String(num))}
                          className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-rose-50/70 text-sm font-black tabular-nums text-rose-950 hover:bg-rose-100 disabled:opacity-50"
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <input
                        ref={guidedInputRef}
                        type="text"
                        inputMode="numeric"
                        value={guidedInput}
                        disabled={guidedDone}
                        onChange={(e) => setGuidedInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleGuidedCheck();
                        }}
                        aria-label="Guided answer"
                        placeholder="?"
                        className="min-h-[56px] w-20 rounded-xl border-2 border-dashed border-rose-400/80 bg-rose-50 px-3 text-center text-base font-black tabular-nums text-rose-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleGuidedCheck()}
                        disabled={guidedDone}
                        className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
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
                  { id: 'all', label: 'All Stories' },
                  { id: 'add-stories', label: 'Put Together (+)' },
                  { id: 'sub-stories', label: 'Take Away (−)' },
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
                <div className="flex flex-wrap justify-start gap-4 sm:justify-center">
                  {sprintProblem.solution.op === 'add' ? (
                    <TenFrameSvg
                      variant="10-frame"
                      countA={sprintProblem.solution.a}
                      countB={sprintProblem.solution.b}
                      hideCount={!sprintSolved}
                    />
                  ) : (
                    <>
                      <StoryMatSvg
                        op="sub"
                        a={sprintProblem.solution.a}
                        b={sprintProblem.solution.b}
                        itemId={sprintProblem.solution.itemId}
                        revealPartB={sprintSolved}
                        revealAnswer={sprintSolved}
                      />
                      <NumberBondSvg
                        whole={sprintProblem.solution.a}
                        partA={sprintProblem.solution.b}
                        partB={sprintSolved ? sprintProblem.solution.answer : null}
                        unknownSlot={sprintSolved ? null : 'partB'}
                      />
                    </>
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

                <div className="grid grid-cols-6 gap-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      disabled={sprintSolved}
                      onClick={() => handleSprintCheck(String(num))}
                      className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-white text-sm font-black tabular-nums text-rose-950 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {num}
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
