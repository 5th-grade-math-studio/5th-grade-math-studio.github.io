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
import { BaseTenBlocksSvg, NumberBondSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  ADD_SUB_100_PRESETS,
  STORY_100_PRESETS,
  formatTensOnesWord,
  generateG2Unit2SprintProblem,
  getAddSub100Feedback,
  getG2Unit2SprintKey,
  getStory100Feedback,
  solveAddSub100,
  validateAddSub100,
  type AddSub100Op,
  type G2Unit2SprintProblem,
  type G2Unit2Tab,
} from '../../math/g2AddSub100.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildG2AddSub100Worksheet } from './worksheet.ts';

interface AddSub100StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Hundreds', swatchClass: 'role-slate' },
  { label: 'Tens', swatchClass: 'role-amber' },
  { label: 'Ones', swatchClass: 'role-emerald' },
  { label: 'Regroup 10', swatchClass: 'role-indigo' },
];

function parseTab(raw?: string): G2Unit2Tab {
  return raw === 'stories' ? 'stories' : 'base-ten';
}

function parseOp(raw?: string): AddSub100Op {
  return raw === 'sub' ? 'sub' : 'add';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function AddSub100Studio({ params, updateParams }: AddSub100StudioProps) {
  const [op, setOp] = useState<AddSub100Op>(() => parseOp(params.op));
  const [a, setA] = useState<number>(() => parseBoundedInt(params.a, 37, 0, 99));
  const [b, setB] = useState<number>(() => parseBoundedInt(params.b, 28, 0, 99));
  const [exploreBundled, setExploreBundled] = useState(false);

  const [draftA, setDraftA] = useState(() => String(parseBoundedInt(params.a, 37, 0, 99)));
  const [draftB, setDraftB] = useState(() => String(parseBoundedInt(params.b, 28, 0, 99)));
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);

  // Stories tab state
  const [storyIdx, setStoryIdx] = useState(0);

  // Guided state
  const [guidedStepIdx, setGuidedStepIdx] = useState<0 | 1 | 2>(0);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | G2Unit2Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G2Unit2SprintProblem>(() =>
    generateG2Unit2SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const baseTenSol = useMemo(() => {
    const check = validateAddSub100(op, a, b);
    if (check.valid) return solveAddSub100(op, a, b);
    return solveAddSub100('add', 37, 28);
  }, [op, a, b]);

  const activeStory = STORY_100_PRESETS[storyIdx] ?? STORY_100_PRESETS[0];

  const storyDemoSteps = useMemo(() => {
    const isWholeUnknown = activeStory.unknownSlot === 'whole';
    return [
      {
        stepNumber: 1,
        title: 'Find the Whole and Parts',
        narration: isWholeUnknown
          ? `We know both parts (${activeStory.partA} and ${activeStory.partB}) and need the whole.`
          : `The whole is ${activeStory.whole} and one known part is ${activeStory.partA ?? activeStory.partB}.`,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: isWholeUnknown ? 'Combine the parts (+)' : 'Find the missing part (−)',
        narration: `Write the matching equation: ${activeStory.equationHint}.`,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Verify the Number Bond',
        narration: `The missing value is ${activeStory.answer}! Check that both parts add up to the whole.`,
        revealAnswer: true,
      },
    ];
  }, [activeStory]);

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoStepCount =
    currentTabFromParams === 'stories' ? storyDemoSteps.length : baseTenSol.steps.length;

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      if (currentTabFromParams === 'stories') {
        const s = storyDemoSteps[speechStep] ?? storyDemoSteps[0];
        return s ? `${s.title}. ${s.narration}` : activeStory.prompt;
      }
      const s = baseTenSol.steps[speechStep] ?? baseTenSol.steps[0];
      return s ? `${s.title}. ${s.narration}` : baseTenSol.equationText;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'stories') return activeStory.prompt;
      const gs = baseTenSol.steps[guidedStepIdx] ?? baseTenSol.steps[0];
      return `${gs.promptTitle}. ${gs.promptTip}`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'stories') {
      return activeStory.prompt;
    }
    return `${baseTenSol.equationText}. ${formatTensOnesWord(baseTenSol.finalTens, 'ten')} and ${formatTensOnesWord(baseTenSol.finalOnes, 'one')}.`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    storyDemoSteps,
    baseTenSol,
    speechStep,
    activeStory,
    guidedFeedback,
    guidedStepIdx,
    sprintFeedback,
    sprintProblem,
  ]);

  const checkGuidedRef = useRef<() => void>(() => {});
  const checkSprintRef = useRef<() => void>(() => {});

  const keypadHandler = useMemo(() => {
    if (currentModeFromParams === 'guided' && !guidedDone) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkGuidedRef.current();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 3 ? v + key : v));
      };
    }
    if (currentModeFromParams === 'sprint' && !sprintSolved) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 3 ? v + key : v));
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
  } = useStudioShell<G2Unit2Tab>({
    grade: 2,
    params,
    updateParams,
    buildWorksheet: buildG2AddSub100Worksheet,
    defaultMode: 'explore',
    defaultTab: 'base-ten',
    parseTab,
    demoStepCount,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  const resetGuidedState = useCallback(() => {
    setGuidedStepIdx(0);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowStep(false);
    setGuidedDone(false);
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
    setSprintSolved(false);
  };

  const handleTabChange = (nextTab: G2Unit2Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const applyValues = useCallback(
    (nextOp: AddSub100Op, nextA: number, nextB: number) => {
      const check = validateAddSub100(nextOp, nextA, nextB);
      if (!check.valid) return false;
      setOp(nextOp);
      setA(nextA);
      setB(nextB);
      setDraftA(String(nextA));
      setDraftB(String(nextB));
      setExploreBundled(false);
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({ op: nextOp, a: String(nextA), b: String(nextB) });
      return true;
    },
    [resetGuidedState, setAutoPlay, setDemoStep, updateParams]
  );

  const handleApplyCustom = () => {
    const numA = Number.parseInt(draftA.trim(), 10);
    const numB = Number.parseInt(draftB.trim(), 10);
    const check = validateAddSub100(op, numA, numB);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your numbers.');
      return;
    }
    playSound('step');
    applyValues(op, numA, numB);
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    if (tab === 'stories') {
      const fb = getStory100Feedback(guidedInput, activeStory);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: `${fb.message} Answer: ${activeStory.answer}.` });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    const stepDef = baseTenSol.steps[guidedStepIdx];
    const trimmed = guidedInput.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: 'Enter a whole number first.' });
      return;
    }

    if (guidedStepIdx === 2) {
      const fb = getAddSub100Feedback(trimmed, baseTenSol);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    const guess = Number.parseInt(trimmed, 10);
    if (guess === stepDef.expectedInput) {
      playSound('correct');
      setGuidedFeedback({ kind: 'ok', text: `Nice! ${stepDef.narration}` });
      setGuidedStepIdx((prev) => (prev === 0 ? 1 : 2));
      setGuidedInput('');
      setGuidedShowStep(false);
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: stepDef.promptTip });
    }
  }, [guidedDone, tab, guidedInput, activeStory, baseTenSol, guidedStepIdx, playSound]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    if (tab === 'stories') {
      setStoryIdx((prev) => (prev + 1) % STORY_100_PRESETS.length);
      resetGuidedState();
      return;
    }
    const next = generateG2Unit2SprintProblem('base-ten');
    if (next.kind === 'base-ten') {
      applyValues(next.solution.op, next.solution.a, next.solution.b);
    }
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintSolved) return;
    const fb =
      sprintProblem.kind === 'base-ten'
        ? getAddSub100Feedback(sprintInput, sprintProblem.solution)
        : getStory100Feedback(sprintInput, sprintProblem.story);

    if (fb.ok) {
      playSound('correct');
      setSprintSolved(true);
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
  }, [sprintSolved, sprintProblem, sprintInput, playSound]);

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprint = () => {
    playSound('click');
    setSprintProblem((prev) =>
      generateG2Unit2SprintProblem(sprintFilter, Math.random, getG2Unit2SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyContext = useMemo(() => {
    if (tab === 'stories') {
      const partVal = activeStory.partA ?? activeStory.partB ?? 25;
      if (activeStory.unknownSlot === 'whole') {
        return buildWordProblem({
          kind: 'g2-add-sub-100',
          op: 'add',
          a: activeStory.partA ?? 38,
          b: activeStory.partB ?? 26,
        });
      }
      return buildWordProblem({
        kind: 'g2-add-sub-100',
        op: 'sub',
        a: activeStory.whole ?? 72,
        b: partVal,
      });
    }
    return buildWordProblem({ kind: 'g2-add-sub-100', op, a, b });
  }, [tab, activeStory, op, a, b]);

  // Compute BaseTenBlocksSvg props per mode
  const activeDemoStep = baseTenSol.steps[demoStep] ?? baseTenSol.steps[0];
  const activeStoryDemo = storyDemoSteps[demoStep] ?? storyDemoSteps[0];

  const blocksProps = useMemo(() => {
    if (mode === 'explore') {
      if (op === 'add') {
        if (exploreBundled && baseTenSol.regroupingNeeded) {
          return {
            hundreds: baseTenSol.finalHundreds,
            tens: baseTenSol.finalTens,
            ones: baseTenSol.finalOnes,
            showRegroupCue: false,
            hideTotal: false,
          };
        }
        return {
          hundreds: 0,
          tens: baseTenSol.combinedTensBeforeRegroup,
          ones: baseTenSol.combinedOnesBeforeRegroup,
          showRegroupCue: baseTenSol.regroupingNeeded,
          hideTotal: false,
        };
      }
      // subtraction in explore: show starting A, allow unbundling 1 ten -> 10 ones
      if (exploreBundled && baseTenSol.regroupingNeeded) {
        return {
          hundreds: 0,
          tens: baseTenSol.unbundledTens,
          ones: baseTenSol.unbundledOnes,
          showRegroupCue: false,
          hideTotal: false,
        };
      }
      return {
        hundreds: 0,
        tens: baseTenSol.aTens,
        ones: baseTenSol.aOnes,
        showRegroupCue: baseTenSol.regroupingNeeded,
        hideTotal: false,
      };
    }

    if (mode === 'demo') {
      const displayH = activeDemoStep.revealAnswer ? baseTenSol.finalHundreds : 0;
      const displayT = activeDemoStep.revealAnswer ? baseTenSol.finalTens : activeDemoStep.displayTens;
      return {
        hundreds: displayH,
        tens: displayT,
        ones: activeDemoStep.displayOnes,
        showRegroupCue: activeDemoStep.showRegroupCue,
        hideTotal: !activeDemoStep.revealAnswer,
      };
    }

    // guided
    const guidedStepDef = baseTenSol.steps[guidedStepIdx] ?? baseTenSol.steps[0];
    if (guidedDone) {
      return {
        hundreds: baseTenSol.finalHundreds,
        tens: baseTenSol.finalTens,
        ones: baseTenSol.finalOnes,
        showRegroupCue: false,
        hideTotal: false,
      };
    }
    return {
      hundreds: 0,
      tens: guidedStepIdx === 0 ? (op === 'add' ? baseTenSol.combinedTensBeforeRegroup : baseTenSol.aTens) : guidedStepDef.displayTens,
      ones: guidedStepIdx === 0 ? (op === 'add' ? baseTenSol.combinedOnesBeforeRegroup : baseTenSol.aOnes) : guidedStepDef.displayOnes,
      showRegroupCue: guidedStepDef.showRegroupCue,
      hideTotal: true,
    };
  }, [mode, op, exploreBundled, baseTenSol, activeDemoStep, guidedStepIdx, guidedDone]);

  const activeGuidedStepDef = baseTenSol.steps[guidedStepIdx] ?? baseTenSol.steps[0];
  const guidedPrompt = tab === 'stories' ? activeStory.prompt : activeGuidedStepDef.promptTitle;
  const guidedHint =
    tab === 'stories'
      ? `Think about the Number Bond: ${activeStory.equationHint}.`
      : activeGuidedStepDef.promptTip;

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-900">
              Grade 2 · Unit 2 · 2.NBT.B.5, 2.OA.A.1
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Add &amp; Subtract Within 100
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EarlyReaderToggle
              enabled={earlyReaderMode}
              onToggle={() => {
                playSound('click');
                setEarlyReaderMode(!earlyReaderMode);
              }}
              accent="emerald"
            />
            <div
              role="tablist"
              aria-label="Unit 2 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'base-ten', label: 'Base-Ten Regrouping' },
                  { id: 'stories', label: 'Story Number Bonds' },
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
                        ? 'bg-emerald-700 text-white shadow-xs hover:bg-emerald-800'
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
          onDownloadPdf={triggerDownloadPdf}
          pdfLoading={pdfLoading}
          pdfNotice={pdfNotice}
        />

        <QuickTipCard
          title="Bundle & Unbundle Tens and Ones"
          steps={[
            {
              label: 'Start With Ones',
              detail: 'Add or subtract the ones column first before moving to the tens.',
              roleClass: 'role-emerald',
            },
            {
              label: 'Bundle 10 Ones',
              detail: 'When adding gives 10 or more ones, bundle 10 ones into 1 new ten rod.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Unbundle 1 Ten',
              detail: 'When subtracting needs more ones, trade 1 ten rod for 10 ones cubes.',
              roleClass: 'role-amber',
            },
          ]}
          commonMistake="When subtracting, never flip the digits upside down (like turning 2 − 7 into 7 − 2). Unbundle 1 ten first!"
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyContext} />
          </div>
        )}

        {/* TAB 1: BASE-TEN REGROUPING */}
        {mode !== 'sprint' && tab === 'base-ten' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'add', label: 'Addition (+)' },
                      { id: 'sub', label: 'Subtraction (−)' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        if (item.id === 'add') applyValues('add', 37, 28);
                        else applyValues('sub', 52, 27);
                      }}
                      aria-pressed={op === item.id}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        op === item.id
                          ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-black tabular-nums text-slate-900">
                  {mode === 'explore' || (mode === 'demo' && activeDemoStep.revealAnswer) || guidedDone
                    ? baseTenSol.equationText
                    : baseTenSol.questionText}
                </div>
              </div>

              <div className="flex justify-center">
                <BaseTenBlocksSvg
                  hundreds={blocksProps.hundreds}
                  tens={blocksProps.tens}
                  ones={blocksProps.ones}
                  showRegroupCue={blocksProps.showRegroupCue}
                  regroupDirection={op === 'sub' ? 'unbundle' : 'bundle'}
                  hideTotal={blocksProps.hideTotal}
                  interactive={mode === 'explore'}
                  onBundleTen={() => {
                    if (op === 'add' && baseTenSol.regroupingNeeded) {
                      playSound('step');
                      setExploreBundled(true);
                    }
                  }}
                  onUnbundleTen={() => {
                    if (op === 'sub' && baseTenSol.regroupingNeeded) {
                      playSound('step');
                      setExploreBundled(true);
                    } else if (op === 'add' && exploreBundled) {
                      playSound('click');
                      setExploreBundled(false);
                    }
                  }}
                />
              </div>

              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`tabular-nums text-emerald-950 ${
                        earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-sm font-black'
                      }`}
                    >
                      {baseTenSol.aTens}T {baseTenSol.aOnes}O {op === 'add' ? '+' : '−'} {baseTenSol.bTens}T{' '}
                      {baseTenSol.bOnes}O = {baseTenSol.answer}
                    </div>
                    <SpeakButton
                      text={baseTenSol.steps[2].narration}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-900">First:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyValues(op, Math.max(op === 'sub' ? b : 1, a - 1), b);
                        }}
                        aria-label="Decrease first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.5rem] text-center text-base font-black tabular-nums">
                        {a}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxA = op === 'add' ? Math.min(99, 100 - b) : 99;
                          applyValues(op, Math.min(maxA, a + 1), b);
                        }}
                        aria-label="Increase first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-rose-900">Second:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyValues(op, a, Math.max(1, b - 1));
                        }}
                        aria-label="Decrease second number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-white text-rose-950"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.5rem] text-center text-base font-black tabular-nums">
                        {b}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxB = op === 'add' ? Math.min(99, 100 - a) : a;
                          applyValues(op, a, Math.min(maxB, b + 1));
                        }}
                        aria-label="Increase second number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-white text-rose-950"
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
                    Regrouping Presets
                  </h2>
                  <div className="grid gap-2">
                    {ADD_SUB_100_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyValues(preset.op, preset.a, preset.b);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          op === preset.op && a === preset.a && b === preset.b
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-emerald-50/40'
                        }`}
                      >
                        <div className="text-xs font-black">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">{preset.note}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {activeDemoStep.stepNumber} of {baseTenSol.steps.length}
                    </span>
                    <SpeakButton
                      text={`${activeDemoStep.title}. ${activeDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeDemoStep.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }`}
                    >
                      {activeDemoStep.narration}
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
                      disabled={demoStep >= baseTenSol.steps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-700 px-2.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-500 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold"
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
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom 2-Digit Problem</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftA}
                        onChange={(e) => setDraftA(e.target.value)}
                        aria-label="First number"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <span className="text-sm font-black">{op === 'sub' ? '−' : '+'}</span>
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
                        className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800"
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
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {guidedStepIdx + 1} of {baseTenSol.steps.length}
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {guidedPrompt}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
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
                        aria-label="Guided step answer"
                        placeholder="?"
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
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
                      {guidedHint}
                    </div>
                  )}

                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-extrabold leading-snug' : 'text-xs font-bold'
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

        {/* TAB 2: STORY NUMBER BONDS */}
        {mode !== 'sprint' && tab === 'stories' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {STORY_100_PRESETS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setStoryIdx(idx);
                      setDemoStep(0);
                      setSpeechStep(0);
                      setAutoPlay(false);
                      resetGuidedState();
                    }}
                    aria-pressed={storyIdx === idx}
                    className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                      storyIdx === idx
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {st.kind === 'add-to'
                      ? 'Add-To'
                      : st.kind === 'take-from'
                        ? 'Take-From'
                        : st.kind === 'compare-more'
                          ? 'Compare'
                          : 'Part Unknown'}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-sm font-black text-[var(--ink)]'
                    }
                  >
                    {activeStory.prompt}
                  </p>
                  <SpeakButton
                    text={activeStory.prompt}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>
              </div>

              <div className="flex justify-center">
                <NumberBondSvg
                  whole={
                    activeStory.unknownSlot === 'whole' &&
                    ((mode === 'demo' && activeStoryDemo.revealAnswer) ||
                      (mode === 'guided' && guidedDone) ||
                      mode === 'explore')
                      ? activeStory.answer
                      : activeStory.whole
                  }
                  partA={activeStory.partA}
                  partB={
                    activeStory.unknownSlot === 'partB' &&
                    ((mode === 'demo' && activeStoryDemo.revealAnswer) ||
                      (mode === 'guided' && guidedDone) ||
                      mode === 'explore')
                      ? activeStory.answer
                      : activeStory.partB
                  }
                  unknownSlot={
                    mode === 'explore' ||
                    (mode === 'demo' && activeStoryDemo.revealAnswer) ||
                    (mode === 'guided' && guidedDone)
                      ? null
                      : activeStory.unknownSlot
                  }
                />
              </div>
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <div className="space-y-2 rounded-xl border border-emerald-300 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Number Bond Connection
                    </div>
                    <SpeakButton
                      text={`${activeStory.equationHint}. Answer: ${activeStory.answer}.`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-xs font-bold text-[var(--ink-muted)]'
                    }
                  >
                    Equation: <span className="text-slate-900">{activeStory.equationHint}</span>
                  </p>
                  <p className="text-sm font-black text-emerald-800">
                    Missing Value: {activeStory.answer}
                  </p>
                </div>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {activeStoryDemo.stepNumber} of {storyDemoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${activeStoryDemo.title}. ${activeStoryDemo.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeStoryDemo.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold text-[var(--ink-muted)]'
                      }`}
                    >
                      {activeStoryDemo.narration}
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
                      disabled={demoStep >= storyDemoSteps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-700 px-2.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-500 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold"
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
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Solve the Story
                    </span>
                    <SpeakButton
                      text={activeStory.prompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-bold text-[var(--ink-muted)]'
                      }
                    >
                      Use the Number Bond to find the missing value.
                    </p>
                    <div className="mt-2 flex items-center gap-2">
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
                        aria-label="Story answer"
                        placeholder="?"
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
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
                      New Story
                    </button>
                  </div>
                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {guidedHint}
                    </div>
                  )}
                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-extrabold leading-snug' : 'text-xs font-bold'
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
                  { id: 'base-ten', label: 'Base-Ten' },
                  { id: 'stories', label: 'Stories' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateG2Unit2SprintProblem(f.id, Math.random, getG2Unit2SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
                    setSprintSolved(false);
                  }}
                  aria-pressed={sprintFilter === f.id}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                    sprintFilter === f.id
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 rounded-2xl border border-[var(--border-warm)] bg-white p-4 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
              <div className="flex min-w-0 justify-center">
                {sprintProblem.kind === 'base-ten' ? (
                  <BaseTenBlocksSvg
                    hundreds={sprintSolved ? sprintProblem.solution.finalHundreds : 0}
                    tens={
                      sprintSolved
                        ? sprintProblem.solution.finalTens
                        : sprintProblem.solution.op === 'add'
                          ? sprintProblem.solution.combinedTensBeforeRegroup
                          : sprintProblem.solution.aTens
                    }
                    ones={
                      sprintSolved
                        ? sprintProblem.solution.finalOnes
                        : sprintProblem.solution.op === 'add'
                          ? sprintProblem.solution.combinedOnesBeforeRegroup
                          : sprintProblem.solution.aOnes
                    }
                    showRegroupCue={!sprintSolved && sprintProblem.solution.regroupingNeeded}
                    regroupDirection={sprintProblem.solution.op === 'sub' ? 'unbundle' : 'bundle'}
                    hideTotal={!sprintSolved}
                  />
                ) : (
                  <NumberBondSvg
                    whole={
                      sprintSolved && sprintProblem.story.unknownSlot === 'whole'
                        ? sprintProblem.story.answer
                        : sprintProblem.story.whole
                    }
                    partA={sprintProblem.story.partA}
                    partB={
                      sprintSolved && sprintProblem.story.unknownSlot === 'partB'
                        ? sprintProblem.story.answer
                        : sprintProblem.story.partB
                    }
                    unknownSlot={sprintSolved ? null : sprintProblem.story.unknownSlot}
                  />
                )}
              </div>

              <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-base font-black text-[var(--ink)]'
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
                    className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                  />
                  <button
                    type="button"
                    onClick={handleSprintCheck}
                    disabled={sprintSolved}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Check
                  </button>
                </div>

                {sprintFeedback && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      earlyReaderMode ? 'text-sm font-extrabold leading-snug' : 'text-xs font-bold'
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
                  onClick={handleNextSprint}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-emerald-50/50"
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
