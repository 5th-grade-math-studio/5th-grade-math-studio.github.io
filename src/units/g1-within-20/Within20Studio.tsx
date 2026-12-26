import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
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
import { ExploreRevealToggle } from '../../components/ExploreRevealToggle.tsx';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import {
  NumberBondSvg,
  RekenrekSvg,
  TenFrameSvg,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  G1_WITHIN20_PRESETS,
  formatG1Within20Word,
  generateG1Unit3SprintProblem,
  getG1Unit3SprintKey,
  getG1Within20Feedback,
  solveG1Within20,
  splitG1RekenrekRows,
  validateG1Within20,
  type G1Unit3SprintProblem,
  type G1Unit3Tab,
  type G1Within20Op,
} from '../../math/g1Within20.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildG1Within20Worksheet } from './worksheet.ts';

interface Within20StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'First Part', swatchClass: 'role-amber' },
  { label: 'Second Part', swatchClass: 'role-rose' },
  { label: 'Total / Whole', swatchClass: 'role-emerald' },
  { label: 'Make a 10', swatchClass: 'role-indigo' },
];

function parseTab(raw?: string): G1Unit3Tab {
  return raw === 'take-from-20' ? 'take-from-20' : 'make-ten';
}

function parseOp(raw: string | undefined, tab: G1Unit3Tab): G1Within20Op {
  if (tab === 'make-ten') return 'add';
  return raw === 'missing-addend' ? 'missing-addend' : 'sub';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function Within20Studio({ params, updateParams }: Within20StudioProps) {
  const initialTab = parseTab(params.tab);
  const [op, setOp] = useState<G1Within20Op>(() => parseOp(params.op, initialTab));
  const [a, setA] = useState<number>(() =>
    parseBoundedInt(params.a, initialTab === 'make-ten' ? 8 : 15, 0, 20)
  );
  const [b, setB] = useState<number>(() =>
    parseBoundedInt(params.b, initialTab === 'make-ten' ? 5 : 7, 0, 20)
  );
  const [visualModel, setVisualModel] = useState<'ten-frame' | 'rekenrek'>('ten-frame');

  const [draftA, setDraftA] = useState(() => String(a));
  const [draftB, setDraftB] = useState(() => String(b));
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);
  const [exploreRevealed, setExploreRevealed] = useState(false);

  // Guided state
  const [guidedStep, setGuidedStep] = useState<1 | 2>(1);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | G1Unit3Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G1Unit3SprintProblem>(() =>
    generateG1Unit3SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const sol = useMemo(() => {
    const check = validateG1Within20(op, a, b);
    if (check.valid) return solveG1Within20(op, a, b);
    return op === 'add'
      ? solveG1Within20('add', 8, 5)
      : op === 'sub'
        ? solveG1Within20('sub', 15, 7)
        : solveG1Within20('missing-addend', 8, 14);
  }, [op, a, b]);

  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoStepCount = sol.steps.length;

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = sol.steps[speechStep] ?? sol.steps[0];
      return s ? `${s.title}. ${s.narration}` : sol.makeTenPlan.summary;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      const isBridge =
        (sol.makeTenPlan.kind === 'make-ten-add' ||
          sol.makeTenPlan.kind === 'back-to-ten-sub' ||
          sol.makeTenPlan.kind === 'count-up-to-ten') &&
        sol.makeTenPlan.toTen > 0;
      if (isBridge && guidedStep === 1) {
        return sol.op === 'sub'
          ? `Step 1: From ${sol.a}, how many do you take away to land on 10?`
          : `Step 1: From ${Math.max(sol.op === 'missing-addend' ? sol.a : sol.partA, sol.op === 'add' ? sol.partB : 0)}, how many more fill the 10-frame to 10?`;
      }
      return `Solve ${sol.questionEquationText}. ${sol.makeTenPlan.guidedHint}`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (sol.op === 'missing-addend' && !exploreRevealed) {
      return `Solve ${sol.questionEquationText}. Bridge from ${sol.a} through 10 to reach ${sol.b}. How many more counters are needed?`;
    }
    return `${sol.equationText}. ${sol.makeTenPlan.summary}`;
  }, [currentModeFromParams, sol, speechStep, guidedFeedback, guidedStep, sprintFeedback, sprintProblem, exploreRevealed]);

  const checkGuidedRef = useRef<() => void>(() => {});
  const checkSprintRef = useRef<() => void>(() => {});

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
  } = useStudioShell<G1Unit3Tab>({
    grade: 1,
    params,
    updateParams,
    buildWorksheet: buildG1Within20Worksheet,
    defaultMode: 'explore',
    defaultTab: 'make-ten',
    parseTab,
    demoStepCount,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  useEffect(() => {
    setExploreRevealed(false);
  }, [mode, tab]);

  const resetGuidedState = useCallback(() => {
    setGuidedStep(1);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowStep(false);
    setGuidedDone(false);
  }, []);

  const applyValues = useCallback(
    (nextOp: G1Within20Op, nextA: number, nextB: number) => {
      const check = validateG1Within20(nextOp, nextA, nextB);
      if (!check.valid) return false;
      setOp(nextOp);
      setA(nextA);
      setB(nextB);
      setDraftA(String(nextA));
      setDraftB(String(nextB));
      setCustomError(null);
      setExploreRevealed(false);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({ op: nextOp, a: String(nextA), b: String(nextB) });
      return true;
    },
    [resetGuidedState, setAutoPlay, setDemoStep, updateParams]
  );

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setExploreRevealed(false);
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

  const handleTabChange = (nextTab: G1Unit3Tab) => {
    playSound('click');
    setTab(nextTab);
    setExploreRevealed(false);
    if (nextTab === 'make-ten') {
      applyValues('add', 8, 5);
    } else {
      applyValues('sub', 15, 7);
    }
  };

  const handleToggleTenFrameSlot = (slotIdx: number) => {
    if (mode !== 'explore') return;
    playSound('click');
    const targetCount = slotIdx + 1;
    if (op === 'add') {
      if (targetCount <= a) {
        const nextA = Math.max(0, targetCount - 1);
        applyValues('add', nextA, Math.min(b, 20 - nextA));
      } else {
        const nextB = Math.min(20 - a, targetCount - a);
        applyValues('add', a, nextB === b ? Math.max(0, b - 1) : nextB);
      }
    } else if (op === 'sub') {
      const nextA = Math.max(b, targetCount);
      applyValues('sub', nextA, b);
    } else {
      const nextB = Math.max(a, targetCount);
      applyValues('missing-addend', a, nextB);
    }
  };

  const handleSlideRekenrek = (rowIdx: number, nextLeft: number) => {
    if (mode !== 'explore') return;
    playSound('click');
    if (op === 'add') {
      if (a <= 10 && b <= 10) {
        if (rowIdx === 0) applyValues('add', nextLeft, Math.min(b, 20 - nextLeft));
        else applyValues('add', a, Math.min(nextLeft, 20 - a));
      } else {
        const rows = sol.rekenrekRows;
        const nextTotal = rowIdx === 0 ? nextLeft + rows[1] : rows[0] + nextLeft;
        const clamped = Math.max(0, Math.min(20, nextTotal));
        if (clamped >= a) applyValues('add', a, clamped - a);
        else applyValues('add', clamped, 0);
      }
    } else if (op === 'sub') {
      const total = rowIdx === 0 ? nextLeft + sol.rekenrekRows[1] : sol.rekenrekRows[0] + nextLeft;
      const clampedTotal = Math.max(0, Math.min(20 - b, total));
      applyValues('sub', clampedTotal + b, b);
    } else {
      const nextB = Math.max(a, a + nextLeft);
      if (nextB <= 20) applyValues('missing-addend', a, nextB);
    }
  };

  const handleApplyCustomDemo = () => {
    const numA = Number.parseInt(draftA.trim(), 10);
    const numB = Number.parseInt(draftB.trim(), 10);
    const check = validateG1Within20(op, numA, numB);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your numbers.');
      return;
    }
    playSound('step');
    applyValues(op, numA, numB);
  };

  const usesBridgeStep =
    (sol.makeTenPlan.kind === 'make-ten-add' ||
      sol.makeTenPlan.kind === 'back-to-ten-sub' ||
      sol.makeTenPlan.kind === 'count-up-to-ten') &&
    sol.makeTenPlan.toTen > 0;

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    if (usesBridgeStep && guidedStep === 1) {
      const trimmed = guidedInput.trim();
      if (!trimmed || !/^\d+$/.test(trimmed)) {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: 'Enter a whole number first.' });
        return;
      }
      const val = Number.parseInt(trimmed, 10);
      if (val === sol.makeTenPlan.toTen) {
        playSound('correct');
        setGuidedFeedback({
          kind: 'ok',
          text: `Yes! ${sol.makeTenPlan.toTen} gets us right to 10. Now find the final answer!`,
        });
        setGuidedStep(2);
        setGuidedInput('');
        setGuidedShowStep(false);
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'err',
          text:
            op === 'sub'
              ? `Count how many ones in ${sol.a} sit past 10 to jump back to 10.`
              : `Look at the empty spaces in the first 10-frame to see how many fill up to 10.`,
        });
      }
      return;
    }

    const fb = getG1Within20Feedback(guidedInput, sol);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  }, [guidedDone, usesBridgeStep, guidedStep, guidedInput, sol, op, playSound]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    const next = generateG1Unit3SprintProblem(tab);
    applyValues(next.solution.op, next.solution.a, next.solution.b);
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved) return;
    const fb = getG1Within20Feedback(sprintInput, sprintProblem.solution);
    if (fb.ok) {
      sprintCheckLockRef.current = true;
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
  }, [sprintSolved, sprintInput, sprintProblem, playSound]);

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprint = () => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateG1Unit3SprintProblem(sprintFilter, Math.random, getG1Unit3SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(
    () =>
      buildWordProblem({
        kind: 'g1-within-20',
        op,
        a,
        b,
      }),
    [op, a, b]
  );

  const currentDemoStep = sol.steps[demoStep] ?? sol.steps[0];
  const isExploreMissingAddend = mode === 'explore' && op === 'missing-addend';
  const hideVisualAnswer =
    (isExploreMissingAddend && !exploreRevealed) ||
    (mode === 'demo' && !currentDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const tenFrameCounts = (() => {
    if (isExploreMissingAddend && !exploreRevealed) {
      return { countA: sol.a, countB: 0 };
    }
    if (mode === 'demo') {
      if (!currentDemoStep.revealPartA) return { countA: 0, countB: 0 };
      if (sol.op === 'sub') {
        if (!currentDemoStep.revealPartB) return { countA: sol.a, countB: 0 };
        if (!currentDemoStep.revealAnswer) return { countA: sol.answer, countB: sol.b };
        return { countA: sol.answer, countB: 0 };
      }
      if (!currentDemoStep.revealPartB) return { countA: sol.a, countB: 0 };
      return { countA: sol.tenFrameA, countB: sol.tenFrameB };
    }
    if (mode === 'guided' && !guidedDone) {
      if (usesBridgeStep && guidedStep === 1 && sol.op === 'add') {
        return { countA: Math.max(sol.a, sol.b), countB: 0 };
      }
      if (sol.op === 'sub' || sol.op === 'missing-addend') {
        return { countA: sol.a, countB: 0 };
      }
    }
    if (mode === 'guided' && guidedDone && sol.op === 'sub') {
      return { countA: sol.answer, countB: 0 };
    }
    return { countA: sol.tenFrameA, countB: sol.tenFrameB };
  })();

  const rekenrekDisplayRows: [number, number] = (() => {
    if (isExploreMissingAddend && !exploreRevealed) {
      return splitG1RekenrekRows(sol.a);
    }
    if (mode === 'demo') {
      if (!currentDemoStep.revealPartA) return [0, 0];
      if (sol.op === 'sub') {
        return currentDemoStep.revealMakeTen ? sol.rekenrekRows : splitG1RekenrekRows(sol.a);
      }
      if (!currentDemoStep.revealPartB) return splitG1RekenrekRows(sol.a);
      return sol.rekenrekRows;
    }
    if (mode === 'guided' && !guidedDone) {
      if (usesBridgeStep && guidedStep === 1 && sol.op === 'add') {
        return splitG1RekenrekRows(Math.max(sol.a, sol.b));
      }
      if (sol.op === 'sub' || sol.op === 'missing-addend') {
        return splitG1RekenrekRows(sol.a);
      }
    }
    return sol.rekenrekRows;
  })();

  const guidedPromptText =
    usesBridgeStep && guidedStep === 1
      ? op === 'sub'
        ? `Step 1: From ${sol.a}, how many do you take away to land on 10?`
        : `Step 1: From ${Math.max(sol.op === 'missing-addend' ? sol.a : sol.partA, sol.op === 'add' ? sol.partB : 0)}, how many more fill the 10-frame to 10?`
      : `Solve: ${sol.questionEquationText}`;

  const guidedHintText =
    usesBridgeStep && guidedStep === 1
      ? op === 'sub'
        ? `Look at the ones in ${sol.a} past 10.`
        : 'Count the empty boxes inside the first 10-frame.'
      : sol.makeTenPlan.guidedHint;

  const visiblePresets = G1_WITHIN20_PRESETS.filter((p) =>
    tab === 'make-ten' ? p.op === 'add' : p.op !== 'add'
  );

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-800">
              Grade 1 · Unit 3 · 1.OA.B.3, 1.OA.C.6
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Add &amp; Subtract Within 20
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EarlyReaderToggle
              enabled={earlyReaderMode}
              onToggle={() => {
                playSound('click');
                setEarlyReaderMode(!earlyReaderMode);
              }}
              accent="sky"
            />
            <div
              role="tablist"
              aria-label="Unit 3 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'make-ten', label: 'Make a 10' },
                  { id: 'take-from-20', label: 'Take From 20 & Think Add' },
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
                        ? 'bg-sky-700 text-white shadow-xs hover:bg-sky-800'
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
          title="Bridge Through 10 on Double 10-Frames & Rekenreks"
          steps={[
            {
              label: 'Make a 10',
              detail: 'Fill the first 10-frame to 10, then count the leftover counters in the second frame.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Flip Addends',
              detail: 'Start with the larger addend first (4 + 9 = 9 + 4) so making 10 takes fewer steps.',
              roleClass: 'role-amber',
            },
            {
              label: 'Get Back to 10',
              detail: 'When subtracting from teens, take away to land on 10 first, then subtract the rest.',
              roleClass: 'role-rose',
            },
          ]}
          commonMistake="After moving counters to finish 10 (like turning 8 + 5 into 10 + 3), do not count those moved counters a second time!"
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyProblem} />
          </div>
        )}

        {/* EXPLORE / DEMO / GUIDED */}
        {mode !== 'sprint' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {tab === 'make-ten' ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyValues('add', b, a);
                      }}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-900 hover:bg-sky-100"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      Flip Addends ({b} + {a})
                    </button>
                  ) : (
                    (
                      [
                        { id: 'sub', label: 'Subtract (−)' },
                        { id: 'missing-addend', label: 'Think Addition (?)' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          if (item.id === 'sub') applyValues('sub', 15, 7);
                          else applyValues('missing-addend', 8, 14);
                        }}
                        aria-pressed={op === item.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                          op === item.id
                            ? 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800'
                            : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setVisualModel('ten-frame');
                    }}
                    aria-pressed={visualModel === 'ten-frame'}
                    className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                      visualModel === 'ten-frame'
                        ? 'border-sky-600 bg-sky-50 text-sky-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    Double 10-Frame
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setVisualModel('rekenrek');
                    }}
                    aria-pressed={visualModel === 'rekenrek'}
                    className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                      visualModel === 'rekenrek'
                        ? 'border-sky-600 bg-sky-50 text-sky-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    20-Bead Rekenrek
                  </button>
                </div>
              </div>

              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex flex-wrap items-start justify-start gap-4 sm:justify-center">
                  {visualModel === 'ten-frame' ? (
                    <TenFrameSvg
                      variant="20-frame"
                      countA={tenFrameCounts.countA}
                      countB={tenFrameCounts.countB}
                      hideCount={hideVisualAnswer}
                      interactive={mode === 'explore' && (op !== 'missing-addend' || exploreRevealed)}
                      onToggleSlot={handleToggleTenFrameSlot}
                    />
                  ) : (
                    <RekenrekSvg
                      variant="20-bead"
                      rows={rekenrekDisplayRows}
                      hideTotal={hideVisualAnswer}
                      interactive={mode === 'explore' && (op !== 'missing-addend' || exploreRevealed)}
                      onSlideRow={handleSlideRekenrek}
                    />
                  )}

                  <NumberBondSvg
                    whole={hideVisualAnswer && op === 'add' ? null : sol.whole}
                    partA={hideVisualAnswer && op === 'sub' ? null : sol.partA}
                    partB={hideVisualAnswer && op === 'missing-addend' ? null : sol.partB}
                    unknownSlot={
                      hideVisualAnswer
                        ? op === 'add'
                          ? 'whole'
                          : op === 'sub'
                            ? 'partA'
                            : 'partB'
                        : null
                    }
                    highlightSlot={isExploreMissingAddend && exploreRevealed ? 'partB' : null}
                    onUnknownClick={
                      isExploreMissingAddend && !exploreRevealed
                        ? () => {
                            playSound('click');
                            setExploreRevealed(true);
                          }
                        : undefined
                    }
                  />
                </div>
              </div>

              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 text-base font-black tabular-nums text-sky-950">
                      {op === 'missing-addend' ? (
                        <>
                          <span>{sol.a} +</span>
                          {exploreRevealed ? (
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {sol.answer}
                            </span>
                          ) : (
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?
                            </span>
                          )}
                          <span>= {sol.b}</span>
                          {exploreRevealed && (
                            <span className="text-indigo-800">· {sol.strategyLabel}</span>
                          )}
                        </>
                      ) : (
                        <>
                          <span>{sol.equationText} ·</span>
                          <span className="text-indigo-800">{sol.strategyLabel}</span>
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {op === 'missing-addend' && (
                        <ExploreRevealToggle
                          revealed={exploreRevealed}
                          onToggle={() => {
                            playSound('click');
                            setExploreRevealed((v) => !v);
                          }}
                          accent="sky"
                          className="min-h-[48px]"
                        />
                      )}
                      <SpeakButton
                        text={
                          op === 'missing-addend' && !exploreRevealed
                            ? `Solve ${sol.questionEquationText}. Bridge from ${sol.a} through 10 to reach ${sol.b}. How many more counters are needed?`
                            : `${sol.equationText}. ${sol.makeTenPlan.summary}`
                        }
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  </div>
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-xs font-bold text-[var(--ink-muted)] sm:text-sm'
                    }
                  >
                    {op === 'missing-addend' && !exploreRevealed
                      ? `Bridge from ${sol.a} through 10 to reach ${sol.b}. How many more counters are needed?`
                      : sol.makeTenPlan.summary}
                  </p>
                  {(op !== 'missing-addend' || exploreRevealed) && (
                    <p className="text-[11px] font-bold text-indigo-900">{sol.commutativePairNote}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-900">
                        {op === 'sub' ? 'Whole:' : 'First:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyValues(op, Math.max(op === 'sub' ? b : 0, a - 1), b);
                        }}
                        aria-label="Decrease first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                        {a}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const nextA = op === 'add' ? Math.min(20 - b, a + 1) : Math.min(20, a + 1);
                          applyValues(op, nextA, op === 'missing-addend' ? Math.max(nextA, b) : b);
                        }}
                        aria-label="Increase first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-rose-900">
                        {op === 'sub' ? 'Take:' : op === 'add' ? 'Second:' : 'Goal:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const minB = op === 'missing-addend' ? a : 0;
                          applyValues(op, a, Math.max(minB, b - 1));
                        }}
                        aria-label="Decrease second number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-white text-rose-950 hover:bg-rose-50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                        {b}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxB = op === 'add' ? 20 - a : op === 'sub' ? a : 20;
                          applyValues(op, a, Math.min(maxB, b + 1));
                        }}
                        aria-label="Increase second number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-white text-rose-950 hover:bg-rose-50"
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
                    Within 20 Presets
                  </h2>
                  <div className="grid gap-2">
                    {visiblePresets.map((preset) => {
                      const showPresetNote =
                        preset.op !== 'missing-addend' ||
                        (exploreRevealed &&
                          op === 'missing-addend' &&
                          a === preset.a &&
                          b === preset.b);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyValues(preset.op, preset.a, preset.b);
                          }}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                            op === preset.op && a === preset.a && b === preset.b
                              ? 'border-sky-600 bg-sky-50 text-sky-950'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-sky-50/40'
                          }`}
                        >
                          <div className="text-xs font-black">{preset.label}</div>
                          <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                            {showPresetNote
                              ? preset.note
                              : 'Bridge through 10 to find the missing part.'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {currentDemoStep.stepNumber} of {sol.steps.length}
                    </span>
                    <SpeakButton
                      text={`${currentDemoStep.title}. ${currentDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentDemoStep.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }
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
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-sky-700 px-2.5 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-sky-500 bg-sky-50 px-3 text-xs font-extrabold text-sky-950"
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
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Numbers (0–20)</div>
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
                        onClick={handleApplyCustomDemo}
                        className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800"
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
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Guided Practice
                    </span>
                    <SpeakButton
                      text={guidedPromptText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {guidedPromptText}
                    </p>
                    <p className="mt-1 text-[11px] font-bold text-slate-600">
                      Use {formatG1Within20Word(sol.a, 'counter', 'counters')} and bridge through 10.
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
                        aria-label="Guided answer"
                        placeholder="?"
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-sky-400/80 bg-sky-50 px-3 text-center text-base font-black tabular-nums text-sky-950"
                      />
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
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
                      {guidedHintText}
                    </div>
                  )}

                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span className="flex-1">{guidedFeedback.text}</span>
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
                  { id: 'make-ten', label: 'Make a 10' },
                  { id: 'take-from-20', label: 'Take From 20' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateG1Unit3SprintProblem(f.id, Math.random, getG1Unit3SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
                    sprintCheckLockRef.current = false;
                    setSprintSolved(false);
                  }}
                  aria-pressed={sprintFilter === f.id}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                    sprintFilter === f.id
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 rounded-2xl border border-[var(--border-warm)] bg-white p-4 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex justify-start sm:justify-center">
                  <TenFrameSvg
                    variant="20-frame"
                    countA={
                      !sprintSolved && sprintProblem.solution.op === 'sub'
                        ? sprintProblem.solution.a
                        : sprintProblem.solution.tenFrameA
                    }
                    countB={
                      !sprintSolved &&
                      (sprintProblem.solution.op === 'missing-addend' ||
                        sprintProblem.solution.op === 'sub')
                        ? 0
                        : sprintSolved && sprintProblem.solution.op === 'sub'
                          ? 0
                          : sprintProblem.solution.tenFrameB
                    }
                    hideCount={!sprintSolved}
                  />
                </div>
              </div>

              <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-sm font-black text-[var(--ink)] sm:text-base'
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
                    className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-sky-400/80 bg-sky-50 px-3 text-center text-base font-black tabular-nums text-sky-950"
                  />
                  <button
                    type="button"
                    onClick={handleSprintCheck}
                    disabled={sprintSolved}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Check
                  </button>
                </div>

                {sprintFeedback && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold'
                    } ${
                      sprintFeedback.kind === 'ok'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                    <span className="flex-1">{sprintFeedback.text}</span>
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
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-sky-50/50"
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
