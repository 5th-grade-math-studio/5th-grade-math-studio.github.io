import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Shuffle,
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
import { NumberBondSvg, TenFrameSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  GK_MAKE10_PRESETS,
  formatGkCounterWord,
  generateGkUnit5SprintProblem,
  getGkMake10Feedback,
  getGkUnit5SprintKey,
  solveGkMake10,
  validateGkMake10,
  type GkMake10Op,
  type GkUnit5SprintProblem,
  type GkUnit5Tab,
} from '../../math/gkMake10.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildGkMake10Worksheet } from './worksheet.ts';

interface Make10StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Whole', swatchClass: 'role-slate' },
  { label: 'Part 1 (Amber)', swatchClass: 'role-amber' },
  { label: 'Part 2 / Missing', swatchClass: 'role-indigo' },
  { label: 'Total / Answer', swatchClass: 'role-emerald' },
];

function parseTab(raw?: string): GkUnit5Tab {
  return raw === 'fluency-5' ? 'fluency-5' : 'make-10';
}

function parseOp(raw: string | undefined, tab: GkUnit5Tab): GkMake10Op {
  if (tab === 'fluency-5') {
    return raw === 'fluency-sub' ? 'fluency-sub' : 'fluency-add';
  }
  return raw === 'decompose' ? 'decompose' : 'make-10';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function Make10Studio({ params, updateParams }: Make10StudioProps) {
  const initialTab = parseTab(params.tab);
  const [op, setOp] = useState<GkMake10Op>(() => parseOp(params.op, initialTab));
  const [exploreRevealed, setExploreRevealed] = useState(false);
  const [whole, setWhole] = useState<number>(() =>
    parseBoundedInt(params.whole, initialTab === 'fluency-5' ? 5 : 10, 1, 10)
  );
  const [partA, setPartA] = useState<number>(() =>
    parseBoundedInt(params.partA, initialTab === 'fluency-5' ? 3 : 6, 0, 10)
  );

  const [draftWhole, setDraftWhole] = useState(() => String(whole));
  const [draftPartA, setDraftPartA] = useState(() => String(partA));
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);

  // Guided state
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | GkUnit5Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<GkUnit5SprintProblem>(() =>
    generateGkUnit5SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const sol = useMemo(() => {
    const check = validateGkMake10(op, whole, partA);
    if (check.valid) return solveGkMake10(op, whole, partA);
    if (op === 'fluency-add') return solveGkMake10('fluency-add', 5, 3);
    if (op === 'fluency-sub') return solveGkMake10('fluency-sub', 5, 2);
    if (op === 'decompose') return solveGkMake10('decompose', 8, 5);
    return solveGkMake10('make-10', 10, 6);
  }, [op, whole, partA]);

  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = sol.steps[speechStep] ?? sol.steps[0];
      return s ? `${s.title}. ${s.narration}` : sol.pairSummary;
    }
    if (currentModeFromParams === 'guided') {
      return (
        guidedFeedback?.text ??
        `Solve ${sol.questionEquationText}. ${sol.guidedHint}`
      );
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (op === 'make-10' && !exploreRevealed) {
      return `Solve ${sol.questionEquationText}. ${sol.guidedHint}`;
    }
    return `${sol.equationText}. ${sol.pairSummary}`;
  }, [currentModeFromParams, op, exploreRevealed, sol, speechStep, guidedFeedback, sprintFeedback, sprintProblem]);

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
  } = useStudioShell<GkUnit5Tab>({
    grade: 0,
    params,
    updateParams,
    buildWorksheet: buildGkMake10Worksheet,
    defaultMode: 'explore',
    defaultTab: 'make-10',
    parseTab,
    demoStepCount: sol.steps.length,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  useEffect(() => {
    setExploreRevealed(false);
  }, [mode, tab]);

  const resetGuidedState = useCallback(() => {
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowStep(false);
    setGuidedDone(false);
  }, []);

  const applyValues = useCallback(
    (nextOp: GkMake10Op, nextWhole: number, nextPartA: number) => {
      const check = validateGkMake10(nextOp, nextWhole, nextPartA);
      if (!check.valid) return false;
      setOp(nextOp);
      setExploreRevealed(false);
      setWhole(nextWhole);
      setPartA(nextPartA);
      setDraftWhole(String(nextWhole));
      setDraftPartA(String(nextPartA));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({
        op: nextOp,
        whole: String(nextWhole),
        partA: String(nextPartA),
      });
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

  const handleTabChange = (nextTab: GkUnit5Tab) => {
    playSound('click');
    setExploreRevealed(false);
    setTab(nextTab);
    if (nextTab === 'make-10') {
      applyValues('make-10', 10, 6);
    } else {
      applyValues('fluency-add', 5, 3);
    }
  };

  const handleToggleTenFrameSlot = (slotIdx: number) => {
    if (mode !== 'explore') return;
    playSound('click');
    const clickedCount = slotIdx + 1;
    if (op === 'make-10') {
      const nextA = clickedCount === partA ? Math.max(0, partA - 1) : clickedCount;
      applyValues('make-10', 10, nextA);
    } else if (op === 'decompose') {
      const nextA = Math.min(whole, clickedCount === partA ? Math.max(0, partA - 1) : clickedCount);
      applyValues('decompose', whole, nextA);
    } else if (op === 'fluency-add') {
      const nextA = Math.min(whole, clickedCount === partA ? Math.max(0, partA - 1) : clickedCount);
      applyValues('fluency-add', whole, nextA);
    } else {
      const nextA = Math.min(whole, clickedCount === partA ? Math.max(0, partA - 1) : clickedCount);
      applyValues('fluency-sub', whole, nextA);
    }
  };

  const handleShakeAndSpill = () => {
    playSound('step');
    const nextWhole = op === 'make-10' ? 10 : whole;
    const nextA = Math.floor(Math.random() * (nextWhole + 1));
    applyValues(op === 'make-10' ? 'make-10' : 'decompose', nextWhole, nextA);
  };

  const handleApplyCustomDemo = () => {
    const parsedW = op === 'make-10' ? 10 : Number.parseInt(draftWhole.trim(), 10);
    const parsedA = Number.parseInt(draftPartA.trim(), 10);
    const check = validateGkMake10(op, parsedW, parsedA);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your numbers.');
      return;
    }
    playSound('step');
    applyValues(op, parsedW, parsedA);
  };

  const handleGuidedCheck = useCallback(
    (overrideValue?: string) => {
      if (guidedDone) return;
      const valToCheck = overrideValue ?? guidedInput;
      const fb = getGkMake10Feedback(valToCheck, sol);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    },
    [guidedDone, guidedInput, sol, playSound]
  );

  checkGuidedRef.current = () => handleGuidedCheck();

  const handleNextGuided = () => {
    playSound('click');
    const next = generateGkUnit5SprintProblem(tab);
    applyValues(next.solution.op, next.solution.whole, next.solution.partA);
  };

  const handleSprintCheck = useCallback(
    (overrideValue?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const valToCheck = overrideValue ?? sprintInput;
      const fb = getGkMake10Feedback(valToCheck, sprintProblem.solution);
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
    },
    [sprintSolved, sprintInput, sprintProblem, playSound]
  );

  checkSprintRef.current = () => handleSprintCheck();

  const handleNextSprint = () => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateGkUnit5SprintProblem(sprintFilter, Math.random, getGkUnit5SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(
    () =>
      buildWordProblem({
        kind: 'gk-make-10',
        sub: op === 'make-10' ? 'make-10' : 'decompose',
        whole: sol.whole,
        partA: sol.partA,
      }),
    [op, sol.whole, sol.partA]
  );

  const currentDemoStep = sol.steps[demoStep] ?? sol.steps[0];
  const hideVisualAnswer =
    (mode === 'explore' && op === 'make-10' && !exploreRevealed) ||
    (mode === 'demo' && !currentDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const tenFrameDisplay = (() => {
    if (mode === 'demo') {
      if (!currentDemoStep.revealPartA) {
        return {
          countA: sol.op === 'decompose' ? sol.whole : 0,
          countB: 0,
          hideCount: true,
        };
      }
      if (!currentDemoStep.revealPartB) {
        return {
          countA: sol.op === 'fluency-sub' ? sol.whole : sol.partA,
          countB: 0,
          hideCount: true,
        };
      }
      if (!currentDemoStep.revealAnswer) {
        return {
          countA: sol.op === 'fluency-sub' ? sol.whole : sol.partA,
          countB: sol.op === 'fluency-sub' || sol.op === 'make-10' ? 0 : sol.partB,
          hideCount: true,
        };
      }
      return {
        countA: sol.op === 'fluency-sub' ? sol.answer : sol.partA,
        countB: sol.op === 'fluency-sub' ? 0 : sol.partB,
        hideCount: false,
      };
    }

    if (mode === 'guided' && !guidedDone) {
      if (sol.op === 'fluency-add') {
        return { countA: sol.partA, countB: sol.partB, hideCount: true };
      }
      if (sol.op === 'fluency-sub') {
        return { countA: sol.whole, countB: 0, hideCount: true };
      }
      return { countA: sol.partA, countB: 0, hideCount: true };
    }

    if (mode === 'explore' && op === 'make-10' && !exploreRevealed) {
      return { countA: sol.partA, countB: 0, hideCount: true };
    }

    if (sol.op === 'fluency-sub') {
      return { countA: sol.answer, countB: 0, hideCount: false };
    }
    return { countA: sol.partA, countB: sol.partB, hideCount: false };
  })();

  const bondSlots = (() => {
    if (!hideVisualAnswer) {
      return {
        whole: sol.whole,
        partA: sol.partA,
        partB: sol.partB,
        unknownSlot: null as 'whole' | 'partA' | 'partB' | null,
      };
    }
    if (sol.op === 'fluency-add') {
      return {
        whole: null,
        partA: sol.partA,
        partB: sol.partB,
        unknownSlot: 'whole' as const,
      };
    }
    return {
      whole: sol.whole,
      partA: sol.partA,
      partB: null,
      unknownSlot: 'partB' as const,
    };
  })();

  const visiblePresets = GK_MAKE10_PRESETS.filter((p) =>
    tab === 'make-10'
      ? p.op === 'make-10' || p.op === 'decompose'
      : p.op === 'fluency-add' || p.op === 'fluency-sub'
  );

  const guidedTileChoices = sol.frameSize === 5 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const sprintTileChoices =
    sprintProblem.solution.frameSize === 5 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-800">
              Kindergarten · Unit 5 · K.OA.A.3–5
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Composing &amp; Making 10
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
              aria-label="Unit 5 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'make-10', label: 'Make & Break 10' },
                  { id: 'fluency-5', label: 'Facts Within 5' },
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
          onDownloadPdf={triggerDownloadPdf}
          pdfLoading={pdfLoading}
          pdfNotice={pdfNotice}
        />

        <QuickTipCard
          title="Friends of 10, Shake & Spill, and Fast Facts Within 5"
          steps={[
            {
              label: 'See the 10-Frame',
              detail: 'Count the amber counters first, then count the open spaces left to fill 10.',
              roleClass: 'role-amber',
            },
            {
              label: 'Break Into 2 Parts',
              detail: 'Use Shake & Spill and the number bond to show how two parts make the whole.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Fast Within 5',
              detail: 'Picture the 5-frame in your head to add and subtract within 5.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="When solving 6 + ? = 10, 10 is already the whole — count the missing part (4), not 10!"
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
                  {tab === 'make-10' ? (
                    <>
                      {(
                        [
                          { id: 'make-10', label: 'Make 10 (?)' },
                          { id: 'decompose', label: 'Shake & Spill' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            if (item.id === 'make-10') applyValues('make-10', 10, Math.min(10, partA));
                            else applyValues('decompose', 8, 5);
                          }}
                          aria-pressed={op === item.id}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                            op === item.id
                              ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                              : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                      {mode === 'explore' && (
                        <button
                          type="button"
                          onClick={handleShakeAndSpill}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                        >
                          <Shuffle className="h-3.5 w-3.5" />
                          Shake &amp; Spill
                        </button>
                      )}
                    </>
                  ) : (
                    (
                      [
                        { id: 'fluency-add', label: 'Add Within 5 (+)' },
                        { id: 'fluency-sub', label: 'Subtract Within 5 (−)' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          if (item.id === 'fluency-add') applyValues('fluency-add', 5, 3);
                          else applyValues('fluency-sub', 5, 2);
                        }}
                        aria-pressed={op === item.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                          op === item.id
                            ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                            : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))
                  )}
                </div>

                <SpeakButton
                  text={
                    mode === 'demo'
                      ? `${currentDemoStep.title}. ${currentDemoStep.narration}`
                      : hideVisualAnswer
                        ? `Solve ${sol.questionEquationText}. ${sol.guidedHint}`
                        : `${sol.equationText}. ${sol.pairSummary}`
                  }
                  prominent={earlyReaderMode}
                  label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                />
              </div>

              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex flex-wrap items-start justify-start gap-4 sm:justify-center">
                  <TenFrameSvg
                    variant={sol.frameSize === 5 ? '5-frame' : '10-frame'}
                    countA={tenFrameDisplay.countA}
                    countB={tenFrameDisplay.countB}
                    hideCount={tenFrameDisplay.hideCount}
                    interactive={mode === 'explore'}
                    onToggleSlot={handleToggleTenFrameSlot}
                  />

                  <NumberBondSvg
                    whole={bondSlots.whole}
                    partA={bondSlots.partA}
                    partB={bondSlots.partB}
                    unknownSlot={bondSlots.unknownSlot}
                    highlightSlot={
                      mode === 'explore' && op === 'make-10' && exploreRevealed ? 'partB' : null
                    }
                    onUnknownClick={
                      mode === 'explore' && op === 'make-10' && !exploreRevealed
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
                <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/50 p-3">
                  {op === 'make-10' ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-lg font-black tabular-nums text-rose-950">
                          <span>{sol.partA} +</span>
                          {exploreRevealed ? (
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {sol.partB}
                            </span>
                          ) : (
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?
                            </span>
                          )}
                          <span>= 10</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <ExploreRevealToggle
                            revealed={exploreRevealed}
                            onToggle={() => {
                              playSound('click');
                              setExploreRevealed((v) => !v);
                            }}
                            accent="rose"
                            className="min-h-[48px]"
                          />
                          <SpeakButton
                            text={
                              exploreRevealed
                                ? `${sol.equationText}. ${sol.pairSummary}`
                                : `Solve ${sol.questionEquationText}. ${sol.guidedHint}`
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
                        {exploreRevealed ? sol.pairSummary : sol.guidedHint} Tap a box in the frame or use the + / − buttons below.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-lg font-black tabular-nums text-rose-950">
                          {sol.equationText}
                        </div>
                        <SpeakButton
                          text={`${sol.equationText}. ${sol.pairSummary}`}
                          prominent={earlyReaderMode}
                          label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                        />
                      </div>
                      <p
                        className={
                          earlyReaderMode
                            ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                            : 'text-xs font-bold text-[var(--ink-muted)] sm:text-sm'
                        }
                      >
                        {sol.pairSummary} Tap any box in the frame or use the + / − buttons below.
                      </p>
                    </>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    {op !== 'make-10' && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-slate-800">Whole:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const minW = 1;
                            const nextW = Math.max(minW, whole - 1);
                            applyValues(op, nextW, Math.min(partA, nextW));
                          }}
                          aria-label="Decrease whole"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                          {whole}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const maxW = op === 'decompose' ? 10 : 5;
                            applyValues(op, Math.min(maxW, whole + 1), partA);
                          }}
                          aria-label="Increase whole"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-900">
                        {op === 'fluency-sub' ? 'Take Away:' : 'Part 1:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyValues(op, whole, Math.max(0, partA - 1));
                        }}
                        aria-label="Decrease part 1"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                        {partA}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyValues(op, whole, Math.min(whole, partA + 1));
                        }}
                        aria-label="Increase part 1"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT PANEL */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Try These Pairs
                  </h2>
                  <div className="grid gap-2">
                    {visiblePresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyValues(preset.op, preset.whole, preset.partA);
                        }}
                        className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          op === preset.op && whole === preset.whole && partA === preset.partA
                            ? 'border-rose-700 bg-rose-50 text-rose-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-rose-50/40'
                        }`}
                      >
                        <div className="text-sm font-black">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {preset.op !== 'make-10' ||
                          (exploreRevealed &&
                            op === preset.op &&
                            whole === preset.whole &&
                            partA === preset.partA)
                            ? preset.note
                            : 'Count the empty spots left in the 10-frame to make 10.'}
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
                    <div className="text-sm font-black text-[var(--ink)]">
                      {currentDemoStep.title}
                    </div>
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
                    <div className="text-xs font-extrabold text-slate-800">
                      Custom Numbers ({op === 'make-10' ? 'Part 0–10' : tab === 'make-10' ? 'Whole 1–10' : 'Whole 0–5'})
                    </div>
                    <div className="flex items-center gap-2">
                      {op !== 'make-10' && (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftWhole}
                          onChange={(e) => setDraftWhole(e.target.value)}
                          aria-label="Whole"
                          className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                        />
                      )}
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftPartA}
                        onChange={(e) => setDraftPartA(e.target.value)}
                        aria-label="First part"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCustomDemo}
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
                      text={`Solve ${sol.questionEquationText}. ${sol.guidedHint}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-rose-300 bg-white p-3">
                    <p
                      className={`tabular-nums text-[var(--ink)] ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug sm:text-lg'
                          : 'text-sm font-bold'
                      }`}
                    >
                      {sol.questionEquationText}
                    </p>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-slate-800 sm:text-lg'
                          : 'text-xs font-bold text-slate-600'
                      }`}
                    >
                      {op === 'make-10'
                        ? `Count empty spots after ${formatGkCounterWord(sol.partA)}.`
                        : sol.guidedHint}
                    </p>

                    <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                      {guidedTileChoices.map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={guidedDone}
                          onClick={() => {
                            setGuidedInput(String(n));
                            handleGuidedCheck(String(n));
                          }}
                          className="min-h-[56px] cursor-pointer rounded-xl border-2 border-rose-200 bg-rose-50/70 text-base font-black tabular-nums text-rose-950 transition hover:border-rose-500 hover:bg-rose-100 disabled:opacity-50"
                        >
                          {n}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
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
                        className="min-h-[56px] w-24 rounded-xl border-2 border-dashed border-rose-400 bg-rose-50 px-3 text-center text-lg font-black tabular-nums text-rose-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleGuidedCheck()}
                        disabled={guidedDone}
                        className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-sm font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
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
                  { id: 'all', label: 'All Unit 5' },
                  { id: 'make-10', label: 'Make & Break 10' },
                  { id: 'fluency-5', label: 'Facts Within 5' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateGkUnit5SprintProblem(f.id, Math.random, getGkUnit5SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
                    sprintCheckLockRef.current = false;
                    setSprintSolved(false);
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
                <div className="flex flex-wrap items-start justify-start gap-4 sm:justify-center">
                  <TenFrameSvg
                    variant={sprintProblem.solution.frameSize === 5 ? '5-frame' : '10-frame'}
                    countA={
                      sprintProblem.solution.op === 'fluency-sub'
                        ? sprintSolved
                          ? sprintProblem.solution.answer
                          : sprintProblem.solution.whole
                        : sprintProblem.solution.partA
                    }
                    countB={
                      !sprintSolved &&
                      (sprintProblem.solution.op === 'make-10' ||
                        sprintProblem.solution.op === 'decompose' ||
                        sprintProblem.solution.op === 'fluency-sub')
                        ? 0
                        : sprintProblem.solution.op === 'fluency-sub'
                          ? 0
                          : sprintProblem.solution.partB
                    }
                    hideCount={!sprintSolved}
                  />

                  <NumberBondSvg
                    whole={
                      !sprintSolved && sprintProblem.solution.op === 'fluency-add'
                        ? null
                        : sprintProblem.solution.whole
                    }
                    partA={sprintProblem.solution.partA}
                    partB={
                      !sprintSolved && sprintProblem.solution.op !== 'fluency-add'
                        ? null
                        : sprintProblem.solution.partB
                    }
                    unknownSlot={
                      sprintSolved
                        ? null
                        : sprintProblem.solution.op === 'fluency-add'
                          ? 'whole'
                          : 'partB'
                    }
                  />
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

                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                  {sprintTileChoices.map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={sprintSolved}
                      onClick={() => {
                        setSprintInput(String(n));
                        handleSprintCheck(String(n));
                      }}
                      className="min-h-[56px] cursor-pointer rounded-xl border-2 border-rose-200 bg-white text-base font-black tabular-nums text-rose-950 transition hover:border-rose-500 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {n}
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
                    className="min-h-[56px] w-24 rounded-xl border-2 border-dashed border-rose-400 bg-rose-50 px-3 text-center text-lg font-black tabular-nums text-rose-950"
                  />
                  <button
                    type="button"
                    onClick={() => handleSprintCheck()}
                    disabled={sprintSolved}
                    className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-sm font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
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
                  onClick={handleNextSprint}
                  className="inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-sm font-extrabold text-[var(--ink)] hover:bg-rose-50/50"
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
