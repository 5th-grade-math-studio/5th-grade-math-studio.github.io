import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import {
  ADD_PRESETS,
  buildRoundingDemoSteps,
  generateG3Unit3SprintProblem,
  getAddSprintFeedback,
  getAddStepFeedback,
  getRoundingFeedback,
  getSubSprintFeedback,
  getSubStepFeedback,
  ROUNDING_PRESETS,
  roundWithin1000,
  solveAddWithin1000,
  solveSubtractWithin1000,
  SUB_PRESETS,
  validateAddWithin1000,
  validateSubtractWithin1000,
  validateWholeInRange,
  type G3Unit3SprintProblem,
  type G3Unit3Tab,
  type PlaceKey,
  type RoundTarget,
} from '../../math/g3AddSub1000.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { PlaceValueVerticalBoard } from './components/PlaceValueVerticalBoard.tsx';
import { RoundingNumberLineSvg } from './components/RoundingNumberLineSvg.tsx';
import { buildG3AddSub1000Worksheet } from './worksheet.ts';

interface AddSub1000StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Start / Base', swatchClass: 'role-slate' },
  { label: 'Target / Active', swatchClass: 'role-amber' },
  { label: 'Answer / Rounded', swatchClass: 'role-emerald' },
  { label: 'Crossed Out', swatchClass: 'role-rose' },
  { label: 'Carry / Borrow / Mid', swatchClass: 'role-indigo' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2500,
  normal: 1600,
  fast: 900,
};

type SprintFilter = 'mixed' | G3Unit3Tab;

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G3Unit3Tab {
  if (raw === 'rounding' || raw === 'addition' || raw === 'subtraction') return raw;
  return 'rounding';
}

function parseNearest(raw?: string): RoundTarget {
  return raw === '100' ? 100 : 10;
}

const GUIDED_ROUND_POOL: Array<{ value: number; nearest: RoundTarget }> = [
  { value: 467, nearest: 10 },
  { value: 467, nearest: 100 },
  { value: 350, nearest: 100 },
  { value: 745, nearest: 10 },
  { value: 638, nearest: 100 },
  { value: 284, nearest: 10 },
];

const GUIDED_ADD_POOL: Array<[number, number]> = [
  [348, 276],
  [425, 193],
  [608, 295],
  [455, 545],
  [279, 468],
];

const GUIDED_SUB_POOL: Array<[number, number]> = [
  [500, 264],
  [703, 348],
  [1000, 437],
  [642, 287],
  [800, 356],
];

export function AddSub1000Studio({ params, updateParams }: AddSub1000StudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG3AddSub1000Worksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G3Unit3Tab>(() => parseTab(params.tab));
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const tabRef = useRef(tab);
  tabRef.current = tab;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStepIdx(0);
    setGuidedRoundStep(0);
    setGuidedStepIdx(0);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedDone(false);
    if (modeRef.current === 'sprint') {
      setSprintFilter(nextTab);
      setSprintProblem((prev) => generateG3Unit3SprintProblem(nextTab, Math.random, prev.key));
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
    }
  }, [params.tab]);

  // Tab 1: Rounding state (1..999)
  const [roundN, setRoundN] = useState<number>(() => {
    const check = validateWholeInRange(params.n ?? '467', 1, 999);
    return check.valid ? check.value : 467;
  });
  const [roundNearest, setRoundNearest] = useState<RoundTarget>(() => parseNearest(params.nearest));
  const [roundDraft, setRoundDraft] = useState<string>(() => String(roundN));
  const [roundErr, setRoundErr] = useState<string | null>(null);

  // Tab 2: Addition state (10..999, sum <= 1000)
  const [addA, setAddA] = useState<number>(() => {
    const a = Number.parseInt(params.a ?? '348', 10);
    const b = Number.parseInt(params.b ?? '276', 10);
    return validateAddWithin1000(a, b).valid ? a : 348;
  });
  const [addB, setAddB] = useState<number>(() => {
    const a = Number.parseInt(params.a ?? '348', 10);
    const b = Number.parseInt(params.b ?? '276', 10);
    return validateAddWithin1000(a, b).valid ? b : 276;
  });
  const [addDraftA, setAddDraftA] = useState<string>(() => String(addA));
  const [addDraftB, setAddDraftB] = useState<string>(() => String(addB));
  const [addErr, setAddErr] = useState<string | null>(null);

  // Tab 3: Subtraction state (10 <= b < a <= 1000)
  const [subA, setSubA] = useState<number>(() => {
    const a = Number.parseInt(params.sa ?? '500', 10);
    const b = Number.parseInt(params.sb ?? '264', 10);
    return validateSubtractWithin1000(a, b).valid ? a : 500;
  });
  const [subB, setSubB] = useState<number>(() => {
    const a = Number.parseInt(params.sa ?? '500', 10);
    const b = Number.parseInt(params.sb ?? '264', 10);
    return validateSubtractWithin1000(a, b).valid ? b : 264;
  });
  const [subDraftA, setSubDraftA] = useState<string>(() => String(subA));
  const [subDraftB, setSubDraftB] = useState<string>(() => String(subB));
  const [subErr, setSubErr] = useState<string | null>(null);

  // Explore toggles
  const [exploreShowRegrouping, setExploreShowRegrouping] = useState<boolean>(true);
  const [exploreRevealedPlaces, setExploreRevealedPlaces] = useState<Set<PlaceKey>>(
    () => new Set<PlaceKey>(['th', 'h', 't', 'o'])
  );

  // Demo state
  const [demoStepIdx, setDemoStepIdx] = useState<number>(0);
  const [demoPlaying, setDemoPlaying] = useState<boolean>(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');

  // Guided state
  const [guidedRoundStep, setGuidedRoundStep] = useState<0 | 1>(0);
  const [guidedStepIdx, setGuidedStepIdx] = useState<number>(0);
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<SprintFilter>('mixed');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G3Unit3SprintProblem>(() =>
    generateG3Unit3SprintProblem(parseTab(params.tab))
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Derived math models
  const roundResult = useMemo(() => roundWithin1000(roundN, roundNearest), [roundN, roundNearest]);
  const roundDemoSteps = useMemo(() => buildRoundingDemoSteps(roundN, roundNearest), [roundN, roundNearest]);
  const addSolution = useMemo(() => solveAddWithin1000(addA, addB), [addA, addB]);
  const subSolution = useMemo(() => solveSubtractWithin1000(subA, subB), [subA, subB]);

  const activeVerticalSol = tab === 'addition' ? addSolution : subSolution;

  const exploreAllResultPlaces = useMemo(
    () => activeVerticalSol.columns.filter((c) => !c.resultBlank).map((c) => c.place),
    [activeVerticalSol]
  );
  const exploreRevealAnswer = useMemo(
    () =>
      exploreAllResultPlaces.length > 0 &&
      exploreAllResultPlaces.every((p) => exploreRevealedPlaces.has(p)),
    [exploreAllResultPlaces, exploreRevealedPlaces]
  );

  const totalDemoSteps = useMemo(() => {
    if (tab === 'rounding') return roundDemoSteps.length;
    return activeVerticalSol.steps.length + 1; // 0 = initial stacked setup, 1..N = steps
  }, [tab, roundDemoSteps.length, activeVerticalSol.steps.length]);

  const maxDemoIdx = totalDemoSteps - 1;

  // Apply functions
  const applyRounding = useCallback(
    (nextN: number, nextNearest: RoundTarget) => {
      const clamped = Math.max(1, Math.min(999, Math.trunc(nextN)));
      setRoundN(clamped);
      setRoundNearest(nextNearest);
      setRoundDraft(String(clamped));
      setRoundErr(null);
      setDemoStepIdx(0);
      setDemoPlaying(false);
      setGuidedRoundStep(0);
      setGuidedInput('');
      setGuidedFeedback(null);
      setGuidedDone(false);
      updateParams({ n: String(clamped), nearest: String(nextNearest) });
    },
    [updateParams]
  );

  const applyAddition = useCallback(
    (nextA: number, nextB: number) => {
      const check = validateAddWithin1000(nextA, nextB);
      if (!check.valid) {
        playSound('nudge');
        setAddErr(check.error ?? 'Check your numbers.');
        return;
      }
      setAddA(nextA);
      setAddB(nextB);
      setAddDraftA(String(nextA));
      setAddDraftB(String(nextB));
      setAddErr(null);
      setExploreRevealedPlaces(new Set<PlaceKey>(['th', 'h', 't', 'o']));
      setDemoStepIdx(0);
      setDemoPlaying(false);
      setGuidedStepIdx(0);
      setGuidedInput('');
      setGuidedFeedback(null);
      setGuidedDone(false);
      updateParams({ a: String(nextA), b: String(nextB) });
    },
    [playSound, updateParams]
  );

  const applySubtraction = useCallback(
    (nextA: number, nextB: number) => {
      const check = validateSubtractWithin1000(nextA, nextB);
      if (!check.valid) {
        playSound('nudge');
        setSubErr(check.error ?? 'Check your numbers.');
        return;
      }
      setSubA(nextA);
      setSubB(nextB);
      setSubDraftA(String(nextA));
      setSubDraftB(String(nextB));
      setSubErr(null);
      setExploreRevealedPlaces(new Set<PlaceKey>(['th', 'h', 't', 'o']));
      setDemoStepIdx(0);
      setDemoPlaying(false);
      setGuidedStepIdx(0);
      setGuidedInput('');
      setGuidedFeedback(null);
      setGuidedDone(false);
      updateParams({ sa: String(nextA), sb: String(nextB) });
    },
    [playSound, updateParams]
  );

  const handleLoadCustomRound = () => {
    const check = validateWholeInRange(roundDraft, 1, 999, 'Number');
    if (!check.valid) {
      playSound('nudge');
      setRoundErr(check.error ?? 'Enter a whole number from 1 to 999.');
      return;
    }
    playSound('click');
    applyRounding(check.value, roundNearest);
  };

  const handleLoadCustomAdd = () => {
    const ca = validateWholeInRange(addDraftA, 10, 999, 'First number');
    const cb = validateWholeInRange(addDraftB, 10, 999, 'Second number');
    if (!ca.valid || !cb.valid) {
      playSound('nudge');
      setAddErr(ca.error ?? cb.error ?? 'Enter whole numbers from 10 to 999.');
      return;
    }
    playSound('click');
    applyAddition(ca.value, cb.value);
  };

  const handleLoadCustomSub = () => {
    const ca = validateWholeInRange(subDraftA, 11, 1000, 'Top number');
    const cb = validateWholeInRange(subDraftB, 10, 999, 'Bottom number');
    if (!ca.valid || !cb.valid) {
      playSound('nudge');
      setSubErr(ca.error ?? cb.error ?? 'Enter valid whole numbers.');
      return;
    }
    playSound('click');
    applySubtraction(ca.value, cb.value);
  };

  // Compute revealed sets for Vertical Board in Demo / Guided / Explore
  const computeBoardSets = useCallback(
    (stepCount: number) => {
      const revealedPlaces = new Set<PlaceKey>();
      const revealedCarries = new Set<PlaceKey>();
      const revealedBorrows = new Set<PlaceKey>();

      if (activeVerticalSol.op === 'add') {
        for (let i = 0; i < Math.min(stepCount, activeVerticalSol.steps.length); i++) {
          const st = activeVerticalSol.steps[i];
          revealedPlaces.add(st.place);
          if (st.carryOut > 0 && st.carryIntoPlace) {
            revealedCarries.add(st.carryIntoPlace);
          }
        }
      } else {
        for (let i = 0; i < Math.min(stepCount, activeVerticalSol.steps.length); i++) {
          const st = activeVerticalSol.steps[i];
          if (st.stepType === 'subtract') {
            revealedPlaces.add(st.place);
          }
          for (const cp of st.changedPlaces) {
            revealedBorrows.add(cp);
          }
        }
      }
      return { revealedPlaces, revealedCarries, revealedBorrows };
    },
    [activeVerticalSol]
  );

  const exploreCarries = useMemo(() => {
    const s = new Set<PlaceKey>();
    if (addSolution.op === 'add') {
      for (const col of addSolution.columns) {
        if (col.carryIn > 0) s.add(col.place);
      }
    }
    return s;
  }, [addSolution]);

  const exploreBorrows = useMemo(() => {
    const s = new Set<PlaceKey>();
    for (const col of subSolution.columns) {
      if (col.digitA !== null && col.finalTopDigit !== null && col.finalTopDigit !== col.digitA) {
        s.add(col.place);
      }
    }
    return s;
  }, [subSolution]);

  const demoBoardSets = useMemo(() => computeBoardSets(demoStepIdx), [computeBoardSets, demoStepIdx]);
  const guidedBoardSets = useMemo(() => computeBoardSets(guidedStepIdx), [computeBoardSets, guidedStepIdx]);

  const demoOverrideTops = useMemo(() => {
    if (tab !== 'subtraction') return undefined;
    if (demoStepIdx === 0) return {};
    const idx = Math.min(demoStepIdx - 1, subSolution.steps.length - 1);
    return subSolution.steps[idx]?.topSnapshotAfter;
  }, [tab, demoStepIdx, subSolution.steps]);

  const guidedOverrideTops = useMemo(() => {
    if (tab !== 'subtraction') return undefined;
    if (guidedStepIdx === 0) return {};
    const idx = Math.min(guidedStepIdx - 1, subSolution.steps.length - 1);
    return subSolution.steps[idx]?.topSnapshotAfter;
  }, [tab, guidedStepIdx, subSolution.steps]);

  const demoCrossedIntermediates = useMemo(() => {
    if (tab !== 'subtraction' || demoStepIdx === 0) return undefined;
    const idx = Math.min(demoStepIdx - 1, subSolution.steps.length - 1);
    return subSolution.steps[idx]?.crossedIntermediate;
  }, [tab, demoStepIdx, subSolution.steps]);

  const guidedCrossedIntermediates = useMemo(() => {
    if (tab !== 'subtraction' || guidedStepIdx === 0) return undefined;
    const idx = Math.min(guidedStepIdx - 1, subSolution.steps.length - 1);
    return subSolution.steps[idx]?.crossedIntermediate;
  }, [tab, guidedStepIdx, subSolution.steps]);

  const activeDemoVerticalStep =
    tab !== 'rounding' && demoStepIdx > 0 ? activeVerticalSol.steps[demoStepIdx - 1] ?? null : null;

  const activeGuidedVerticalStep =
    tab !== 'rounding' && !guidedDone ? activeVerticalSol.steps[guidedStepIdx] ?? null : null;

  const demoActiveRegroupPlace: PlaceKey | null = useMemo(() => {
    if (!activeDemoVerticalStep) return null;
    if (activeDemoVerticalStep.op === 'add' && activeDemoVerticalStep.carryOut > 0) {
      return activeDemoVerticalStep.carryIntoPlace;
    }
    if (activeDemoVerticalStep.op === 'sub' && activeDemoVerticalStep.stepType === 'borrow') {
      return activeDemoVerticalStep.place;
    }
    return null;
  }, [activeDemoVerticalStep]);

  const guidedActiveRegroupPlace: PlaceKey | null = useMemo(() => {
    if (!activeGuidedVerticalStep) return null;
    if (activeGuidedVerticalStep.op === 'add' && activeGuidedVerticalStep.carryIn > 0) {
      return activeGuidedVerticalStep.place;
    }
    if (
      activeGuidedVerticalStep.op === 'sub' &&
      activeGuidedVerticalStep.stepType === 'subtract' &&
      activeGuidedVerticalStep.effectiveTop !== activeGuidedVerticalStep.digitA
    ) {
      return activeGuidedVerticalStep.place;
    }
    return null;
  }, [activeGuidedVerticalStep]);

  // Demo Auto-play & keyboard arrows (StrictMode-safe: playSound outside state updater)
  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStepIdx >= maxDemoIdx) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      const next = Math.min(maxDemoIdx, demoStepIdx + 1);
      playSound(next === maxDemoIdx ? 'complete' : 'step');
      setDemoStepIdx(next);
    }, SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStepIdx, maxDemoIdx, demoSpeed, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        const next = Math.min(maxDemoIdx, demoStepIdx + 1);
        if (next !== demoStepIdx) {
          playSound(next === maxDemoIdx ? 'complete' : 'step');
          setDemoStepIdx(next);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        const prev = Math.max(0, demoStepIdx - 1);
        if (prev !== demoStepIdx) {
          playSound('click');
          setDemoStepIdx(prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStepIdx, maxDemoIdx, playSound]);

  // Guided check & show step handlers
  const handleGuidedCheck = useCallback(() => {
    if (guidedDone || !guidedInput.trim()) return;

    if (tab === 'rounding') {
      if (guidedRoundStep === 0) {
        const check = validateWholeInRange(guidedInput, 0, 9, 'decider digit');
        if (check.valid && check.value === roundResult.deciderDigit) {
          playSound('correct');
          setGuidedRoundStep(1);
          setGuidedInput('');
          setGuidedFeedback({
            kind: 'ok',
            text: `Nice! The ${roundResult.deciderPlaceLabel} digit is ${roundResult.deciderDigit}. Now round ${roundResult.value} to the nearest ${roundResult.nearest}.`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 30);
        } else {
          playSound('nudge');
          setGuidedFeedback({
            kind: 'err',
            text: `Look at the ${roundResult.deciderPlaceLabel} place in ${roundResult.value} (one place to the right of ${roundResult.nearestLabel}). What digit is there?`,
          });
        }
        return;
      }

      const fb = getRoundingFeedback(roundResult, guidedInput);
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

    if (tab === 'addition' && activeGuidedVerticalStep?.op === 'add') {
      const fb = getAddStepFeedback(activeGuidedVerticalStep, guidedInput);
      if (fb.ok) {
        const isLast = guidedStepIdx + 1 >= addSolution.steps.length;
        playSound(isLast ? 'complete' : 'correct');
        setGuidedFeedback({ kind: 'ok', text: fb.message });
        setGuidedStepIdx((p) => p + 1);
        setGuidedInput('');
        if (isLast) setGuidedDone(true);
        else window.setTimeout(() => guidedInputRef.current?.focus(), 30);
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    if (tab === 'subtraction' && activeGuidedVerticalStep?.op === 'sub') {
      const fb = getSubStepFeedback(activeGuidedVerticalStep, guidedInput);
      if (fb.ok) {
        const isLast = guidedStepIdx + 1 >= subSolution.steps.length;
        playSound(isLast ? 'complete' : 'correct');
        setGuidedFeedback({ kind: 'ok', text: fb.message });
        setGuidedStepIdx((p) => p + 1);
        setGuidedInput('');
        if (isLast) setGuidedDone(true);
        else window.setTimeout(() => guidedInputRef.current?.focus(), 30);
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    }
  }, [
    guidedDone,
    guidedInput,
    tab,
    guidedRoundStep,
    roundResult,
    activeGuidedVerticalStep,
    guidedStepIdx,
    addSolution.steps.length,
    subSolution.steps.length,
    playSound,
  ]);

  const handleGuidedShowStep = useCallback(() => {
    if (guidedDone) return;
    playSound('step');
    if (tab === 'rounding') {
      if (guidedRoundStep === 0) {
        setGuidedRoundStep(1);
        setGuidedInput('');
        setGuidedFeedback({
          kind: 'info',
          text: `Shown: The ${roundResult.deciderPlaceLabel} digit is ${roundResult.deciderDigit}. Now enter ${roundResult.value} rounded to the nearest ${roundResult.nearest}.`,
        });
      } else {
        setGuidedDone(true);
        setGuidedInput('');
        setGuidedFeedback({ kind: 'ok', text: roundResult.explanation });
      }
      return;
    }

    const st = activeGuidedVerticalStep;
    if (!st) return;
    const isLast = guidedStepIdx + 1 >= activeVerticalSol.steps.length;
    setGuidedFeedback({ kind: 'info', text: st.narration });
    setGuidedStepIdx((p) => p + 1);
    setGuidedInput('');
    if (isLast) setGuidedDone(true);
  }, [
    guidedDone,
    tab,
    guidedRoundStep,
    roundResult,
    activeGuidedVerticalStep,
    guidedStepIdx,
    activeVerticalSol.steps.length,
    playSound,
  ]);

  const handleNextGuidedProblem = () => {
    playSound('click');
    if (tab === 'rounding') {
      const idx = GUIDED_ROUND_POOL.findIndex((p) => p.value === roundN && p.nearest === roundNearest);
      const next = GUIDED_ROUND_POOL[(idx + 1) % GUIDED_ROUND_POOL.length];
      applyRounding(next.value, next.nearest);
    } else if (tab === 'addition') {
      const idx = GUIDED_ADD_POOL.findIndex(([a, b]) => a === addA && b === addB);
      const [na, nb] = GUIDED_ADD_POOL[(idx + 1) % GUIDED_ADD_POOL.length];
      applyAddition(na, nb);
    } else {
      const idx = GUIDED_SUB_POOL.findIndex(([a, b]) => a === subA && b === subB);
      const [na, nb] = GUIDED_SUB_POOL[(idx + 1) % GUIDED_SUB_POOL.length];
      applySubtraction(na, nb);
    }
  };

  // Sprint handlers
  const handleSprintCheck = useCallback(() => {
    if (sprintSolved || !sprintInput.trim()) return;
    const fb =
      sprintProblem.kind === 'round'
        ? getRoundingFeedback(sprintProblem.roundingResult, sprintInput)
        : sprintProblem.kind === 'add'
          ? getAddSprintFeedback(sprintProblem.solution, sprintInput)
          : getSubSprintFeedback(sprintProblem.solution, sprintInput);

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
      setSprintStats((prev) => ({
        ...prev,
        streak: 0,
        attempts: prev.attempts + 1,
      }));
    }
  }, [sprintSolved, sprintInput, sprintProblem, playSound]);

  const handleNextSprintProblem = useCallback(
    (filter: SprintFilter = sprintFilter) => {
      playSound('click');
      setSprintProblem((prev) =>
        generateG3Unit3SprintProblem(filter === 'mixed' ? undefined : filter, Math.random, prev.key)
      );
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
      window.setTimeout(() => sprintInputRef.current?.focus(), 20);
    },
    [sprintFilter, playSound]
  );

  // Keypad integration
  useEffect(() => {
    if (mode === 'guided' && !guidedDone) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 4 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'sprint' && !sprintSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 4 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, guidedDone, sprintSolved, handleGuidedCheck, handleSprintCheck, registerKeypadHandler]);

  // Narration & speech text
  const demoNarration = useMemo(() => {
    if (tab === 'rounding') {
      const st = roundDemoSteps[Math.min(demoStepIdx, roundDemoSteps.length - 1)];
      return st ? `Step ${st.stepNumber}: ${st.title}. ${st.narration}` : '';
    }
    if (demoStepIdx === 0) {
      return `Line up ${activeVerticalSol.hasThousands ? 'Th | H | T | O' : 'H | T | O'} columns cleanly. Press Next Step (or →) to start in the Ones column.`;
    }
    const st = activeVerticalSol.steps[Math.min(demoStepIdx - 1, activeVerticalSol.steps.length - 1)];
    return st ? `Step ${st.stepNumber}: ${st.title}. ${st.narration}` : '';
  }, [tab, roundDemoSteps, demoStepIdx, activeVerticalSol]);

  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') return sprintFeedback?.text ?? sprintProblem.prompt;
    if (mode === 'demo') return demoNarration;
    if (mode === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (tab === 'rounding') {
        return guidedRoundStep === 0
          ? `Step 1: Look at ${roundResult.value}. What digit is in the ${roundResult.deciderPlaceLabel} decider place?`
          : `Step 2: Round ${roundResult.value} to the nearest ${roundResult.nearest}.`;
      }
      if (activeGuidedVerticalStep) return activeGuidedVerticalStep.promptTitle;
      return `Complete! ${activeVerticalSol.equationLabel}`;
    }
    // explore
    if (tab === 'rounding') return roundResult.explanation;
    return exploreRevealAnswer
      ? activeVerticalSol.equationLabel
      : `Exploring ${activeVerticalSol.a} ${activeVerticalSol.op === 'add' ? 'plus' : 'minus'} ${activeVerticalSol.b}.`;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem.prompt,
    demoNarration,
    guidedFeedback,
    guidedRoundStep,
    roundResult,
    activeGuidedVerticalStep,
    activeVerticalSol,
    exploreRevealAnswer,
  ]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoPlaying(false);
    setDemoStepIdx(0);
    setGuidedRoundStep(0);
    setGuidedStepIdx(0);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedDone(false);
    if (nextMode === 'sprint') {
      setSprintFilter(tab);
      setSprintProblem((prev) => generateG3Unit3SprintProblem(tab, Math.random, prev.key));
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
    }
    updateParams({ mode: nextMode, tab });
  };

  const handleTabChange = (nextTab: G3Unit3Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStepIdx(0);
    setGuidedRoundStep(0);
    setGuidedStepIdx(0);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedDone(false);
    if (mode === 'sprint') {
      setSprintFilter(nextTab);
      setSprintProblem((prev) => generateG3Unit3SprintProblem(nextTab, Math.random, prev.key));
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
    }
    updateParams({ tab: nextTab });
  };

  const renderProblemControls = () => {
    if (tab === 'rounding') {
      return (
        <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Presets:
              </span>
              {ROUNDING_PRESETS.map((p) => {
                const active = roundN === p.value && roundNearest === p.nearest;
                return (
                  <button
                    key={`${p.value}-${p.nearest}`}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      applyRounding(p.value, p.nearest);
                    }}
                    className={`min-h-[44px] rounded-full border px-3 py-1.5 text-xs font-extrabold tabular-nums transition ${
                      active
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                    }`}
                  >
                    {p.value} → {p.nearest}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-extrabold">
                {([10, 100] as const).map((target) => (
                  <button
                    key={target}
                    type="button"
                    aria-pressed={roundNearest === target}
                    onClick={() => {
                      playSound('click');
                      applyRounding(roundN, target);
                    }}
                    className={`min-h-[44px] rounded-lg px-3 py-1.5 tabular-nums transition ${
                      roundNearest === target
                        ? 'bg-amber-700 text-white'
                        : 'text-[var(--ink-muted)] hover:bg-amber-50'
                    }`}
                  >
                    Nearest {target}
                  </button>
                ))}
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={roundDraft}
                aria-label="Number to round (1 to 999)"
                onChange={(e) => setRoundDraft(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && handleLoadCustomRound()}
                className="tabular-nums min-h-[44px] w-20 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
              />
              <button
                type="button"
                onClick={handleLoadCustomRound}
                className="min-h-[44px] rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800"
              >
                Load
              </button>
            </div>
          </div>

          {mode === 'explore' && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-white p-2.5">
              <span className="text-xs font-extrabold text-amber-950">Slide or step (1–999):</span>
              <div className="flex flex-1 items-center gap-1.5 min-w-[200px]">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    applyRounding(roundN - 10, roundNearest);
                  }}
                  disabled={roundN <= 1}
                  className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-white px-2 text-xs font-black tabular-nums hover:bg-amber-50 disabled:opacity-40"
                >
                  −10
                </button>
                <button
                  type="button"
                  aria-label="Decrease by 1"
                  onClick={() => {
                    playSound('click');
                    applyRounding(roundN - 1, roundNearest);
                  }}
                  disabled={roundN <= 1}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-amber-50 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={999}
                  value={roundN}
                  aria-label="Number slider"
                  onChange={(e) => applyRounding(Number(e.target.value), roundNearest)}
                  className="w-full accent-amber-700"
                />
                <button
                  type="button"
                  aria-label="Increase by 1"
                  onClick={() => {
                    playSound('click');
                    applyRounding(roundN + 1, roundNearest);
                  }}
                  disabled={roundN >= 999}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-amber-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    applyRounding(roundN + 10, roundNearest);
                  }}
                  disabled={roundN >= 999}
                  className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-white px-2 text-xs font-black tabular-nums hover:bg-amber-50 disabled:opacity-40"
                >
                  +10
                </button>
              </div>
            </div>
          )}

          {roundErr && (
            <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">
              {roundErr}
            </div>
          )}
        </div>
      );
    }

    const isAdd = tab === 'addition';
    const presets = isAdd ? ADD_PRESETS : SUB_PRESETS;
    const curA = isAdd ? addA : subA;
    const curB = isAdd ? addB : subB;
    const draftA = isAdd ? addDraftA : subDraftA;
    const draftB = isAdd ? addDraftB : subDraftB;
    const err = isAdd ? addErr : subErr;

    return (
      <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
              Presets:
            </span>
            {presets.map((p) => {
              const active = curA === p.a && curB === p.b;
              return (
                <button
                  key={`${p.a}-${p.b}`}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    if (isAdd) applyAddition(p.a, p.b);
                    else applySubtraction(p.a, p.b);
                  }}
                  className={`min-h-[44px] rounded-full border px-3 py-1.5 text-xs font-extrabold tabular-nums transition ${
                    active
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                  }`}
                >
                  {p.a} {isAdd ? '+' : '−'} {p.b}{' '}
                  <span className={`text-[10px] ${active ? 'text-amber-100' : 'text-[var(--ink-soft)]'}`}>
                    ({p.tag})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              value={draftA}
              aria-label={isAdd ? 'First addend' : 'Top number'}
              onChange={(e) => {
                const clean = e.target.value.replace(/[^\d]/g, '');
                if (isAdd) setAddDraftA(clean);
                else setSubDraftA(clean);
              }}
              onKeyDown={(e) => e.key === 'Enter' && (isAdd ? handleLoadCustomAdd() : handleLoadCustomSub())}
              className="tabular-nums min-h-[44px] w-20 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
            />
            <span className="text-base font-black text-amber-800">{isAdd ? '+' : '−'}</span>
            <input
              type="text"
              inputMode="numeric"
              value={draftB}
              aria-label={isAdd ? 'Second addend' : 'Bottom number'}
              onChange={(e) => {
                const clean = e.target.value.replace(/[^\d]/g, '');
                if (isAdd) setAddDraftB(clean);
                else setSubDraftB(clean);
              }}
              onKeyDown={(e) => e.key === 'Enter' && (isAdd ? handleLoadCustomAdd() : handleLoadCustomSub())}
              className="tabular-nums min-h-[44px] w-20 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
            />
            <button
              type="button"
              onClick={isAdd ? handleLoadCustomAdd : handleLoadCustomSub}
              className="min-h-[44px] rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800"
            >
              Load
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                const p = generateG3Unit3SprintProblem(isAdd ? 'addition' : 'subtraction');
                if (p.kind === 'add') applyAddition(p.a, p.b);
                else if (p.kind === 'sub') applySubtraction(p.a, p.b);
              }}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-amber-50"
            >
              <Dices className="h-3.5 w-3.5 text-amber-700" />
              Random
            </button>
          </div>
        </div>

        {err && (
          <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">
            {err}
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-amber-900">
            Grade 3 · Unit 3
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            3.NBT.A.1–2
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Add &amp; Subtract Within 1,000
          </h1>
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

      <div className="mb-1 flex flex-wrap items-start gap-2">
        <QuickTipCard
          title="How to Round, Add & Subtract Within 1,000"
          steps={[
            {
              label: 'Find Benchmarks to Round',
              detail: 'Check the midpoint halfway between tens or hundreds. At 5 or more (≥ 5), round UP!',
              roleClass: 'role-indigo',
            },
            {
              label: 'Work Right to Left',
              detail: 'Line up H | T | O columns and start in the Ones place, then Tens, then Hundreds.',
              roleClass: 'role-amber',
            },
            {
              label: 'Regroup Across Zeros',
              detail: 'When borrowing across a 0, that 0 first becomes 10 and then lends 1 — leaving 9!',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Never subtract upside down (like flipping 0 − 4 into 4 − 0), and don't leave a borrowed-across 0 as 10 instead of 9!"
        />
        <StoryContextCard
          className="mb-3"
          problem={buildWordProblem(
            mode === 'sprint'
              ? sprintProblem.kind === 'round'
                ? { kind: 'g3-add-sub-1000', sub: 'round', value: sprintProblem.value, nearest: sprintProblem.nearest }
                : sprintProblem.kind === 'add'
                  ? { kind: 'g3-add-sub-1000', sub: 'add', a: sprintProblem.a, b: sprintProblem.b }
                  : { kind: 'g3-add-sub-1000', sub: 'sub', a: sprintProblem.a, b: sprintProblem.b }
              : tab === 'rounding'
                ? { kind: 'g3-add-sub-1000', sub: 'round', value: roundN, nearest: roundNearest }
                : tab === 'addition'
                  ? { kind: 'g3-add-sub-1000', sub: 'add', a: addA, b: addB }
                  : { kind: 'g3-add-sub-1000', sub: 'sub', a: subA, b: subB }
          )}
        />
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {mode === 'sprint' && (
          <SprintScoreboard
            stats={sprintStats}
            onReset={() => {
              playSound('click');
              setSprintStats(INITIAL_SPRINT_STATS);
            }}
          />
        )}

        {/* 3-Tab Sub-Switcher */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Unit 3 math topics"
            className="inline-flex flex-wrap gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
          >
            {(
              [
                { id: 'rounding', label: 'Round to 10 / 100' },
                { id: 'addition', label: 'Add Within 1,000' },
                { id: 'subtraction', label: 'Subtract & Across Zeros' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(item.id)}
                  className={`min-h-[44px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                    active
                      ? 'bg-amber-700 text-white shadow-sm'
                      : 'text-[var(--ink-muted)] hover:bg-white/80 hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <SpeakButton text={activeSpeechText} />
        </div>

        {/* ==================== MODE 1: EXPLORE ==================== */}
        {mode === 'explore' && (
          <div className="space-y-4">
            {renderProblemControls()}

            {tab === 'rounding' ? (
              <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/45 p-3 sm:p-4">
                <RoundingNumberLineSvg result={roundResult} />
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-bold text-emerald-950 sm:text-sm">
                  <span className="tabular-nums">{roundResult.explanation}</span>
                  <SpeakButton text={roundResult.explanation} />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={exploreShowRegrouping}
                    onClick={() => {
                      playSound('click');
                      setExploreShowRegrouping((v) => !v);
                    }}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                      exploreShowRegrouping
                        ? 'border-indigo-400 bg-indigo-100 text-indigo-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    {exploreShowRegrouping ? 'Regrouping Marks On' : 'Regrouping Marks Off'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={exploreRevealAnswer}
                    onClick={() => {
                      playSound('click');
                      if (exploreRevealAnswer) {
                        setExploreRevealedPlaces(new Set());
                      } else {
                        setExploreRevealedPlaces(new Set(exploreAllResultPlaces));
                      }
                    }}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                      exploreRevealAnswer
                        ? 'border-emerald-400 bg-emerald-100 text-emerald-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    {exploreRevealAnswer ? 'Hide All' : 'Reveal All'}
                  </button>
                  <span className="text-xs font-semibold text-[var(--ink-soft)]">
                    Tap any answer box to reveal or hide its digit
                  </span>
                </div>

                <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                  <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/45 p-3 sm:p-4">
                    <PlaceValueVerticalBoard
                      solution={activeVerticalSol}
                      showRegrouping={exploreShowRegrouping}
                      revealedPlaces={exploreRevealedPlaces}
                      revealedCarries={exploreShowRegrouping ? exploreCarries : new Set()}
                      revealedBorrows={exploreShowRegrouping ? exploreBorrows : new Set()}
                      revealAllResult={exploreRevealAnswer}
                      defaultShowBase10={true}
                      interactive={true}
                      onTogglePlace={(place) => {
                        playSound('click');
                        setExploreRevealedPlaces((prev) => {
                          const next = new Set(prev);
                          if (next.has(place)) next.delete(place);
                          else next.add(place);
                          return next;
                        });
                      }}
                    />
                  </div>

                  <div className="min-w-0 space-y-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/65 p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                        Step-by-Step Breakdown
                      </span>
                      <span className="tabular-nums rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-950">
                        {exploreRevealAnswer ? activeVerticalSol.equationLabel : `${activeVerticalSol.a} ${activeVerticalSol.op === 'add' ? '+' : '−'} ${activeVerticalSol.b} = ?`}
                      </span>
                    </div>
                    <ol className="space-y-1.5">
                      {activeVerticalSol.steps.map((st) => (
                        <li
                          key={st.stepNumber}
                          className="rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                        >
                          <span className="mr-1.5 font-black text-amber-800">Step {st.stepNumber}:</span>
                          <span className="tabular-nums">{st.narration}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== MODE 2: DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            {renderProblemControls()}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStepIdx === 0}
                  onClick={() => {
                    playSound('click');
                    setDemoPlaying(false);
                    setDemoStepIdx((p) => Math.max(0, p - 1));
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink)] disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev Step
                </button>
                <button
                  type="button"
                  disabled={demoStepIdx >= maxDemoIdx}
                  onClick={() => {
                    const next = Math.min(maxDemoIdx, demoStepIdx + 1);
                    playSound(next === maxDemoIdx ? 'complete' : 'step');
                    setDemoPlaying(false);
                    setDemoStepIdx(next);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={demoPlaying}
                  onClick={() => {
                    playSound('click');
                    if (demoStepIdx >= maxDemoIdx) setDemoStepIdx(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-2 text-xs font-extrabold ${
                    demoPlaying
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800'
                  }`}
                >
                  {demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {demoPlaying ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setDemoPlaying(false);
                    setDemoStepIdx(0);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink-muted)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={demoSpeed === s}
                      onClick={() => setDemoSpeed(s)}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 capitalize ${
                        demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  {tab === 'rounding' ? `Step ${demoStepIdx + 1} / ${totalDemoSteps}` : `Step ${demoStepIdx} / ${maxDemoIdx}`}
                </span>
                <span className="hidden rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--ink-soft)] sm:inline-flex">
                  Keys: ← →
                </span>
              </div>
            </div>

            <div className="animate-step-pop flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm font-semibold text-indigo-950">
              <span className="tabular-nums">{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            {tab === 'rounding' ? (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/45 p-3 sm:p-4">
                {(() => {
                  const st = roundDemoSteps[Math.min(demoStepIdx, roundDemoSteps.length - 1)];
                  return (
                    <RoundingNumberLineSvg
                      result={roundResult}
                      revealBounds={st.revealBounds}
                      revealMidpoint={st.revealMidpoint}
                      revealMarker={st.revealMarker}
                      revealDecider={st.revealDecider}
                      revealRounded={st.revealRounded}
                    />
                  );
                })()}
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/45 p-3 sm:p-4">
                <PlaceValueVerticalBoard
                  solution={activeVerticalSol}
                  showRegrouping={true}
                  revealedPlaces={demoBoardSets.revealedPlaces}
                  revealedCarries={demoBoardSets.revealedCarries}
                  revealedBorrows={demoBoardSets.revealedBorrows}
                  overrideTops={demoOverrideTops}
                  crossedIntermediates={demoCrossedIntermediates}
                  activePlace={activeDemoVerticalStep?.place ?? null}
                  activeRegroupPlace={demoActiveRegroupPlace}
                  revealAllResult={demoStepIdx >= maxDemoIdx}
                />
              </div>
            )}
          </div>
        )}

        {/* ==================== MODE 3: GUIDED BUILDER ==================== */}
        {mode === 'guided' && (
          <div className="space-y-4">
            {renderProblemControls()}

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3 sm:p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                  {tab === 'rounding'
                    ? `Step ${guidedRoundStep + 1} of 2 · Round ${roundResult.value} to Nearest ${roundResult.nearest}`
                    : guidedDone
                      ? `Completed! ${activeVerticalSol.equationLabel}`
                      : `Step ${guidedStepIdx + 1} of ${activeVerticalSol.steps.length}`}
                </span>
                <button
                  type="button"
                  onClick={handleNextGuidedProblem}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink)] hover:bg-amber-50"
                >
                  <Dices className="h-3.5 w-3.5 text-amber-700" />
                  Next Problem
                </button>
              </div>

              <div className="mb-3 text-sm font-extrabold text-[var(--ink)] sm:text-base">
                {guidedDone
                  ? tab === 'rounding'
                    ? `Complete! ${roundResult.value} rounded to the nearest ${roundResult.nearest} is ${roundResult.rounded}.`
                    : `Complete! ${activeVerticalSol.equationLabel}`
                  : tab === 'rounding'
                    ? guidedRoundStep === 0
                      ? `Step 1: Look at ${roundResult.value}. What digit is in the ${roundResult.deciderPlaceLabel} decider place?`
                      : `Step 2: Use the decider digit (${roundResult.deciderDigit}). Round ${roundResult.value} to the nearest ${roundResult.nearest}:`
                    : activeGuidedVerticalStep?.promptTitle ?? ''}
              </div>

              {!guidedDone && tab !== 'rounding' && activeGuidedVerticalStep && (
                <p className="mb-3 text-xs font-semibold text-[var(--ink-muted)]">
                  {activeGuidedVerticalStep.promptTip}
                </p>
              )}

              {!guidedDone && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={guidedInputRef}
                    type="text"
                    inputMode="numeric"
                    value={guidedInput}
                    onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                    placeholder="?"
                    aria-label="Guided step answer"
                    className="tabular-nums min-h-[44px] w-28 rounded-xl border-2 border-amber-700 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                  />
                  <button
                    type="button"
                    onClick={handleGuidedCheck}
                    className="min-h-[44px] rounded-xl bg-amber-700 px-4 py-2 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                  >
                    Check
                  </button>
                  <button
                    type="button"
                    onClick={handleGuidedShowStep}
                    className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50"
                  >
                    Show Step
                  </button>
                </div>
              )}

              {guidedFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                    guidedFeedback.kind === 'ok'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : guidedFeedback.kind === 'err'
                        ? 'border-rose-300 bg-rose-50 text-rose-950'
                        : 'border-indigo-200 bg-indigo-50 text-indigo-950'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {guidedFeedback.kind === 'ok' && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    )}
                    <span className="tabular-nums">{guidedFeedback.text}</span>
                  </div>
                  <SpeakButton text={guidedFeedback.text} />
                </div>
              )}
            </div>

            {tab === 'rounding' ? (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/45 p-3 sm:p-4">
                <RoundingNumberLineSvg
                  result={roundResult}
                  revealBounds={true}
                  revealMidpoint={true}
                  revealMarker={guidedRoundStep === 1 || guidedDone}
                  revealDecider={guidedRoundStep === 1 || guidedDone}
                  revealRounded={guidedDone}
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/45 p-3 sm:p-4">
                <PlaceValueVerticalBoard
                  solution={activeVerticalSol}
                  showRegrouping={true}
                  revealedPlaces={guidedBoardSets.revealedPlaces}
                  revealedCarries={guidedBoardSets.revealedCarries}
                  revealedBorrows={guidedBoardSets.revealedBorrows}
                  overrideTops={guidedOverrideTops}
                  crossedIntermediates={guidedCrossedIntermediates}
                  activePlace={activeGuidedVerticalStep?.place ?? null}
                  activeRegroupPlace={guidedActiveRegroupPlace}
                  revealAllResult={guidedDone}
                />
              </div>
            )}
          </div>
        )}

        {/* ==================== MODE 4: SPRINT ==================== */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1 text-xs font-extrabold">
                {(
                  [
                    { id: 'mixed', label: 'Mixed' },
                    { id: 'rounding', label: 'Rounding' },
                    { id: 'addition', label: 'Addition' },
                    { id: 'subtraction', label: 'Subtraction' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={sprintFilter === item.id}
                    onClick={() => {
                      setSprintFilter(item.id);
                      handleNextSprintProblem(item.id);
                    }}
                    className={`min-h-[44px] rounded-lg px-3 py-1.5 transition ${
                      sprintFilter === item.id
                        ? 'bg-amber-700 text-white'
                        : 'text-[var(--ink-muted)] hover:bg-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleNextSprintProblem(sprintFilter)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink)] hover:bg-amber-50"
              >
                <Dices className="h-3.5 w-3.5 text-amber-700" />
                Skip / New
              </button>
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3 sm:p-4">
              <div className="mb-1 text-[11px] font-black uppercase tracking-wide text-amber-900">
                {sprintProblem.kind === 'round'
                  ? `Nearest ${sprintProblem.nearest} Fluency`
                  : sprintProblem.kind === 'add'
                    ? 'Addition Within 1,000'
                    : sprintProblem.solution.hasBorrowAcrossZero
                      ? 'Subtraction Across Zeros'
                      : 'Subtraction Within 1,000'}
              </div>
              <div className="tabular-nums mb-3 text-lg font-black text-[var(--ink)] sm:text-xl">
                {sprintProblem.prompt}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!sprintSolved ? (
                  <>
                    <input
                      ref={sprintInputRef}
                      type="text"
                      inputMode="numeric"
                      value={sprintInput}
                      onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                      placeholder="Answer"
                      aria-label="Sprint answer"
                      className="tabular-nums min-h-[44px] w-32 rounded-xl border-2 border-amber-700 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      onClick={handleSprintCheck}
                      className="min-h-[44px] rounded-xl bg-amber-700 px-4 py-2 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                    >
                      Check
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNextSprintProblem(sprintFilter)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                  >
                    <Dices className="h-4 w-4" />
                    Next Problem
                  </button>
                )}
              </div>

              {sprintFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                    sprintFeedback.kind === 'ok'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : 'border-rose-300 bg-rose-50 text-rose-950'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {sprintFeedback.kind === 'ok' && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    )}
                    <span className="tabular-nums">{sprintFeedback.text}</span>
                  </div>
                  <SpeakButton text={sprintFeedback.text} />
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/45 p-3 sm:p-4">
              {sprintProblem.kind === 'round' ? (
                <RoundingNumberLineSvg
                  result={sprintProblem.roundingResult}
                  revealBounds={true}
                  revealMidpoint={sprintSolved}
                  revealMarker={sprintSolved}
                  revealDecider={sprintSolved}
                  revealRounded={sprintSolved}
                />
              ) : (
                <PlaceValueVerticalBoard
                  solution={sprintProblem.solution}
                  showRegrouping={true}
                  revealAllResult={sprintSolved}
                />
              )}
            </div>
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
