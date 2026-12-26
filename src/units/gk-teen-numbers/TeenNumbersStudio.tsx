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
  OpenNumberLineSvg,
  RekenrekSvg,
  TenFrameSvg,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  GK_TEEN_PRESETS,
  formatGkOneWord,
  generateGkUnit6SprintProblem,
  getGkTeenFeedback,
  getGkUnit6SprintKey,
  solveGkTeenNumber,
  validateGkCountForward,
  validateGkTeenCompose,
  type GkTeenModeKind,
  type GkUnit6SprintProblem,
  type GkUnit6Tab,
} from '../../math/gkTeenNumbers.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildGkTeenNumbersWorksheet } from './worksheet.ts';

interface TeenNumbersStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Teen Whole', swatchClass: 'role-slate' },
  { label: '1 Full Ten', swatchClass: 'role-amber' },
  { label: 'Extra Ones', swatchClass: 'role-indigo' },
  { label: 'Total (11–20)', swatchClass: 'role-emerald' },
];

function parseTab(raw?: string): GkUnit6Tab {
  return raw === 'count-to-20' ? 'count-to-20' : 'compose-teens';
}

function parseKind(raw: string | undefined, tab: GkUnit6Tab): GkTeenModeKind {
  if (tab === 'count-to-20') return 'count-forward';
  return raw === 'missing-ones' ? 'missing-ones' : 'compose';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function TeenNumbersStudio({ params, updateParams }: TeenNumbersStudioProps) {
  const initialTab = parseTab(params.tab);
  const [teenKind, setTeenKind] = useState<GkTeenModeKind>(() => parseKind(params.kind, initialTab));
  const [exploreRevealed, setExploreRevealed] = useState(false);
  const [ones, setOnes] = useState<number>(() => parseBoundedInt(params.ones, 4, 1, 9));
  const [start, setStart] = useState<number>(() => parseBoundedInt(params.start, 11, 1, 19));
  const [step, setStep] = useState<number>(() => parseBoundedInt(params.step, 4, 1, 5));
  const [visualModel, setVisualModel] = useState<'ten-frame' | 'rekenrek'>('ten-frame');

  const [draftOnes, setDraftOnes] = useState(() => String(ones));
  const [draftStart, setDraftStart] = useState(() => String(start));
  const [draftStep, setDraftStep] = useState(() => String(step));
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

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | GkUnit6Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<GkUnit6SprintProblem>(() =>
    generateGkUnit6SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const sol = useMemo(() => {
    if (teenKind === 'count-forward') {
      const check = validateGkCountForward(start, step);
      if (check.valid) return solveGkTeenNumber('count-forward', Math.max(1, start + step - 10), start, step);
      return solveGkTeenNumber('count-forward', 5, 11, 4);
    }
    const check = validateGkTeenCompose(ones);
    if (check.valid) return solveGkTeenNumber(teenKind, ones);
    return solveGkTeenNumber(teenKind, 4);
  }, [teenKind, ones, start, step]);

  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = sol.steps[speechStep] ?? sol.steps[0];
      return s ? `${s.title}. ${s.narration}` : sol.summary;
    }
    if (currentModeFromParams === 'guided') {
      return guidedFeedback?.text ?? `${sol.questionEquationText}. ${sol.guidedHint}`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (teenKind === 'missing-ones' && !exploreRevealed) {
      return `Solve ${sol.questionEquationText}. Start with 1 full ten (10). How many extra ones make ${sol.teenNumber}?`;
    }
    return `${sol.equationText}. ${sol.summary}`;
  }, [currentModeFromParams, teenKind, exploreRevealed, sol, speechStep, guidedFeedback, sprintFeedback, sprintProblem]);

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
  } = useStudioShell<GkUnit6Tab>({
    grade: 0,
    params,
    updateParams,
    buildWorksheet: buildGkTeenNumbersWorksheet,
    defaultMode: 'explore',
    defaultTab: 'compose-teens',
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

  const applyCompose = useCallback(
    (nextKind: 'compose' | 'missing-ones', nextOnes: number) => {
      const check = validateGkTeenCompose(nextOnes);
      if (!check.valid) return false;
      setTeenKind(nextKind);
      setExploreRevealed(false);
      setOnes(nextOnes);
      setDraftOnes(String(nextOnes));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({ kind: nextKind, ones: String(nextOnes) });
      return true;
    },
    [resetGuidedState, setAutoPlay, setDemoStep, updateParams]
  );

  const applyCountForward = useCallback(
    (nextStart: number, nextStep: number) => {
      const check = validateGkCountForward(nextStart, nextStep);
      if (!check.valid) return false;
      setTeenKind('count-forward');
      setExploreRevealed(false);
      setStart(nextStart);
      setStep(nextStep);
      setDraftStart(String(nextStart));
      setDraftStep(String(nextStep));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({
        kind: 'count-forward',
        start: String(nextStart),
        step: String(nextStep),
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

  const handleTabChange = (nextTab: GkUnit6Tab) => {
    playSound('click');
    setExploreRevealed(false);
    setTab(nextTab);
    if (nextTab === 'compose-teens') {
      applyCompose('compose', 4);
    } else {
      applyCountForward(11, 4);
    }
  };

  const handleToggleTenFrameSlot = (slotIdx: number) => {
    if (mode !== 'explore') return;
    playSound('click');
    if (teenKind === 'count-forward') {
      const clickedTotal = Math.max(start + 1, Math.min(20, slotIdx + 1));
      const nextStep = Math.max(1, Math.min(5, clickedTotal - start));
      applyCountForward(start, nextStep);
      return;
    }
    if (slotIdx >= 10) {
      const nextOnes = Math.max(1, Math.min(9, slotIdx - 9));
      applyCompose(teenKind, nextOnes);
    }
  };

  const handleSlideRekenrek = (rowIdx: number, nextLeft: number) => {
    if (mode !== 'explore') return;
    playSound('click');
    if (teenKind === 'count-forward') {
      const total = rowIdx === 0 ? nextLeft + sol.rekenrekRows[1] : sol.rekenrekRows[0] + nextLeft;
      const clampedTotal = Math.max(start + 1, Math.min(20, total));
      const nextStep = Math.max(1, Math.min(5, clampedTotal - start));
      applyCountForward(start, nextStep);
      return;
    }
    if (rowIdx === 1) {
      applyCompose(teenKind, Math.max(1, Math.min(9, nextLeft)));
    }
  };

  const handleApplyCustomDemo = () => {
    if (teenKind === 'count-forward') {
      const parsedStart = Number.parseInt(draftStart.trim(), 10);
      const parsedStep = Number.parseInt(draftStep.trim(), 10);
      const check = validateGkCountForward(parsedStart, parsedStep);
      if (!check.valid) {
        playSound('nudge');
        setCustomError(check.error ?? 'Check your numbers.');
        return;
      }
      playSound('step');
      applyCountForward(parsedStart, parsedStep);
      return;
    }

    const parsedOnes = Number.parseInt(draftOnes.trim(), 10);
    const check = validateGkTeenCompose(parsedOnes);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Pick 1 to 9 extra ones.');
      return;
    }
    playSound('step');
    applyCompose(teenKind, parsedOnes);
  };

  const handleGuidedCheck = useCallback(
    (overrideValue?: string) => {
      if (guidedDone) return;
      const valToCheck = overrideValue ?? guidedInput;
      const fb = getGkTeenFeedback(valToCheck, sol);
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
    const next = generateGkUnit6SprintProblem(tab);
    if (next.solution.kind === 'count-forward') {
      applyCountForward(next.solution.start, next.solution.step);
    } else {
      applyCompose(next.solution.kind, next.solution.ones);
    }
  };

  const handleSprintCheck = useCallback(
    (overrideValue?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const valToCheck = overrideValue ?? sprintInput;
      const fb = getGkTeenFeedback(valToCheck, sprintProblem.solution);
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
      generateGkUnit6SprintProblem(sprintFilter, Math.random, getGkUnit6SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(
    () =>
      buildWordProblem({
        kind: 'gk-teen-numbers',
        sub:
          teenKind === 'count-forward'
            ? 'count-to-20'
            : teenKind === 'missing-ones' && (!exploreRevealed || mode !== 'explore')
              ? 'missing-ones'
              : 'compose',
        ones: Math.max(1, sol.ones),
        count: sol.answer,
      }),
    [teenKind, exploreRevealed, mode, sol.ones, sol.answer]
  );

  const currentDemoStep = sol.steps[demoStep] ?? sol.steps[0];
  const hideVisualAnswer =
    (mode === 'explore' && teenKind === 'missing-ones' && !exploreRevealed) ||
    (mode === 'demo' && !currentDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const tenFrameCounts = (() => {
    if (mode === 'demo') {
      if (sol.kind === 'count-forward') {
        if (!currentDemoStep.revealOnes) return { countA: sol.start, countB: 0 };
        return { countA: sol.start, countB: sol.step };
      }
      if (!currentDemoStep.revealOnes) return { countA: 10, countB: 0 };
      return { countA: 10, countB: sol.ones };
    }
    if (mode === 'guided' && !guidedDone) {
      if (sol.kind === 'missing-ones') return { countA: 10, countB: 0 };
      if (sol.kind === 'count-forward') return { countA: sol.start, countB: 0 };
    }
    if (mode === 'explore' && teenKind === 'missing-ones' && !exploreRevealed) {
      return { countA: 10, countB: 0 };
    }
    if (sol.kind === 'count-forward') {
      return { countA: sol.start, countB: sol.step };
    }
    return { countA: 10, countB: sol.ones };
  })();

  const rekenrekDisplayRows: [number, number] = (() => {
    if (mode === 'demo' && !currentDemoStep.revealOnes) {
      if (sol.kind === 'count-forward') {
        return [Math.min(10, sol.start), Math.max(0, sol.start - 10)];
      }
      return [10, 0];
    }
    if (mode === 'guided' && !guidedDone) {
      if (sol.kind === 'missing-ones') return [10, 0];
      if (sol.kind === 'count-forward') {
        return [Math.min(10, sol.start), Math.max(0, sol.start - 10)];
      }
    }
    if (mode === 'explore' && teenKind === 'missing-ones' && !exploreRevealed) {
      return [10, 0];
    }
    return sol.rekenrekRows;
  })();

  const visiblePresets = GK_TEEN_PRESETS.filter((p) =>
    tab === 'compose-teens' ? p.kind !== 'count-forward' : p.kind === 'count-forward'
  );

  const buildCountForwardTiles = (target: number): number[] =>
    target <= 10
      ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
      : [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

  const guidedTileChoices =
    sol.kind === 'missing-ones'
      ? [1, 2, 3, 4, 5, 6, 7, 8, 9]
      : sol.kind === 'count-forward'
        ? buildCountForwardTiles(sol.answer)
        : [11, 12, 13, 14, 15, 16, 17, 18, 19];

  const sprintTileChoices =
    sprintProblem.solution.kind === 'missing-ones'
      ? [1, 2, 3, 4, 5, 6, 7, 8, 9]
      : sprintProblem.solution.kind === 'count-forward'
        ? buildCountForwardTiles(sprintProblem.solution.answer)
        : [11, 12, 13, 14, 15, 16, 17, 18, 19];

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-800">
              Kindergarten · Unit 6 · K.NBT.A.1, K.CC.A.1–3
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Teen Numbers (11–19) &amp; Counting to 20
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
              aria-label="Unit 6 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'compose-teens', label: '10 and Some More' },
                  { id: 'count-to-20', label: 'Count to 20' },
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
          title="Teen Numbers Are 10 and Some More Ones"
          steps={[
            {
              label: 'See 1 Full 10',
              detail: 'Fill the top 10-frame completely. That stands for the 1 ten in a teen number.',
              roleClass: 'role-amber',
            },
            {
              label: 'Add Extra Ones',
              detail: 'Put 1 to 9 counters in the bottom 10-frame to build 11 through 19.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Count Forward to 20',
              detail: 'Say the starting number first, then count on one step at a time.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Teen numbers always write the 1 ten first! 10 + 4 is 14, never 41."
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
                  {tab === 'compose-teens' &&
                    (
                      [
                        { id: 'compose', label: '10 + ? = Teen' },
                        { id: 'missing-ones', label: 'Teen = 10 + ?' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyCompose(item.id, ones);
                        }}
                        aria-pressed={teenKind === item.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                          teenKind === item.id
                            ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                            : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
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
                        ? 'border-rose-600 bg-rose-50 text-rose-950'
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
                        ? 'border-rose-600 bg-rose-50 text-rose-950'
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
                      interactive={mode === 'explore' && (teenKind !== 'missing-ones' || exploreRevealed)}
                      onToggleSlot={handleToggleTenFrameSlot}
                    />
                  ) : (
                    <RekenrekSvg
                      variant="20-bead"
                      rows={rekenrekDisplayRows}
                      hideTotal={hideVisualAnswer}
                      interactive={mode === 'explore' && (teenKind !== 'missing-ones' || exploreRevealed)}
                      onSlideRow={handleSlideRekenrek}
                    />
                  )}

                  {tab === 'compose-teens' ? (
                    <NumberBondSvg
                      whole={hideVisualAnswer && teenKind === 'compose' ? null : sol.teenNumber}
                      partA={10}
                      partB={hideVisualAnswer && teenKind === 'missing-ones' ? null : sol.ones}
                      unknownSlot={
                        hideVisualAnswer
                          ? teenKind === 'compose'
                            ? 'whole'
                            : 'partB'
                          : null
                      }
                      highlightSlot={
                        mode === 'explore' && teenKind === 'missing-ones' && exploreRevealed
                          ? 'partB'
                          : null
                      }
                      onUnknownClick={
                        mode === 'explore' && teenKind === 'missing-ones' && !exploreRevealed
                          ? () => {
                              playSound('click');
                              setExploreRevealed(true);
                            }
                          : undefined
                      }
                    />
                  ) : (
                    <OpenNumberLineSvg
                      range="0-20"
                      start={sol.start}
                      jumps={[{ delta: sol.step }]}
                      hideTarget={hideVisualAnswer}
                      interactive={mode === 'explore'}
                      onJump={(delta) => {
                        if (mode !== 'explore') return;
                        playSound('click');
                        const nextStep = Math.max(1, Math.min(5, sol.step + (delta > 0 ? 1 : -1)));
                        if (sol.start + nextStep <= 20) {
                          applyCountForward(sol.start, nextStep);
                        }
                      }}
                    />
                  )}
                </div>
              </div>

              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/50 p-3">
                  {teenKind === 'missing-ones' ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-lg font-black tabular-nums text-rose-950">
                          <span>{sol.teenNumber} = 10 +</span>
                          {exploreRevealed ? (
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {sol.ones}
                            </span>
                          ) : (
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?
                            </span>
                          )}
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
                                ? `${sol.equationText}. ${sol.summary}`
                                : `Solve ${sol.questionEquationText}. Start with 1 full ten (10). How many extra ones make ${sol.teenNumber}?`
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
                        {exploreRevealed
                          ? sol.summary
                          : `Start with 1 full ten (10). How many extra ones make ${sol.teenNumber}?`}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-lg font-black tabular-nums text-rose-950">
                          {sol.equationText}
                        </div>
                        <SpeakButton
                          text={sol.summary}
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
                        {sol.summary}
                      </p>
                    </>
                  )}

                  {tab === 'compose-teens' ? (
                    teenKind === 'missing-ones' ? (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="text-xs font-extrabold text-slate-800">Teen Number:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const nextTeen = Math.max(11, sol.teenNumber - 1);
                            applyCompose('missing-ones', nextTeen - 10);
                          }}
                          aria-label="Decrease teen number"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-slate-400 bg-white text-slate-900 hover:bg-slate-50"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <span className="min-w-[2.5rem] text-center text-lg font-black tabular-nums">
                          {sol.teenNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const nextTeen = Math.min(19, sol.teenNumber + 1);
                            applyCompose('missing-ones', nextTeen - 10);
                          }}
                          aria-label="Increase teen number"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-slate-400 bg-white text-slate-900 hover:bg-slate-50"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="text-xs font-extrabold text-indigo-900">Extra Ones:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyCompose('compose', Math.max(1, ones - 1));
                          }}
                          aria-label="Decrease extra ones"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950 hover:bg-indigo-50"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <span className="min-w-[2.5rem] text-center text-lg font-black tabular-nums">
                          {ones}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyCompose('compose', Math.min(9, ones + 1));
                          }}
                          aria-label="Increase extra ones"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950 hover:bg-indigo-50"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-amber-900">Start:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyCountForward(Math.max(1, start - 1), step);
                          }}
                          aria-label="Decrease start number"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                          {start}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const nextStart = Math.min(19, start + 1);
                            applyCountForward(nextStart, Math.min(step, 20 - nextStart));
                          }}
                          aria-label="Increase start number"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-emerald-900">Count On:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyCountForward(start, Math.max(1, step - 1));
                          }}
                          aria-label="Decrease count forward steps"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-emerald-400 bg-white text-emerald-950 hover:bg-emerald-50"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                          {step}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyCountForward(start, Math.min(5, Math.min(20 - start, step + 1)));
                          }}
                          aria-label="Increase count forward steps"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-emerald-400 bg-white text-emerald-950 hover:bg-emerald-50"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT PANEL */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Teen &amp; 20 Presets
                  </h2>
                  <div className="grid gap-2">
                    {visiblePresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          if (preset.kind === 'count-forward') {
                            applyCountForward(preset.start ?? 11, preset.step ?? 4);
                          } else {
                            applyCompose(preset.kind, preset.ones);
                          }
                        }}
                        className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          teenKind === preset.kind &&
                          (preset.kind === 'count-forward'
                            ? start === (preset.start ?? 11) && step === (preset.step ?? 4)
                            : ones === preset.ones)
                            ? 'border-rose-700 bg-rose-50 text-rose-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-rose-50/40'
                        }`}
                      >
                        <div className="text-sm font-black">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {preset.kind !== 'missing-ones' ||
                          (exploreRevealed && teenKind === 'missing-ones' && ones === preset.ones)
                            ? preset.note
                            : 'Start with 10 and find how many extra ones make this teen number.'}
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
                      {teenKind === 'count-forward'
                        ? 'Custom Start & Steps (≤ 20)'
                        : 'Custom Extra Ones (1–9)'}
                    </div>
                    <div className="flex items-center gap-2">
                      {teenKind === 'count-forward' ? (
                        <>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={draftStart}
                            onChange={(e) => setDraftStart(e.target.value)}
                            aria-label="Start number"
                            className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                          />
                          <span className="text-sm font-black">+</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={draftStep}
                            onChange={(e) => setDraftStep(e.target.value)}
                            aria-label="Steps forward"
                            className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                          />
                        </>
                      ) : (
                        <>
                          <span className="text-sm font-black">10 +</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={draftOnes}
                            onChange={(e) => setDraftOnes(e.target.value)}
                            aria-label="Extra ones"
                            className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                          />
                        </>
                      )}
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
                      text={`${sol.questionEquationText}. ${sol.guidedHint}`}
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
                      {teenKind === 'count-forward'
                        ? `Count forward ${formatGkOneWord(sol.step, 'step', 'steps')} from ${sol.start}.`
                        : `Look at 10 and ${formatGkOneWord(sol.ones)} on the model.`}
                    </p>

                    <div className="mt-3 grid grid-cols-5 gap-1.5">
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
                  { id: 'all', label: 'All Unit 6' },
                  { id: 'compose-teens', label: '10 and Some More' },
                  { id: 'count-to-20', label: 'Count to 20' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateGkUnit6SprintProblem(f.id, Math.random, getGkUnit6SprintKey(prev))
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
                    variant="20-frame"
                    countA={
                      sprintProblem.solution.kind === 'count-forward'
                        ? sprintProblem.solution.start
                        : 10
                    }
                    countB={
                      !sprintSolved &&
                      (sprintProblem.solution.kind === 'missing-ones' ||
                        sprintProblem.solution.kind === 'count-forward')
                        ? 0
                        : sprintProblem.solution.kind === 'count-forward'
                          ? sprintProblem.solution.step
                          : sprintProblem.solution.ones
                    }
                    hideCount={!sprintSolved}
                  />

                  {sprintProblem.tab === 'compose-teens' ? (
                    <NumberBondSvg
                      whole={
                        !sprintSolved && sprintProblem.solution.kind === 'compose'
                          ? null
                          : sprintProblem.solution.teenNumber
                      }
                      partA={10}
                      partB={
                        !sprintSolved && sprintProblem.solution.kind === 'missing-ones'
                          ? null
                          : sprintProblem.solution.ones
                      }
                      unknownSlot={
                        sprintSolved
                          ? null
                          : sprintProblem.solution.kind === 'compose'
                            ? 'whole'
                            : 'partB'
                      }
                    />
                  ) : (
                    <OpenNumberLineSvg
                      range="0-20"
                      start={sprintProblem.solution.start}
                      jumps={[{ delta: sprintProblem.solution.step }]}
                      hideTarget={!sprintSolved}
                    />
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

                <div className="grid grid-cols-5 gap-1.5">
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
