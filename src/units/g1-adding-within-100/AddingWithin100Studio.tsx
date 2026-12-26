import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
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
import {
  BaseTenBlocksSvg,
  OpenNumberLineSvg,
  type OpenNumberLineJump,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  ADDING_100_PRESETS,
  formatG1TenOneWord,
  generateG1Unit5SprintProblem,
  getAddingWithin100Feedback,
  getG1Unit5SprintKey,
  solveAddingWithin100,
  validateAddingWithin100,
  type G1Add100Mode,
  type G1Add100Solution,
  type G1Unit5SprintProblem,
  type G1Unit5Tab,
} from '../../math/g1AddingWithin100.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildG1AddingWithin100Worksheet } from './worksheet.ts';

interface AddingWithin100StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Hundreds (0)', swatchClass: 'role-slate' },
  { label: 'Tens', swatchClass: 'role-amber' },
  { label: 'Ones / Total', swatchClass: 'role-emerald' },
  { label: 'Make a 10', swatchClass: 'role-indigo' },
];

const TABS: ReadonlyArray<{ id: G1Unit5Tab; label: string }> = [
  { id: 'add-tens', label: 'Add & Subtract Tens' },
  { id: 'make-new-ten', label: 'Make a New Ten' },
];

function parseTab(raw?: string): G1Unit5Tab {
  if (raw === 'make-new-ten') return 'make-new-ten';
  return 'add-tens';
}

function parseMode(raw?: string): G1Add100Mode {
  if (
    raw === 'add-multiple-10' ||
    raw === 'sub-multiple-10' ||
    raw === 'add-within-100' ||
    raw === 'ten-more-less'
  ) {
    return raw;
  }
  return 'add-multiple-10';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

function buildNumberLineJumps(sol: G1Add100Solution): OpenNumberLineJump[] {
  if (sol.mode === 'sub-multiple-10') {
    const tensCount = Math.floor(sol.b / 10);
    return Array.from({ length: tensCount }, () => ({ delta: -10, tone: 'rose' as const }));
  }
  if (sol.mode === 'ten-more-less') {
    return [{ delta: sol.b < 0 ? -10 : 10, tone: sol.b < 0 ? 'rose' : 'emerald' }];
  }
  if (sol.mode === 'add-multiple-10') {
    const tensCount = Math.floor(sol.b / 10);
    return Array.from({ length: tensCount }, () => ({ delta: 10, tone: 'amber' as const }));
  }
  const jumps: OpenNumberLineJump[] = [];
  if (sol.bTens > 0) {
    jumps.push({ delta: sol.bTens * 10, tone: 'amber' });
  }
  if (sol.bOnes > 0) {
    if (sol.makesNewTen && sol.aOnes > 0) {
      const toTen = 10 - sol.aOnes;
      const leftover = sol.bOnes - toTen;
      jumps.push({ delta: toTen, tone: 'indigo' });
      if (leftover > 0) jumps.push({ delta: leftover, tone: 'emerald' });
    } else {
      jumps.push({ delta: sol.bOnes, tone: 'emerald' });
    }
  }
  return jumps;
}

export function AddingWithin100Studio({ params, updateParams }: AddingWithin100StudioProps) {
  const initialTab = parseTab(params.tab);
  const [addMode, setAddMode] = useState<G1Add100Mode>(() => {
    if (params.op) return parseMode(params.op);
    return initialTab === 'make-new-ten' ? 'add-within-100' : 'add-multiple-10';
  });
  const [a, setA] = useState<number>(() =>
    parseBoundedInt(params.a, initialTab === 'make-new-ten' ? 28 : 34, 0, 99)
  );
  const [b, setB] = useState<number>(() =>
    parseBoundedInt(params.b, initialTab === 'make-new-ten' ? 5 : 20, -10, 99)
  );
  const [draftA, setDraftA] = useState<string>(() => String(a));
  const [draftB, setDraftB] = useState<string>(() => String(Math.abs(b)));
  const [customErr, setCustomErr] = useState<string | null>(null);
  const [exploreBundled, setExploreBundled] = useState<boolean>(false);
  const [exploreHideTotal, setExploreHideTotal] = useState<boolean>(false);
  const [speechStep, setSpeechStep] = useState<number>(0);

  // Guided state
  const [guidedStepIdx, setGuidedStepIdx] = useState<0 | 1 | 2>(0);
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | G1Unit5Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G1Unit5SprintProblem>(() =>
    generateG1Unit5SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const sol = useMemo(() => {
    const check = validateAddingWithin100(addMode, a, b);
    if (check.valid) return solveAddingWithin100(addMode, a, b);
    return solveAddingWithin100('add-within-100', 28, 5);
  }, [addMode, a, b]);

  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const activeDemoStep = sol.steps[Math.min(speechStep, sol.steps.length - 1)] ?? sol.steps[0];
  const activeGuidedStep = sol.steps[guidedStepIdx] ?? sol.steps[0];

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      return `Step ${activeDemoStep.stepNumber}: ${activeDemoStep.title}. ${activeDemoStep.narration}`;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      return `${activeGuidedStep.promptTitle}. ${activeGuidedStep.promptTip}`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    return `${sol.equationText}. ${formatG1TenOneWord(
      Math.floor(sol.answer / 10),
      'ten'
    )} and ${formatG1TenOneWord(sol.finalOnes, 'one')}.`;
  }, [
    currentModeFromParams,
    activeDemoStep,
    guidedFeedback,
    activeGuidedStep,
    sprintFeedback,
    sprintProblem.prompt,
    sol,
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
  } = useStudioShell<G1Unit5Tab>({
    grade: 1,
    params,
    updateParams,
    buildWorksheet: buildG1AddingWithin100Worksheet,
    defaultMode: 'explore',
    defaultTab: 'add-tens',
    parseTab,
    demoStepCount: sol.steps.length,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  const resetGuidedState = useCallback(() => {
    setGuidedStepIdx(0);
    setGuidedInput('');
    setGuidedShowStep(false);
    setGuidedDone(false);
    setGuidedFeedback(null);
  }, []);

  const applyProblem = useCallback(
    (nextMode: G1Add100Mode, nextA: number, nextB: number) => {
      const check = validateAddingWithin100(nextMode, nextA, nextB);
      if (!check.valid) return false;
      setAddMode(nextMode);
      setA(nextA);
      setB(nextB);
      setDraftA(String(nextA));
      setDraftB(String(Math.abs(nextB)));
      setCustomErr(null);
      setExploreBundled(false);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({ op: nextMode, a: String(nextA), b: String(nextB) });
      return true;
    },
    [resetGuidedState, setAutoPlay, setDemoStep, updateParams]
  );

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
    if (nextMode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(tab);
      setSprintProblem((prev) =>
        generateG1Unit5SprintProblem(tab, Math.random, getG1Unit5SprintKey(prev))
      );
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  const handleTabChange = (nextTab: G1Unit5Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
    if (nextTab === 'add-tens' && addMode === 'add-within-100') {
      applyProblem('add-multiple-10', 34, 20);
    } else if (nextTab === 'make-new-ten' && addMode !== 'add-within-100') {
      applyProblem('add-within-100', 28, 5);
    }
    if (mode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(nextTab);
      setSprintProblem((prev) =>
        generateG1Unit5SprintProblem(nextTab, Math.random, getG1Unit5SprintKey(prev))
      );
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  const handleApplyCustom = () => {
    const parsedA = Number.parseInt(draftA.trim(), 10);
    const parsedBRaw = Number.parseInt(draftB.trim(), 10);
    const parsedB = addMode === 'ten-more-less' && b < 0 ? -10 : addMode === 'ten-more-less' ? 10 : parsedBRaw;
    const check = validateAddingWithin100(addMode, parsedA, parsedB);
    if (!check.valid) {
      playSound('nudge');
      setCustomErr(check.error ?? 'Check your numbers.');
      return;
    }
    playSound('step');
    applyProblem(addMode, parsedA, parsedB);
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    const trimmed = guidedInput.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: 'Enter a whole number first.' });
      return;
    }

    if (guidedStepIdx === 2) {
      const fb = getAddingWithin100Feedback(trimmed, sol);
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
    const stepDef = sol.steps[guidedStepIdx];
    if (guess === stepDef.expectedInput) {
      playSound('correct');
      setGuidedFeedback({ kind: 'ok', text: `Nice! ${stepDef.narration}` });
      setGuidedStepIdx((prev) => (prev === 0 ? 1 : 2));
      setGuidedInput('');
      setGuidedShowStep(false);
      window.setTimeout(() => guidedInputRef.current?.focus(), 20);
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: stepDef.promptTip });
    }
  }, [guidedDone, guidedInput, guidedStepIdx, sol, playSound]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    const next = generateG1Unit5SprintProblem(tab);
    applyProblem(next.solution.mode, next.solution.a, next.solution.b);
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved) return;
    const fb = getAddingWithin100Feedback(sprintInput, sprintProblem.solution);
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
  }, [sprintSolved, sprintProblem.solution, sprintInput, playSound]);

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprintProblem = useCallback(
    (nextFilter: 'all' | G1Unit5Tab = sprintFilter) => {
      playSound('click');
      sprintCheckLockRef.current = false;
      setSprintProblem((prev) =>
        generateG1Unit5SprintProblem(nextFilter, Math.random, getG1Unit5SprintKey(prev))
      );
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
      window.setTimeout(() => sprintInputRef.current?.focus(), 20);
    },
    [sprintFilter, playSound]
  );

  // Visual props
  const blockDisplay = useMemo(() => {
    if (mode === 'explore') {
      if (sol.isSubtraction) {
        return {
          tens: Math.floor(sol.answer / 10),
          ones: sol.finalOnes,
          showRegroupCue: false,
          hideTotal: exploreHideTotal,
        };
      }
      if (exploreBundled && sol.makesNewTen) {
        return {
          tens: Math.floor(sol.answer / 10),
          ones: sol.finalOnes,
          showRegroupCue: false,
          hideTotal: exploreHideTotal,
        };
      }
      return {
        tens: sol.combinedTensBeforeRegroup,
        ones: sol.combinedOnesBeforeRegroup,
        showRegroupCue: sol.makesNewTen,
        hideTotal: exploreHideTotal,
      };
    }

    if (mode === 'demo') {
      return {
        tens: activeDemoStep.displayTens,
        ones: activeDemoStep.displayOnes,
        showRegroupCue: activeDemoStep.showRegroupCue,
        hideTotal: !activeDemoStep.revealAnswer,
      };
    }

    // guided
    if (guidedDone) {
      return {
        tens: Math.floor(sol.answer / 10),
        ones: sol.finalOnes,
        showRegroupCue: false,
        hideTotal: false,
      };
    }
    if (guidedStepIdx === 0) {
      return {
        tens: sol.aTens,
        ones: sol.aOnes,
        showRegroupCue: false,
        hideTotal: true,
      };
    }
    const prevStep = sol.steps[guidedStepIdx - 1] ?? sol.steps[0];
    return {
      tens: prevStep.displayTens,
      ones: prevStep.displayOnes,
      showRegroupCue: prevStep.showRegroupCue,
      hideTotal: true,
    };
  }, [mode, sol, exploreBundled, exploreHideTotal, activeDemoStep, guidedDone, guidedStepIdx]);

  const numberLineJumps = useMemo(() => buildNumberLineJumps(sol), [sol]);
  const numberLineHidden =
    (mode === 'explore' && exploreHideTotal) ||
    (mode === 'demo' && !activeDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone);

  const storySpec = useMemo(() => {
    const sub: 'add-tens' | 'sub-tens' | 'make-new-ten' | 'ten-more-less' =
      addMode === 'add-multiple-10'
        ? 'add-tens'
        : addMode === 'sub-multiple-10'
          ? 'sub-tens'
          : addMode === 'ten-more-less'
            ? 'ten-more-less'
            : 'make-new-ten';
    return buildWordProblem({
      kind: 'g1-adding-within-100',
      sub,
      a: sol.a,
      b: sol.b,
    });
  }, [addMode, sol.a, sol.b]);

  const tabPresets = useMemo(() => {
    if (tab === 'make-new-ten') {
      return ADDING_100_PRESETS.filter((p) => p.mode === 'add-within-100');
    }
    return ADDING_100_PRESETS.filter((p) => p.mode !== 'add-within-100');
  }, [tab]);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-sky-700 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-white">
            Grade 1 · Unit 5
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            1.NBT.C.4–6
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Adding Within 100
          </h1>
        </div>
        <EarlyReaderToggle
          enabled={earlyReaderMode}
          onToggle={() => {
            playSound('click');
            setEarlyReaderMode(!earlyReaderMode);
          }}
          accent="sky"
        />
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

      <div className="mb-1 flex flex-wrap items-start gap-2">
        <QuickTipCard
          title="How to Add & Subtract Tens Within 100"
          steps={[
            {
              label: 'Add or Subtract Tens',
              detail: 'Multiples of 10 change only the tens rods while the ones cubes stay the same.',
              roleClass: 'role-amber',
            },
            {
              label: 'Bundle 10 Ones → 1 Ten',
              detail: 'When combining ones reaches 10 or more, make 1 new ten rod.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Jump 10 More / 10 Less',
              detail: '10 more adds 1 ten; 10 less takes away 1 ten.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Watch place value! Adding 5 ones to 28 adds 5 to the ones, not 50 to the tens."
        />
        <StoryContextCard className="mb-3" problem={storySpec} />
      </div>

      {mode !== 'sprint' && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Adding within 100 topics"
            className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-white p-1.5 shadow-xs"
          >
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(t.id)}
                  className={`min-h-[44px] cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition @min-[640px]:text-sm ${
                    active
                      ? 'bg-sky-700 text-white shadow-xs hover:bg-sky-800'
                      : 'text-[var(--ink-muted)] hover:bg-sky-50 hover:text-sky-900'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === 'add-tens' && (
            <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-white p-1.5 shadow-xs">
              {(
                [
                  { id: 'add-multiple-10', label: '+ Tens', a: 34, b: 20 },
                  { id: 'sub-multiple-10', label: '− Tens', a: 80, b: 30 },
                  { id: 'ten-more-less', label: '10 More', a: 56, b: 10 },
                  { id: 'ten-less', label: '10 Less', a: 56, b: -10 },
                ] as const
              ).map((item) => {
                const isSelected =
                  item.id === 'ten-less'
                    ? addMode === 'ten-more-less' && b < 0
                    : item.id === 'ten-more-less'
                      ? addMode === 'ten-more-less' && b > 0
                      : addMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      playSound('click');
                      applyProblem(
                        item.id === 'ten-less' ? 'ten-more-less' : item.id,
                        item.a,
                        item.b
                      );
                    }}
                    className={`min-h-[44px] cursor-pointer rounded-xl px-3 text-xs font-extrabold transition ${
                      isSelected
                        ? 'bg-sky-700 text-white hover:bg-sky-800'
                        : 'text-[var(--ink-muted)] hover:bg-sky-50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {mode === 'sprint' ? (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'add-tens', 'make-new-ten'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setSprintFilter(f);
                      handleNextSprintProblem(f);
                    }}
                    aria-pressed={sprintFilter === f}
                    className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold transition ${
                      sprintFilter === f
                        ? 'border-sky-700 bg-sky-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    {f === 'all'
                      ? 'All Topics'
                      : f === 'add-tens'
                        ? 'Add & Subtract Tens'
                        : 'Make a New Ten'}
                  </button>
                ))}
              </div>
              <SpeakButton
                text={sprintProblem.prompt}
                prominent={earlyReaderMode}
                label={earlyReaderMode ? 'Read to Me' : 'Listen'}
              />
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-4 text-center">
              <p
                className={
                  earlyReaderMode
                    ? 'text-base font-black leading-snug text-slate-900 sm:text-lg'
                    : 'text-sm font-black text-slate-900 sm:text-base'
                }
              >
                {sprintProblem.prompt}
              </p>
            </div>

            <div className="grid gap-4 @min-[900px]:grid-cols-2">
              <div className="flex justify-center">
                <BaseTenBlocksSvg
                  hundreds={0}
                  tens={
                    sprintSolved
                      ? Math.floor(sprintProblem.solution.answer / 10)
                      : sprintProblem.solution.aTens
                  }
                  ones={
                    sprintSolved
                      ? sprintProblem.solution.finalOnes
                      : sprintProblem.solution.aOnes
                  }
                  showRegroupCue={false}
                  hideTotal={!sprintSolved}
                />
              </div>
              <div className="flex justify-center">
                <OpenNumberLineSvg
                  range="0-100"
                  start={sprintProblem.solution.a}
                  jumps={buildNumberLineJumps(sprintProblem.solution)}
                  hideTarget={!sprintSolved}
                />
              </div>
            </div>

            {!sprintSolved ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  ref={sprintInputRef}
                  type="text"
                  inputMode="numeric"
                  aria-label="Sprint answer"
                  value={sprintInput}
                  onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                  placeholder="?"
                  className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-lg font-black text-emerald-950"
                />
                <button
                  type="button"
                  onClick={handleSprintCheck}
                  className="min-h-[48px] cursor-pointer rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
                >
                  Check
                </button>
              </div>
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => handleNextSprintProblem()}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
                >
                  <Dices className="h-4 w-4" aria-hidden="true" />
                  <span>Next Problem →</span>
                </button>
              </div>
            )}

            {sprintFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-center ${
                  earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold sm:text-sm'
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
          </div>
        ) : (
          <div className="grid gap-4 @min-[960px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                <div className="tabular-nums rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-base font-black text-slate-900">
                  {mode === 'explore' && !exploreHideTotal
                    ? sol.equationText
                    : mode === 'demo' && activeDemoStep.revealAnswer
                      ? sol.equationText
                      : mode === 'guided' && guidedDone
                        ? sol.equationText
                        : sol.questionText}
                </div>
                {mode === 'explore' && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setExploreHideTotal((h) => !h);
                    }}
                    aria-pressed={exploreHideTotal}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400 bg-sky-50 px-3 text-xs font-extrabold text-sky-900 hover:bg-sky-100"
                  >
                    {exploreHideTotal ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    <span>{exploreHideTotal ? 'Reveal Total' : 'Hide Total (?)'}</span>
                  </button>
                )}
              </div>

              <div className="flex justify-center">
                <BaseTenBlocksSvg
                  hundreds={0}
                  tens={blockDisplay.tens}
                  ones={blockDisplay.ones}
                  showRegroupCue={blockDisplay.showRegroupCue}
                  regroupDirection="bundle"
                  hideTotal={blockDisplay.hideTotal}
                  interactive={mode === 'explore' && sol.makesNewTen}
                  onBundleTen={() => {
                    if (sol.makesNewTen) {
                      playSound('step');
                      setExploreBundled(true);
                    }
                  }}
                  onUnbundleTen={() => {
                    if (exploreBundled) {
                      playSound('click');
                      setExploreBundled(false);
                    }
                  }}
                />
              </div>

              <div className="flex justify-center">
                <OpenNumberLineSvg
                  range="0-100"
                  start={sol.a}
                  jumps={numberLineJumps}
                  hideTarget={numberLineHidden}
                />
              </div>

              {mode === 'explore' && (
                <div className="space-y-2 rounded-2xl border border-sky-200 bg-sky-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className={
                        earlyReaderMode
                          ? 'flex-1 text-base font-black leading-snug text-sky-950 sm:text-lg'
                          : 'flex-1 text-xs font-bold text-[var(--ink-muted)] sm:text-sm'
                      }
                    >
                      {exploreHideTotal
                        ? sol.questionText
                        : `${sol.equationText} — ${formatG1TenOneWord(Math.floor(sol.answer / 10), 'ten')} and ${formatG1TenOneWord(sol.finalOnes, 'one')}.`}
                    </p>
                    <SpeakButton
                      text={speechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-900">Start:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const minA = addMode === 'sub-multiple-10' ? b : addMode === 'ten-more-less' && b < 0 ? 10 : 1;
                          const step = addMode === 'sub-multiple-10' ? 10 : 1;
                          applyProblem(addMode, Math.max(minA, a - step), b);
                        }}
                        aria-label="Decrease first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="tabular-nums min-w-[2.25rem] text-center text-base font-black">
                        {a}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxA =
                            addMode === 'sub-multiple-10'
                              ? 90
                              : addMode === 'ten-more-less' && b > 0
                                ? 90
                                : addMode === 'ten-more-less'
                                  ? 99
                                  : Math.min(99, 100 - b);
                          const step = addMode === 'sub-multiple-10' ? 10 : 1;
                          applyProblem(addMode, Math.min(maxA, a + step), b);
                        }}
                        aria-label="Increase first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    {addMode !== 'ten-more-less' && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-emerald-900">Change:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const step =
                              addMode === 'add-multiple-10' || addMode === 'sub-multiple-10' ? 10 : 1;
                            const minB =
                              addMode === 'add-multiple-10' || addMode === 'sub-multiple-10' ? 10 : 1;
                            applyProblem(addMode, a, Math.max(minB, b - step));
                          }}
                          aria-label="Decrease second number"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-emerald-400 bg-white text-emerald-950 hover:bg-emerald-50"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="tabular-nums min-w-[2.25rem] text-center text-base font-black">
                          {b}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const step =
                              addMode === 'add-multiple-10' || addMode === 'sub-multiple-10' ? 10 : 1;
                            const maxB =
                              addMode === 'sub-multiple-10'
                                ? Math.min(90, a)
                                : addMode === 'add-multiple-10'
                                  ? Math.floor((100 - a) / 10) * 10
                                  : Math.min(99, 100 - a);
                            applyProblem(addMode, a, Math.min(maxB, b + step));
                          }}
                          aria-label="Increase second number"
                          className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-emerald-400 bg-white text-emerald-950 hover:bg-emerald-50"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Sidebar */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-xs font-black uppercase tracking-wide text-slate-800">
                    Curated Examples
                  </h2>
                  <div className="grid gap-2">
                    {tabPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyProblem(preset.mode, preset.a, preset.b);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          addMode === preset.mode && a === preset.a && b === preset.b
                            ? 'border-sky-700 bg-sky-50 text-sky-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-sky-50/50'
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
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {activeDemoStep.stepNumber} of {sol.steps.length}
                    </span>
                    <SpeakButton
                      text={speechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeDemoStep.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }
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
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Problem</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftA}
                        onChange={(e) => setDraftA(e.target.value.replace(/[^\d]/g, ''))}
                        aria-label="First number"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <span className="text-sm font-black">{sol.isSubtraction ? '−' : '+'}</span>
                      {addMode === 'ten-more-less' ? (
                        <span className="tabular-nums min-w-[2rem] text-center text-sm font-black">
                          10
                        </span>
                      ) : (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftB}
                          onChange={(e) => setDraftB(e.target.value.replace(/[^\d]/g, ''))}
                          aria-label="Second number"
                          className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                        />
                      )}
                      <button
                        type="button"
                        onClick={handleApplyCustom}
                        className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800"
                      >
                        Load
                      </button>
                    </div>
                    {customErr && (
                      <p className="text-xs font-bold text-rose-700" role="alert">
                        {customErr}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {guidedStepIdx + 1} of {sol.steps.length}
                    </span>
                    <SpeakButton
                      text={speechText}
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
                      {activeGuidedStep.promptTitle}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        ref={guidedInputRef}
                        type="text"
                        inputMode="numeric"
                        value={guidedInput}
                        disabled={guidedDone}
                        onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleGuidedCheck();
                        }}
                        aria-label="Guided step answer"
                        placeholder="?"
                        className="min-h-[48px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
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
                      aria-pressed={guidedShowStep}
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
                      {activeGuidedStep.promptTip}
                    </div>
                  )}

                  {guidedFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`flex flex-wrap items-center gap-2 rounded-xl border p-3 ${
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
      </section>

      {printOverlay}
    </main>
  );
}
