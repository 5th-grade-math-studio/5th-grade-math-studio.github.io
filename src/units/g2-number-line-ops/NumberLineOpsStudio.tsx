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
  OpenNumberLineSvg,
  type OpenNumberLineJump,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  NUMBER_LINE_PRESETS,
  formatJumpWord,
  generateG2Unit4SprintProblem,
  getG2Unit4SprintKey,
  getNumberLineFeedback,
  solveNumberLineOp,
  validateNumberLineProblem,
  type G2Unit4SprintProblem,
  type G2Unit4Tab,
  type JumpStrategy,
  type NumberLineOp,
} from '../../math/g2NumberLineOps.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildG2NumberLineOpsWorksheet } from './worksheet.ts';

interface NumberLineOpsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Start', swatchClass: 'role-amber' },
  { label: 'Forward (+)', swatchClass: 'role-emerald' },
  { label: 'Backward (−)', swatchClass: 'role-rose' },
  { label: 'Friendly 10', swatchClass: 'role-indigo' },
];

function parseTab(raw?: string): G2Unit4Tab {
  if (raw === 'sub-jumps' || raw === 'missing-jump') return raw;
  return 'add-jumps';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function toVisualJumps(jumps: readonly number[], strategy: JumpStrategy): OpenNumberLineJump[] {
  return jumps.map((delta, idx) => {
    const isTen = Math.abs(delta) === 10;
    const isBridge = strategy === 'friendly-ten' && idx === 0 && !isTen;
    const tone: OpenNumberLineJump['tone'] = isBridge
      ? 'indigo'
      : delta >= 0
        ? 'emerald'
        : 'rose';
    return {
      delta,
      label: delta >= 0 ? `+${delta}` : String(delta),
      tone,
    };
  });
}

export function NumberLineOpsStudio({ params, updateParams }: NumberLineOpsStudioProps) {
  const initialTab = parseTab(params.tab);
  const [start, setStart] = useState<number>(() =>
    parseBoundedInt(params.start, initialTab === 'sub-jumps' ? 63 : 28, 0, 100)
  );
  const [change, setChange] = useState<number>(() =>
    parseBoundedInt(params.change, initialTab === 'sub-jumps' ? 27 : 34, 1, 90)
  );
  const [missingOp, setMissingOp] = useState<NumberLineOp>('add');
  const [strategy, setStrategy] = useState<JumpStrategy>('friendly-ten');
  const [exploreJumps, setExploreJumps] = useState<number[]>([]);
  const [useManualExplore, setUseManualExplore] = useState(false);

  const [draftStart, setDraftStart] = useState(() => String(start));
  const [draftChange, setDraftChange] = useState(() => String(change));
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);
  const [exploreRevealed, setExploreRevealed] = useState(false);

  // Guided state
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | G2Unit4Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G2Unit4SprintProblem>(() =>
    generateG2Unit4SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const activeOp: NumberLineOp =
    currentTabFromParams === 'add-jumps'
      ? 'add'
      : currentTabFromParams === 'sub-jumps'
        ? 'sub'
        : missingOp;

  const sol = useMemo(() => {
    const check = validateNumberLineProblem(activeOp, start, change);
    if (check.valid) return solveNumberLineOp(activeOp, start, change, strategy);
    return activeOp === 'add'
      ? solveNumberLineOp('add', 28, 34, strategy)
      : solveNumberLineOp('sub', 63, 27, strategy);
  }, [activeOp, start, change, strategy]);

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = sol.steps[speechStep] ?? sol.steps[0];
      return s ? `${s.title}. ${s.narration}` : sol.narration;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'missing-jump') {
        return `Start at ${sol.start}. How many spaces do you jump to land on ${sol.target}?`;
      }
      return `Use jumps on the open number line to solve ${sol.questionText}`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'missing-jump' && !exploreRevealed) {
      return `Start at ${sol.start} and jump ${sol.op === 'add' ? 'forward' : 'backward'} to land on ${sol.target}. How big is the missing jump?`;
    }
    return sol.narration;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    sol,
    speechStep,
    guidedFeedback,
    sprintFeedback,
    sprintProblem,
    exploreRevealed,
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
  } = useStudioShell<G2Unit4Tab>({
    grade: 2,
    params,
    updateParams,
    buildWorksheet: buildG2NumberLineOpsWorksheet,
    defaultMode: 'explore',
    defaultTab: 'add-jumps',
    parseTab,
    demoStepCount: sol.steps.length,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  useEffect(() => {
    setExploreRevealed(false);
    setUseManualExplore(false);
    setExploreJumps([]);
  }, [mode, tab]);

  const resetGuidedState = useCallback(() => {
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowStep(false);
    setGuidedDone(false);
  }, []);

  const applyProblem = useCallback(
    (nextOp: NumberLineOp, nextStart: number, nextChange: number, nextStrat: JumpStrategy = strategy) => {
      const check = validateNumberLineProblem(nextOp, nextStart, nextChange);
      if (!check.valid) return false;
      setStart(nextStart);
      setChange(nextChange);
      setStrategy(nextStrat);
      setDraftStart(String(nextStart));
      setDraftChange(String(nextChange));
      setUseManualExplore(false);
      setExploreJumps([]);
      setExploreRevealed(false);
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({ start: String(nextStart), change: String(nextChange) });
      return true;
    },
    [resetGuidedState, setAutoPlay, setDemoStep, strategy, updateParams]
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

  const handleTabChange = (nextTab: G2Unit4Tab) => {
    playSound('click');
    setTab(nextTab);
    setExploreRevealed(false);
    if (nextTab === 'add-jumps') {
      applyProblem('add', 28, 34, strategy);
    } else if (nextTab === 'sub-jumps') {
      applyProblem('sub', 63, 27, strategy);
    } else {
      applyProblem(missingOp, missingOp === 'add' ? 34 : 72, 27, strategy);
    }
  };

  const handleToggleExploreReveal = () => {
    playSound('click');
    setExploreRevealed((prev) => {
      const next = !prev;
      if (!next && tab === 'missing-jump') {
        setUseManualExplore(false);
        setExploreJumps([]);
      }
      return next;
    });
  };

  const handleManualJump = (delta: 10 | 1 | -1 | -10) => {
    if (mode !== 'explore') return;
    const currentEnd = start + exploreJumps.reduce((acc, j) => acc + j, 0);
    const nextEnd = currentEnd + delta;
    if (nextEnd < 0 || nextEnd > 100) {
      playSound('nudge');
      return;
    }
    playSound('step');
    setUseManualExplore(true);
    setExploreJumps((prev) => [...prev, delta]);
  };

  const handleApplyCustom = () => {
    const s = Number.parseInt(draftStart.trim(), 10);
    const c = Number.parseInt(draftChange.trim(), 10);
    const check = validateNumberLineProblem(activeOp, s, c);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your number line inputs.');
      return;
    }
    playSound('step');
    applyProblem(activeOp, s, c, strategy);
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    const checkMode = tab === 'missing-jump' ? 'missing-jump' : 'target';
    const fb = getNumberLineFeedback(guidedInput, sol, checkMode);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  }, [guidedDone, tab, guidedInput, sol, playSound]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    const next = generateG2Unit4SprintProblem(tab);
    if (tab === 'missing-jump') setMissingOp(next.solution.op);
    applyProblem(next.solution.op, next.solution.start, next.solution.delta, next.solution.strategy);
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved) return;
    const checkMode = sprintProblem.tab === 'missing-jump' ? 'missing-jump' : 'target';
    const fb = getNumberLineFeedback(sprintInput, sprintProblem.solution, checkMode);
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
  }, [sprintSolved, sprintProblem, sprintInput, playSound]);

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprint = () => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateG2Unit4SprintProblem(sprintFilter, Math.random, getG2Unit4SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyContext = useMemo(
    () =>
      buildWordProblem({
        kind: 'g2-number-line-ops',
        op: sol.op,
        start: sol.start,
        change: sol.delta,
        missingJump:
          tab === 'missing-jump' &&
          ((mode === 'explore' && !exploreRevealed) || mode === 'guided' || mode === 'sprint'),
      }),
    [sol, tab, mode, exploreRevealed]
  );

  const activeDemoStep = sol.steps[demoStep] ?? sol.steps[0];
  const exploreTotalJump = exploreJumps.reduce((acc, j) => acc + j, 0);
  const exploreCurrentEnd = start + exploreTotalJump;
  const isMissingJumpHidden = mode === 'explore' && tab === 'missing-jump' && !exploreRevealed;
  const showManualExplore = useManualExplore && !isMissingJumpHidden;

  const shownVisualJumps = useMemo<OpenNumberLineJump[]>(() => {
    if (mode === 'explore') {
      if (tab === 'missing-jump' && !exploreRevealed) {
        return [{ delta: sol.op === 'add' ? sol.delta : -sol.delta, label: '?', tone: 'indigo' as const }];
      }
      return useManualExplore ? toVisualJumps(exploreJumps, strategy) : toVisualJumps(sol.jumps, strategy);
    }
    if (mode === 'demo') {
      return toVisualJumps(sol.jumps.slice(0, activeDemoStep.revealedJumpCount), strategy);
    }
    // guided
    if (tab === 'missing-jump') {
      return guidedDone
        ? toVisualJumps(sol.jumps, strategy)
        : [{ delta: sol.op === 'add' ? sol.delta : -sol.delta, label: '?', tone: 'indigo' as const }];
    }
    return toVisualJumps(sol.jumps, strategy);
  }, [mode, useManualExplore, exploreJumps, strategy, sol, activeDemoStep, tab, guidedDone, exploreRevealed]);

  const hideTarget =
    (mode === 'demo' && !activeDemoStep.revealTarget) ||
    (mode === 'guided' && tab !== 'missing-jump' && !guidedDone);

  const guidedPrompt =
    tab === 'missing-jump'
      ? sol.op === 'add'
        ? `Start at ${sol.start} and jump forward to land on ${sol.target}. How big is the total jump? (${sol.start} + ? = ${sol.target})`
        : `Start at ${sol.start} and jump backward to land on ${sol.target}. How far back did you jump? (${sol.start} − ? = ${sol.target})`
      : `Follow the jumps on the open number line: ${sol.questionText}`;

  const guidedHint =
    tab === 'missing-jump'
      ? `Jump from ${sol.start} to a friendly ten first, then count tens and ones to ${sol.target}.`
      : `Landings step by step: ${sol.start} → ${sol.landings.slice(0, -1).join(' → ')}${sol.landings.length > 1 ? ' → ?' : '?'}`;

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-900">
              Grade 2 · Unit 4 · 2.MD.B.6, 2.NBT.B.5
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Add &amp; Subtract on the Number Line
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
              aria-label="Unit 4 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'add-jumps', label: 'Add Jumps (+)' },
                  { id: 'sub-jumps', label: 'Subtract Jumps (−)' },
                  { id: 'missing-jump', label: 'Missing Jump (?)' },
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
          title="Jump by Tens, Ones & Friendly Tens"
          steps={[
            {
              label: 'Pick Your Start',
              detail: 'Mark your starting number on the 0–100 open number line.',
              roleClass: 'role-amber',
            },
            {
              label: 'Hop by 10s & 1s',
              detail: 'Make big +10 / −10 jumps or bridge to a friendly multiple of 10 first.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Read the Landing',
              detail: 'Hop right to add (+), hop left to subtract (−), and check your landing mark.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Count the spaces jumped, not the starting dot! And remember each ±10 jump changes the tens digit by 1 ten (10), not by 1."
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyContext} />
          </div>
        )}

        {mode !== 'sprint' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'friendly-ten', label: 'Friendly Ten Bridge' },
                      { id: 'tens-then-ones', label: 'Tens Then Ones' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setStrategy(st.id);
                        setExploreRevealed(false);
                        setUseManualExplore(false);
                        setDemoStep(0);
                        setSpeechStep(0);
                      }}
                      aria-pressed={strategy === st.id}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                        strategy === st.id
                          ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {tab === 'missing-jump' && (
                  <div className="flex items-center gap-1">
                    {(['add', 'sub'] as const).map((opChoice) => (
                      <button
                        key={opChoice}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setMissingOp(opChoice);
                          setExploreRevealed(false);
                          applyProblem(opChoice, opChoice === 'add' ? 34 : 72, 27, strategy);
                        }}
                        aria-pressed={missingOp === opChoice}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                          missingOp === opChoice
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {opChoice === 'add' ? 'Forward (+)' : 'Backward (−)'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-center">
                <OpenNumberLineSvg
                  range="0-100"
                  min={0}
                  max={100}
                  start={sol.start}
                  jumps={shownVisualJumps}
                  hideTarget={hideTarget}
                  interactive={mode === 'explore' && (tab !== 'missing-jump' || exploreRevealed)}
                  onJump={handleManualJump}
                />
              </div>

              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`flex flex-wrap items-center gap-1 tabular-nums text-emerald-950 ${
                        earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-sm font-black'
                      }`}
                    >
                      {showManualExplore ? (
                        `Custom Hops: ${start} ${exploreTotalJump >= 0 ? `+ ${exploreTotalJump}` : `− ${Math.abs(exploreTotalJump)}`} = ${exploreCurrentEnd} (${formatJumpWord(exploreJumps.length)})`
                      ) : tab === 'missing-jump' ? (
                        <>
                          <span>
                            {sol.start} {sol.op === 'add' ? '+' : '−'}
                          </span>
                          {exploreRevealed ? (
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {sol.delta}
                            </span>
                          ) : (
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?
                            </span>
                          )}
                          <span>
                            = {sol.target}
                            {exploreRevealed ? ` (${formatJumpWord(sol.jumps.length)})` : ''}
                          </span>
                        </>
                      ) : (
                        `${sol.equationText} (${formatJumpWord(sol.jumps.length)})`
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {showManualExplore && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setUseManualExplore(false);
                            setExploreJumps([]);
                          }}
                          className="min-h-[44px] cursor-pointer rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-extrabold text-slate-800"
                        >
                          Clear Hops
                        </button>
                      )}
                      {tab === 'missing-jump' && (
                        <ExploreRevealToggle
                          revealed={exploreRevealed}
                          onToggle={handleToggleExploreReveal}
                          unknownLabel="Missing Jump (?)"
                          accent="emerald"
                          className="min-h-[48px]"
                        />
                      )}
                      <SpeakButton
                        text={
                          isMissingJumpHidden
                            ? `Start at ${sol.start} and jump ${sol.op === 'add' ? 'forward' : 'backward'} to land on ${sol.target}. How big is the missing jump?`
                            : sol.narration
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
                        : 'text-xs font-bold text-[var(--ink-muted)]'
                    }
                  >
                    {isMissingJumpHidden
                      ? `Start at ${sol.start} and jump ${sol.op === 'add' ? 'forward' : 'backward'} to land on ${sol.target}. How big is the missing jump?`
                      : sol.narration}
                  </p>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-900">Start:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const minStart = activeOp === 'sub' ? change : 0;
                          applyProblem(activeOp, Math.max(minStart, start - 1), change);
                        }}
                        aria-label="Decrease start"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                        {start}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxStart = activeOp === 'add' ? 100 - change : 100;
                          applyProblem(activeOp, Math.min(maxStart, start + 1), change);
                        }}
                        aria-label="Increase start"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    {tab === 'missing-jump' ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-indigo-900">Target:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const minTarget = activeOp === 'add' ? start + 1 : 0;
                            const nextTarget = Math.max(minTarget, sol.target - 1);
                            const nextChange = Math.abs(nextTarget - start);
                            applyProblem(activeOp, start, nextChange);
                          }}
                          aria-label="Decrease target"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                          {sol.target}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const maxTarget = activeOp === 'add' ? 100 : start - 1;
                            const nextTarget = Math.min(maxTarget, sol.target + 1);
                            const nextChange = Math.abs(nextTarget - start);
                            applyProblem(activeOp, start, nextChange);
                          }}
                          aria-label="Increase target"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-indigo-900">Jump:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyProblem(activeOp, start, Math.max(1, change - 1));
                          }}
                          aria-label="Decrease jump"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                          {change}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const maxCh = activeOp === 'add' ? 100 - start : start;
                            applyProblem(activeOp, start, Math.min(maxCh, change + 1));
                          }}
                          aria-label="Increase jump"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Number Line Jump Presets
                  </h2>
                  <div className="grid gap-2">
                    {NUMBER_LINE_PRESETS.filter((p) =>
                      tab === 'add-jumps' ? p.op === 'add' : tab === 'sub-jumps' ? p.op === 'sub' : true
                    ).map((preset) => {
                      const presetTarget =
                        preset.op === 'add'
                          ? preset.start + preset.change
                          : preset.start - preset.change;
                      const isMaskedMissingPreset =
                        tab === 'missing-jump' &&
                        !(
                          exploreRevealed &&
                          activeOp === preset.op &&
                          start === preset.start &&
                          change === preset.change
                        );
                      const presetLabel = isMaskedMissingPreset
                        ? `${preset.start} ${preset.op === 'add' ? '+' : '−'} ? = ${presetTarget}`
                        : preset.label;
                      const presetNote = isMaskedMissingPreset
                        ? 'Find the jump from start to target on the number line.'
                        : preset.note;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            if (tab === 'missing-jump') setMissingOp(preset.op);
                            applyProblem(preset.op, preset.start, preset.change, preset.strategy);
                          }}
                          className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-left transition hover:bg-emerald-50/40"
                        >
                          <div className="text-xs font-black text-[var(--ink)]">{presetLabel}</div>
                          <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                            {presetNote}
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
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {activeDemoStep.stepNumber} of {sol.steps.length}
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
                      disabled={demoStep >= sol.steps.length - 1}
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
                    <div className="text-xs font-extrabold text-slate-800">Custom Number Line (0–100)</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftStart}
                        onChange={(e) => setDraftStart(e.target.value)}
                        aria-label="Start number"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <span className="text-sm font-black">{activeOp === 'sub' ? '−' : '+'}</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftChange}
                        onChange={(e) => setDraftChange(e.target.value)}
                        aria-label="Jump amount"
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
                      Guided Jump Check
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
                        aria-label="Guided landing or jump answer"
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
                      New Jump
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
                  { id: 'add-jumps', label: 'Add Jumps' },
                  { id: 'sub-jumps', label: 'Subtract Jumps' },
                  { id: 'missing-jump', label: 'Missing Jump' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateG2Unit4SprintProblem(f.id, Math.random, getG2Unit4SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
                    sprintCheckLockRef.current = false;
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
                <OpenNumberLineSvg
                  range="0-100"
                  min={0}
                  max={100}
                  start={sprintProblem.solution.start}
                  jumps={
                    sprintProblem.tab === 'missing-jump' && !sprintSolved
                      ? [
                          {
                            delta:
                              sprintProblem.solution.op === 'add'
                                ? sprintProblem.solution.delta
                                : -sprintProblem.solution.delta,
                            label: '?',
                            tone: 'indigo' as const,
                          },
                        ]
                      : toVisualJumps(sprintProblem.solution.jumps, sprintProblem.solution.strategy)
                  }
                  hideTarget={sprintProblem.tab !== 'missing-jump' && !sprintSolved}
                />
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
