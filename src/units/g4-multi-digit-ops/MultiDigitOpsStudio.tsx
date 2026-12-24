import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CornerUpRight,
  Dices,
  Eye,
  EyeOff,
  Grid2x2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import {
  buildG4MultiplyAlgoSteps,
  buildMultiplyDemoSteps,
  DIV_1D_PRESETS,
  formatInt,
  generateDivide1dProblem,
  generateG4Unit6SprintProblem,
  generateMultiply1dProblem,
  generateMultiply2dProblem,
  getDivisionSprintFeedback,
  getDivisionStepFeedback,
  getG4MultiplyStepFeedback,
  getG4Unit6SprintKey,
  getMultiplyDiagnosticFeedback,
  MULT_1D_PRESETS,
  MULT_2D_PRESETS,
  solveDivide1d,
  solveMultiply1d,
  solveMultiply2d,
  validateDivide1d,
  validateMultiply1d,
  validateMultiply2d,
  type G4MultAlgoPhase,
  type G4MultAlgoPlan,
  type G4MultAlgoStep,
  type G4Unit6SprintProblem,
  type G4Unit6Tab,
} from '../../math/g4MultiDigitOps.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { MultiplesHelper } from '../box-division/MultiplesHelper.tsx';
import { G4AreaModelBoard } from './components/G4AreaModelBoard.tsx';
import { G4BoxDivisionBoard, type G4DivColumnVisibility } from './components/G4BoxDivisionBoard.tsx';
import { G4StandardAlgoCard } from './components/G4StandardAlgoCard.tsx';
import { buildG4MultiDigitOpsWorksheet } from './worksheet.ts';

interface MultiDigitOpsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

type ViewMode = 'both' | 'area' | 'standard';
type SpeedKey = 'slow' | 'normal' | 'fast';

const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2600,
  normal: 1700,
  fast: 950,
};

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Dividend / Top Factor', swatchClass: 'role-slate' },
  { label: 'Divisor / Side Factor', swatchClass: 'role-amber' },
  { label: 'Quotient / Partial Product', swatchClass: 'role-emerald' },
  { label: 'Subtracted Product', swatchClass: 'role-rose' },
  { label: 'Remainder / Carry', swatchClass: 'role-indigo' },
];

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G4Unit6Tab {
  if (raw === 'multiply-1d' || raw === 'multiply-2d' || raw === 'divide-1d') return raw;
  return 'multiply-1d';
}

interface AlgoRevealState {
  revealedOnesCols: Set<number>;
  revealedOnesCarries: Set<number>;
  revealedTensCols: Set<number>;
  revealedTensCarries: Set<number>;
  revealedSumCols: Set<number>;
  revealedAddCarries: Set<number>;
  revealedAreaCells: Set<number>;
  crossOutOnesCarries: boolean;
}

function computeAlgoRevealState(
  plan: G4MultAlgoPlan,
  completedCount: number,
  activeStep: G4MultAlgoStep | null = null
): AlgoRevealState {
  const revealedOnesCols = new Set<number>();
  const revealedOnesCarries = new Set<number>();
  const revealedTensCols = new Set<number>();
  const revealedTensCarries = new Set<number>();
  const revealedSumCols = new Set<number>();
  const revealedAddCarries = new Set<number>();
  const revealedAreaCells = new Set<number>();

  const limit = Math.max(0, Math.min(completedCount, plan.steps.length));
  for (let i = 0; i < limit; i++) {
    const step = plan.steps[i];
    if (step.phase === 'ones') {
      revealedOnesCols.add(step.writeCol);
      if (step.spillCol !== null) revealedOnesCols.add(step.spillCol);
      if (step.carryOut > 0 && step.carryTargetCol !== null) {
        revealedOnesCarries.add(step.carryTargetCol);
      }
    } else if (step.phase === 'tens') {
      revealedTensCols.add(step.writeCol);
      if (step.spillCol !== null) revealedTensCols.add(step.spillCol);
      if (step.carryOut > 0 && step.carryTargetCol !== null) {
        revealedTensCarries.add(step.carryTargetCol);
      }
    } else {
      revealedSumCols.add(step.writeCol);
      if (step.spillCol !== null) revealedSumCols.add(step.spillCol);
      if (step.carryOut > 0 && step.carryTargetCol !== null) {
        revealedAddCarries.add(step.carryTargetCol);
      }
    }
    if (step.areaCellIdx !== null) {
      revealedAreaCells.add(step.areaCellIdx);
    }
  }

  const latestCompleted = limit > 0 ? plan.steps[limit - 1] : null;
  const crossOutOnesCarries =
    latestCompleted?.phase === 'tens' ||
    latestCompleted?.phase === 'sum' ||
    activeStep?.phase === 'tens' ||
    activeStep?.phase === 'sum';

  return {
    revealedOnesCols,
    revealedOnesCarries,
    revealedTensCols,
    revealedTensCarries,
    revealedSumCols,
    revealedAddCarries,
    revealedAreaCells,
    crossOutOnesCarries,
  };
}

function getActiveCols(step: G4MultAlgoStep | null): number[] | undefined {
  if (!step) return undefined;
  return step.spillCol !== null ? [step.writeCol, step.spillCol] : [step.writeCol];
}

function getActiveCarryCol(step: G4MultAlgoStep | null): number | null {
  if (!step || step.carryIn <= 0) return null;
  return step.phase === 'sum' ? step.writeCol : step.aCol;
}

function getActiveAreaRowIdx(
  phase: G4MultAlgoPhase | null | undefined,
  rowCount: number,
  hasTensPhase: boolean
): number | null {
  if (!phase) return null;
  if (rowCount === 2) {
    if (phase === 'ones') return 1;
    if (phase === 'tens') return 0;
    return null;
  }
  if (rowCount === 1) {
    if (!hasTensPhase && phase === 'ones') return 0;
    if (hasTensPhase && phase === 'tens') return 0;
    return null;
  }
  return null;
}

function buildDivVisibility(
  steps: ReturnType<typeof solveDivide1d>['steps'],
  boxCount: number,
  completedCount: number
): G4DivColumnVisibility[] {
  const vis: G4DivColumnVisibility[] = Array.from({ length: boxCount }, () => ({
    showQuotient: false,
    showCarryIn: false,
    showProduct: false,
    showRemainder: false,
    showCarryOut: false,
  }));

  for (let i = 0; i < Math.min(completedCount, steps.length); i++) {
    const step = steps[i];
    const col = vis[step.boxIndex];
    if (!col) continue;
    if (step.phase === 'divide') col.showQuotient = true;
    if (step.phase === 'multiply') col.showProduct = true;
    if (step.phase === 'subtract') col.showRemainder = true;
    if (step.phase === 'bringUp') {
      col.showCarryOut = true;
      if (vis[step.boxIndex + 1]) {
        vis[step.boxIndex + 1].showCarryIn = true;
      }
    }
  }
  return vis;
}

export function MultiDigitOpsStudio({ params, updateParams }: MultiDigitOpsStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG4MultiDigitOpsWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G4Unit6Tab>(() => parseTab(params.tab));
  const [view, setView] = useState<ViewMode>('both');

  // Tab 1: multiply-1d state
  const initM1 = useMemo(() => {
    const check = validateMultiply1d(params.a ?? '', params.b ?? '');
    return check.valid && check.a && check.b ? { a: check.a, b: check.b } : { a: 342, b: 4 };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [m1A, setM1A] = useState(initM1.a);
  const [m1B, setM1B] = useState(initM1.b);
  const [draftM1A, setDraftM1A] = useState(String(initM1.a));
  const [draftM1B, setDraftM1B] = useState(String(initM1.b));

  // Tab 2: multiply-2d state
  const initM2 = useMemo(() => {
    const check = validateMultiply2d(params.a ?? '', params.b ?? '');
    return check.valid && check.a && check.b ? { a: check.a, b: check.b } : { a: 24, b: 36 };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [m2A, setM2A] = useState(initM2.a);
  const [m2B, setM2B] = useState(initM2.b);
  const [draftM2A, setDraftM2A] = useState(String(initM2.a));
  const [draftM2B, setDraftM2B] = useState(String(initM2.b));

  // Tab 3: divide-1d state
  const initDiv = useMemo(() => {
    const check = validateDivide1d(params.dividend ?? '', params.divisor ?? '');
    return check.valid && check.a && check.b
      ? { dividend: check.a, divisor: check.b }
      : { dividend: 847, divisor: 4 };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [dividend, setDividend] = useState(initDiv.dividend);
  const [divisor, setDivisor] = useState(initDiv.divisor);
  const [draftDividend, setDraftDividend] = useState(String(initDiv.dividend));
  const [draftDivisor, setDraftDivisor] = useState(String(initDiv.divisor));

  const [inputErr, setInputErr] = useState<string | null>(null);

  // Solutions
  const mulSolution = useMemo(
    () => (tab === 'multiply-2d' ? solveMultiply2d(m2A, m2B) : solveMultiply1d(m1A, m1B)),
    [tab, m1A, m1B, m2A, m2B]
  );
  const mulAlgoPlan = useMemo(() => buildG4MultiplyAlgoSteps(mulSolution), [mulSolution]);
  const divSolution = useMemo(() => solveDivide1d(dividend, divisor), [dividend, divisor]);
  const mulDemoSteps = useMemo(() => buildMultiplyDemoSteps(mulSolution), [mulSolution]);

  const isAlgoDriven = tab !== 'divide-1d' && view !== 'area';

  // Explore state
  const [exploreMulCells, setExploreMulCells] = useState<Set<number>>(
    () => new Set(mulSolution.cells.map((c) => c.index))
  );
  const [exploreDivVis, setExploreDivVis] = useState<G4DivColumnVisibility[]>(() =>
    divSolution.boxes.map(() => ({
      showQuotient: true,
      showCarryIn: true,
      showProduct: true,
      showRemainder: true,
      showCarryOut: true,
    }))
  );

  // Demo state
  const [demoStep, setDemoStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');

  // Guided state (Multiply)
  const [guidedMulStep, setGuidedMulStep] = useState(0); // area mode: 0..cells.length
  const [guidedMulAlgoStep, setGuidedMulAlgoStep] = useState(0); // algo mode: 0..algoPlan.steps.length - 1
  const [guidedMulInput, setGuidedMulInput] = useState('');
  const [guidedMulSolved, setGuidedMulSolved] = useState(false);

  // Guided state (Divide)
  const [guidedDivStepIdx, setGuidedDivStepIdx] = useState(0);
  const [guidedDivInput, setGuidedDivInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ ok: boolean; info?: boolean; message: string } | null>(null);
  const [showMultiples, setShowMultiples] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  );
  const [spotlightFactor, setSpotlightFactor] = useState<number | null>(null);

  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G4Unit6SprintProblem>(() =>
    generateG4Unit6SprintProblem(parseTab(params.tab))
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintQuotientInput, setSprintQuotientInput] = useState('');
  const [sprintRemInput, setSprintRemInput] = useState('');
  const [activeSprintDivField, setActiveSprintDivField] = useState<'quotient' | 'remainder'>('quotient');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);

  const sprintQRef = useRef<HTMLInputElement | null>(null);
  const sprintRRef = useRef<HTMLInputElement | null>(null);

  const demoMaxStep =
    tab === 'divide-1d'
      ? divSolution.steps.length
      : isAlgoDriven
        ? mulAlgoPlan.steps.length
        : mulDemoSteps.length - 1;

  const resetInteractionState = useCallback(
    (nextMulCount?: number, nextDivBoxes?: number) => {
      const mCount = nextMulCount ?? mulSolution.cells.length;
      const dCount = nextDivBoxes ?? divSolution.boxes.length;
      setExploreMulCells(new Set(Array.from({ length: mCount }, (_, i) => i)));
      setExploreDivVis(
        Array.from({ length: dCount }, () => ({
          showQuotient: true,
          showCarryIn: true,
          showProduct: true,
          showRemainder: true,
          showCarryOut: true,
        }))
      );
      setDemoStep(0);
      setAutoPlay(false);
      setGuidedMulStep(0);
      setGuidedMulAlgoStep(0);
      setGuidedMulInput('');
      setGuidedMulSolved(false);
      setGuidedDivStepIdx(0);
      setGuidedDivInput('');
      setGuidedFeedback(null);
      setSpotlightFactor(null);
    },
    [mulSolution.cells.length, divSolution.boxes.length]
  );

  const applyMultiply1d = useCallback(
    (rawA: string | number, rawB: string | number) => {
      const check = validateMultiply1d(rawA, rawB);
      if (!check.valid || check.a === undefined || check.b === undefined) {
        playSound('nudge');
        setInputErr(check.error ?? 'Check your factors.');
        return;
      }
      const nextSol = solveMultiply1d(check.a, check.b);
      setM1A(check.a);
      setM1B(check.b);
      setDraftM1A(String(check.a));
      setDraftM1B(String(check.b));
      setInputErr(null);
      resetInteractionState(nextSol.cells.length, divSolution.boxes.length);
      updateParams({ a: String(check.a), b: String(check.b) });
    },
    [divSolution.boxes.length, playSound, resetInteractionState, updateParams]
  );

  const applyMultiply2d = useCallback(
    (rawA: string | number, rawB: string | number) => {
      const check = validateMultiply2d(rawA, rawB);
      if (!check.valid || check.a === undefined || check.b === undefined) {
        playSound('nudge');
        setInputErr(check.error ?? 'Check your factors.');
        return;
      }
      const nextSol = solveMultiply2d(check.a, check.b);
      setM2A(check.a);
      setM2B(check.b);
      setDraftM2A(String(check.a));
      setDraftM2B(String(check.b));
      setInputErr(null);
      resetInteractionState(nextSol.cells.length, divSolution.boxes.length);
      updateParams({ a: String(check.a), b: String(check.b) });
    },
    [divSolution.boxes.length, playSound, resetInteractionState, updateParams]
  );

  const applyDivide1d = useCallback(
    (rawDividend: string | number, rawDivisor: string | number) => {
      const check = validateDivide1d(rawDividend, rawDivisor);
      if (!check.valid || check.a === undefined || check.b === undefined) {
        playSound('nudge');
        setInputErr(check.error ?? 'Check your division numbers.');
        return;
      }
      const nextSol = solveDivide1d(check.a, check.b);
      setDividend(check.a);
      setDivisor(check.b);
      setDraftDividend(String(check.a));
      setDraftDivisor(String(check.b));
      setInputErr(null);
      resetInteractionState(mulSolution.cells.length, nextSol.boxes.length);
      updateParams({ dividend: String(check.a), divisor: String(check.b) });
    },
    [mulSolution.cells.length, playSound, resetInteractionState, updateParams]
  );

  const handleLoadProblem = () => {
    if (tab === 'multiply-1d') applyMultiply1d(draftM1A, draftM1B);
    else if (tab === 'multiply-2d') applyMultiply2d(draftM2A, draftM2B);
    else applyDivide1d(draftDividend, draftDivisor);
  };

  const handleRandomProblem = () => {
    playSound('click');
    if (tab === 'multiply-1d') {
      const p = generateMultiply1dProblem('mixed');
      applyMultiply1d(p.a, p.b);
    } else if (tab === 'multiply-2d') {
      const p = generateMultiply2dProblem();
      applyMultiply2d(p.a, p.b);
    } else {
      const p = generateDivide1dProblem({ digits: 'mixed', remainderMode: 'mixed' });
      applyDivide1d(p.dividend, p.divisor);
    }
  };

  const nextSprintProblem = useCallback(
    (nextTab?: G4Unit6Tab) => {
      const targetTab = nextTab ?? tab;
      setSprintProblem(
        generateG4Unit6SprintProblem(targetTab, Math.random, getG4Unit6SprintKey(sprintProblem))
      );
      setSprintInput('');
      setSprintQuotientInput('');
      setSprintRemInput('');
      setActiveSprintDivField('quotient');
      setSprintFeedback(null);
      setSprintSolved(false);
    },
    [tab, sprintProblem]
  );

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setAutoPlay(false);
    setGuidedMulStep(0);
    setGuidedMulAlgoStep(0);
    setGuidedMulInput('');
    setGuidedMulSolved(false);
    setGuidedDivStepIdx(0);
    setGuidedDivInput('');
    setGuidedFeedback(null);
    setSpotlightFactor(null);
    if (nextMode === 'sprint') {
      nextSprintProblem(tab);
    }
    updateParams({ mode: nextMode });
  };

  const handleTabChange = (nextTab: G4Unit6Tab) => {
    playSound('click');
    setTab(nextTab);
    setInputErr(null);
    setDemoStep(0);
    setAutoPlay(false);
    setGuidedMulStep(0);
    setGuidedMulAlgoStep(0);
    setGuidedMulInput('');
    setGuidedMulSolved(false);
    setGuidedDivStepIdx(0);
    setGuidedDivInput('');
    setGuidedFeedback(null);
    setSpotlightFactor(null);
    if (mode === 'sprint') {
      nextSprintProblem(nextTab);
    }
    if (nextTab === 'multiply-1d') {
      const sol = solveMultiply1d(m1A, m1B);
      setExploreMulCells(new Set(sol.cells.map((c) => c.index)));
    } else if (nextTab === 'multiply-2d') {
      const sol = solveMultiply2d(m2A, m2B);
      setExploreMulCells(new Set(sol.cells.map((c) => c.index)));
    }
    updateParams({ tab: nextTab });
  };

  const handleViewChange = (nextView: ViewMode) => {
    if (nextView === view) return;
    playSound('click');
    if ((view === 'area') !== (nextView === 'area')) {
      setDemoStep(0);
      setAutoPlay(false);
      setGuidedMulStep(0);
      setGuidedMulAlgoStep(0);
      setGuidedMulInput('');
      setGuidedMulSolved(false);
      setGuidedFeedback(null);
    }
    setView(nextView);
  };

  // Demo Auto-Play (StrictMode-safe: playSound outside React state updater)
  useEffect(() => {
    if (mode !== 'demo' || !autoPlay) return;
    if (demoStep >= demoMaxStep) {
      setAutoPlay(false);
      return;
    }
    const next = Math.min(demoMaxStep, demoStep + 1);
    const timer = window.setTimeout(() => {
      setDemoStep(next);
      playSound(next === demoMaxStep ? 'complete' : 'step');
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, autoPlay, demoStep, demoMaxStep, speed, playSound]);

  // Demo keyboard arrows
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep < demoMaxStep) {
          const next = Math.min(demoMaxStep, demoStep + 1);
          setDemoStep(next);
          playSound(next === demoMaxStep ? 'complete' : 'step');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep > 0) {
          setDemoStep(demoStep - 1);
          playSound('click');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStep, demoMaxStep, playSound]);

  const currentGuidedAlgoStep = useMemo(
    () =>
      tab !== 'divide-1d' && isAlgoDriven && !guidedMulSolved
        ? (mulAlgoPlan.steps[guidedMulAlgoStep] ?? null)
        : null,
    [tab, isAlgoDriven, guidedMulSolved, mulAlgoPlan, guidedMulAlgoStep]
  );

  // Guided Check (Multiply)
  const handleGuidedMulCheck = useCallback(() => {
    if (guidedMulSolved) return;
    const raw = guidedMulInput.replace(/,/g, '').trim();
    if (!raw) return;
    const userVal = Number.parseInt(raw, 10);

    if (isAlgoDriven) {
      if (!currentGuidedAlgoStep) return;
      if (userVal === currentGuidedAlgoStep.expectedInput) {
        const isLast = guidedMulAlgoStep + 1 >= mulAlgoPlan.steps.length;
        playSound(isLast ? 'complete' : 'correct');
        setGuidedMulInput('');
        if (isLast) {
          setGuidedMulSolved(true);
          setGuidedFeedback({
            ok: true,
            message: `Solved! ${formatInt(mulSolution.a)} × ${formatInt(mulSolution.b)} = ${formatInt(mulSolution.product)}.`,
          });
        } else {
          const nextStep = mulAlgoPlan.steps[guidedMulAlgoStep + 1];
          setGuidedMulAlgoStep(guidedMulAlgoStep + 1);
          setGuidedFeedback({
            ok: true,
            message: `${currentGuidedAlgoStep.narration} Next: ${nextStep.promptTitle}`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 40);
        }
      } else {
        playSound('nudge');
        setGuidedFeedback({
          ok: false,
          message: getG4MultiplyStepFeedback(currentGuidedAlgoStep, userVal),
        });
      }
      return;
    }

    const isSumStep = guidedMulStep >= mulSolution.cells.length;
    if (isSumStep) {
      if (userVal === mulSolution.product) {
        playSound('complete');
        setGuidedMulSolved(true);
        setGuidedMulInput('');
        setGuidedFeedback({
          ok: true,
          message: `Solved! ${formatInt(mulSolution.a)} × ${formatInt(mulSolution.b)} = ${formatInt(mulSolution.product)}.`,
        });
      } else {
        playSound('nudge');
        setGuidedFeedback({
          ok: false,
          message: getMultiplyDiagnosticFeedback(mulSolution.product, userVal, { isSumStep: true }),
        });
      }
      return;
    }

    const activeCell = mulSolution.cells[guidedMulStep];
    if (userVal === activeCell.product) {
      const nextIdx = guidedMulStep + 1;
      playSound('correct');
      setGuidedMulStep(nextIdx);
      setGuidedMulInput('');
      setGuidedFeedback({
        ok: true,
        message:
          nextIdx < mulSolution.cells.length
            ? `Exact! ${activeCell.equation}. Next box: ${formatInt(mulSolution.cells[nextIdx].rowVal)} × ${formatInt(mulSolution.cells[nextIdx].colVal)}.`
            : `All boxes filled! Now add the partial products to find the total.`,
      });
      window.setTimeout(() => guidedInputRef.current?.focus(), 40);
    } else {
      playSound('nudge');
      setGuidedFeedback({
        ok: false,
        message: getMultiplyDiagnosticFeedback(activeCell.product, userVal, {
          rowVal: activeCell.rowVal,
          colVal: activeCell.colVal,
          colPlaceName: activeCell.colPlaceName,
        }),
      });
    }
  }, [
    guidedMulSolved,
    guidedMulInput,
    isAlgoDriven,
    currentGuidedAlgoStep,
    guidedMulAlgoStep,
    mulAlgoPlan,
    guidedMulStep,
    mulSolution,
    playSound,
  ]);

  const handleGuidedMulShowStep = () => {
    if (guidedMulSolved) return;
    if (isAlgoDriven) {
      if (!currentGuidedAlgoStep) return;
      const isLast = guidedMulAlgoStep + 1 >= mulAlgoPlan.steps.length;
      playSound(isLast ? 'complete' : 'step');
      setGuidedMulInput('');
      if (isLast) {
        setGuidedMulSolved(true);
      } else {
        setGuidedMulAlgoStep((s) => s + 1);
      }
      setGuidedFeedback({
        ok: true,
        info: true,
        message: currentGuidedAlgoStep.narration,
      });
      return;
    }

    playSound('step');
    if (guidedMulStep >= mulSolution.cells.length) {
      setGuidedMulSolved(true);
      setGuidedFeedback({
        ok: true,
        info: true,
        message: `Total: ${mulSolution.sumEquation}.`,
      });
    } else {
      const cell = mulSolution.cells[guidedMulStep];
      setGuidedMulStep((s) => s + 1);
      setGuidedFeedback({
        ok: true,
        info: true,
        message: `Step shown: ${cell.equation}.`,
      });
    }
    setGuidedMulInput('');
  };

  // Guided Check (Divide)
  const guidedDivComplete = guidedDivStepIdx >= divSolution.steps.length;
  const activeGuidedDivStep = !guidedDivComplete ? divSolution.steps[guidedDivStepIdx] : null;

  const handleGuidedDivCheck = useCallback(() => {
    if (!activeGuidedDivStep) return;
    if (activeGuidedDivStep.phase === 'bringUp') {
      playSound('step');
      setSpotlightFactor(null);
      setGuidedFeedback({
        ok: true,
        message: activeGuidedDivStep.narration,
      });
      setGuidedDivStepIdx((s) => s + 1);
      setGuidedDivInput('');
      return;
    }

    const raw = guidedDivInput.trim();
    if (!raw) return;
    const userVal = Number.parseInt(raw, 10);

    if (userVal === activeGuidedDivStep.expectedValue) {
      const isLast = guidedDivStepIdx + 1 >= divSolution.steps.length;
      playSound(isLast ? 'complete' : 'correct');
      setSpotlightFactor(null);
      setGuidedFeedback({
        ok: true,
        message: activeGuidedDivStep.narration,
      });
      setGuidedDivStepIdx((s) => s + 1);
      setGuidedDivInput('');
      window.setTimeout(() => guidedInputRef.current?.focus(), 40);
    } else {
      playSound('nudge');
      setGuidedFeedback({
        ok: false,
        message: getDivisionStepFeedback(activeGuidedDivStep, userVal),
      });
    }
  }, [activeGuidedDivStep, guidedDivInput, guidedDivStepIdx, divSolution.steps.length, playSound]);

  const handleGuidedDivShowStep = () => {
    if (!activeGuidedDivStep) return;
    playSound('step');
    setSpotlightFactor(null);
    setGuidedFeedback({
      ok: true,
      info: true,
      message: activeGuidedDivStep.narration,
    });
    setGuidedDivStepIdx((s) => s + 1);
    setGuidedDivInput('');
  };

  const handleGuidedSelectMultiple = (factor: number, product: number) => {
    if (!activeGuidedDivStep) return;
    playSound('click');
    if (activeGuidedDivStep.phase === 'divide') {
      setGuidedDivInput(String(factor));
      setGuidedFeedback({
        ok: true,
        info: true,
        message: `Selected ${divisor} × ${factor} = ${product}. Press Check to see if ${factor} is the largest digit that fits!`,
      });
      guidedInputRef.current?.focus();
    } else if (activeGuidedDivStep.phase === 'multiply') {
      setGuidedDivInput(String(product));
      setGuidedFeedback({
        ok: true,
        info: true,
        message: `Selected ${divisor} × ${factor} = ${product}. Press Check to verify your product!`,
      });
      guidedInputRef.current?.focus();
    } else {
      setSpotlightFactor((prev) => (prev === factor ? null : factor));
    }
  };

  // Sprint Check
  const handleSprintCheck = useCallback(() => {
    if (sprintSolved) return;

    if (sprintProblem.kind === 'divide-1d') {
      const qRaw = sprintQuotientInput.replace(/,/g, '').trim();
      if (!qRaw) return;
      const userQ = Number.parseInt(qRaw, 10);
      const rRaw = sprintRemInput.trim();
      const userR = rRaw === '' ? 0 : Number.parseInt(rRaw, 10);
      const fb = getDivisionSprintFeedback(sprintProblem.solution, userQ, userR);
      setSprintFeedback(fb);
      playSound(fb.ok ? 'complete' : 'nudge');
      if (fb.ok) {
        setSprintSolved(true);
        setSprintStats((prev) => ({
          score: prev.score + 20,
          streak: prev.streak + 1,
          attempts: prev.attempts + 1,
          correct: prev.correct + 1,
          solved: prev.solved + 1,
        }));
      } else {
        setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
      }
      return;
    }

    const raw = sprintInput.replace(/,/g, '').trim();
    if (!raw) return;
    const userVal = Number.parseInt(raw, 10);
    const expected = sprintProblem.solution.product;
    if (userVal === expected) {
      playSound('complete');
      setSprintSolved(true);
      setSprintFeedback({
        ok: true,
        message: `Exact! ${formatInt(sprintProblem.a)} × ${sprintProblem.b} = ${formatInt(expected)}.`,
      });
      setSprintStats((prev) => ({
        score: prev.score + 20,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
    } else {
      playSound('nudge');
      setSprintFeedback({
        ok: false,
        message: getMultiplyDiagnosticFeedback(expected, userVal, { isSumStep: true }),
      });
      setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
    }
  }, [sprintSolved, sprintProblem, sprintQuotientInput, sprintRemInput, sprintInput, playSound]);

  // Touch Keypad Handler Wiring
  useEffect(() => {
    if (mode === 'sprint' && !sprintSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleSprintCheck();
          return;
        }
        if (sprintProblem.kind === 'divide-1d') {
          const setter = activeSprintDivField === 'remainder' ? setSprintRemInput : setSprintQuotientInput;
          const maxLen = activeSprintDivField === 'remainder' ? 2 : 5;
          if (key === 'BACKSPACE') setter((v) => v.slice(0, -1));
          else if (key === 'CLEAR') setter('');
          else if (key !== '.') setter((v) => (v.length < maxLen ? v + key : v));
          return;
        }
        if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 6 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }

    if (mode === 'guided' && tab !== 'divide-1d' && !guidedMulSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedMulCheck();
        else if (key === 'BACKSPACE') setGuidedMulInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedMulInput('');
        else if (key !== '.') setGuidedMulInput((v) => (v.length < 6 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }

    if (
      mode === 'guided' &&
      tab === 'divide-1d' &&
      activeGuidedDivStep &&
      activeGuidedDivStep.phase !== 'bringUp'
    ) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedDivCheck();
        else if (key === 'BACKSPACE') setGuidedDivInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedDivInput('');
        else if (key !== '.') setGuidedDivInput((v) => (v.length < 3 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }

    registerKeypadHandler(null);
  }, [
    mode,
    tab,
    sprintSolved,
    sprintProblem.kind,
    activeSprintDivField,
    guidedMulSolved,
    activeGuidedDivStep,
    handleSprintCheck,
    handleGuidedMulCheck,
    handleGuidedDivCheck,
    registerKeypadHandler,
  ]);

  // Derived Explore state for Standard Algorithm sync
  const exploreOnesRowRevealed = useMemo(() => {
    if (!mulAlgoPlan.hasTensPhase) {
      return exploreMulCells.size === mulSolution.cells.length;
    }
    if (mulSolution.rowParts.length === 2) {
      return mulSolution.cells.every((c) => c.rowIdx !== 1 || exploreMulCells.has(c.index));
    }
    return exploreMulCells.size === mulSolution.cells.length;
  }, [mulAlgoPlan.hasTensPhase, mulSolution, exploreMulCells]);

  const exploreTensRowRevealed = useMemo(() => {
    if (!mulAlgoPlan.hasTensPhase) return false;
    return mulSolution.cells.every((c) => c.rowIdx !== 0 || exploreMulCells.has(c.index));
  }, [mulAlgoPlan.hasTensPhase, mulSolution, exploreMulCells]);

  // Derived Demo & Guided board state
  const currentMulDemo = mulDemoSteps[Math.min(demoStep, mulDemoSteps.length - 1)];
  const demoMulRevealed = useMemo(
    () => new Set(currentMulDemo?.revealedCellIndices ?? []),
    [currentMulDemo]
  );

  const currentDemoAlgoStep = useMemo(
    () => (isAlgoDriven && demoStep > 0 ? (mulAlgoPlan.steps[demoStep - 1] ?? null) : null),
    [isAlgoDriven, mulAlgoPlan, demoStep]
  );
  const demoAlgoRevealState = useMemo(
    () => computeAlgoRevealState(mulAlgoPlan, demoStep),
    [mulAlgoPlan, demoStep]
  );
  const demoAlgoActiveRowIdx = useMemo(
    () =>
      demoStep >= mulAlgoPlan.steps.length
        ? null
        : getActiveAreaRowIdx(currentDemoAlgoStep?.phase, mulSolution.rowParts.length, mulAlgoPlan.hasTensPhase),
    [demoStep, mulAlgoPlan.steps.length, mulAlgoPlan.hasTensPhase, currentDemoAlgoStep, mulSolution.rowParts.length]
  );

  const guidedMulRevealed = useMemo(() => {
    const s = new Set<number>();
    const count = guidedMulSolved ? mulSolution.cells.length : guidedMulStep;
    for (let i = 0; i < count; i++) s.add(i);
    return s;
  }, [guidedMulSolved, guidedMulStep, mulSolution.cells.length]);

  const guidedAlgoRevealState = useMemo(
    () =>
      computeAlgoRevealState(
        mulAlgoPlan,
        guidedMulSolved ? mulAlgoPlan.steps.length : guidedMulAlgoStep,
        currentGuidedAlgoStep
      ),
    [mulAlgoPlan, guidedMulSolved, guidedMulAlgoStep, currentGuidedAlgoStep]
  );
  const guidedAlgoActiveRowIdx = useMemo(
    () =>
      guidedMulSolved
        ? null
        : getActiveAreaRowIdx(currentGuidedAlgoStep?.phase, mulSolution.rowParts.length, mulAlgoPlan.hasTensPhase),
    [guidedMulSolved, currentGuidedAlgoStep, mulSolution.rowParts.length, mulAlgoPlan.hasTensPhase]
  );

  const demoDivVis = useMemo(
    () => buildDivVisibility(divSolution.steps, divSolution.boxes.length, demoStep),
    [divSolution, demoStep]
  );
  const demoDivActiveStep =
    tab === 'divide-1d' && demoStep > 0 && demoStep <= divSolution.steps.length
      ? divSolution.steps[demoStep - 1]
      : null;

  const guidedDivVis = useMemo(
    () => buildDivVisibility(divSolution.steps, divSolution.boxes.length, guidedDivStepIdx),
    [divSolution, guidedDivStepIdx]
  );

  const demoNarration = useMemo(() => {
    if (tab !== 'divide-1d') {
      if (isAlgoDriven) {
        if (demoStep === 0) {
          return `Start with ${formatInt(mulSolution.a)} × ${mulSolution.b}. Click Next Step (or press →) to multiply the ones digit (${mulSolution.b % 10}).`;
        }
        return mulAlgoPlan.steps[demoStep - 1]?.narration ?? '';
      }
      return currentMulDemo ? `${currentMulDemo.title}. ${currentMulDemo.narration}` : '';
    }
    if (demoStep === 0) {
      return `Ready to divide ${formatInt(dividend)} ÷ ${divisor} across ${divSolution.digits} place-value boxes. Click Next Step (or press →).`;
    }
    if (demoStep >= divSolution.steps.length) {
      return `${divSolution.steps[divSolution.steps.length - 1].narration} Answer: ${divSolution.answerLabel}. Check: ${divSolution.checkFormula}.`;
    }
    return divSolution.steps[demoStep - 1].narration;
  }, [tab, isAlgoDriven, demoStep, mulSolution, mulAlgoPlan, currentMulDemo, dividend, divisor, divSolution]);

  const guidedStepBadge = useMemo(() => {
    if (tab !== 'divide-1d') {
      if (guidedMulSolved) return null;
      return isAlgoDriven
        ? `Step ${guidedMulAlgoStep + 1} / ${mulAlgoPlan.steps.length}`
        : `Step ${guidedMulStep + 1} / ${mulSolution.cells.length + 1}`;
    }
    if (guidedDivComplete) return null;
    return `Step ${guidedDivStepIdx + 1} / ${divSolution.steps.length}`;
  }, [
    tab,
    guidedMulSolved,
    isAlgoDriven,
    guidedMulAlgoStep,
    mulAlgoPlan.steps.length,
    guidedMulStep,
    mulSolution.cells.length,
    guidedDivComplete,
    guidedDivStepIdx,
    divSolution.steps.length,
  ]);

  const guidedPromptTitle = useMemo(() => {
    if (tab !== 'divide-1d') {
      if (guidedMulSolved) {
        return `Solved! ${formatInt(mulSolution.a)} × ${formatInt(mulSolution.b)} = ${formatInt(mulSolution.product)}.`;
      }
      if (isAlgoDriven) {
        return currentGuidedAlgoStep?.promptTitle ?? '';
      }
      if (guidedMulStep >= mulSolution.cells.length) {
        return `Final Step: Add all partial products (${mulSolution.cells.map((c) => formatInt(c.product)).join(' + ')}) = ?`;
      }
      const cell = mulSolution.cells[guidedMulStep];
      return `What is ${formatInt(cell.rowVal)} × ${formatInt(cell.colVal)}?`;
    }
    if (guidedDivComplete) {
      return `Solved! ${formatInt(dividend)} ÷ ${divisor} = ${divSolution.answerLabel}. Check: ${divSolution.checkFormula}.`;
    }
    return activeGuidedDivStep?.promptTitle ?? '';
  }, [
    tab,
    guidedMulSolved,
    isAlgoDriven,
    currentGuidedAlgoStep,
    guidedMulStep,
    mulSolution,
    guidedDivComplete,
    dividend,
    divisor,
    divSolution,
    activeGuidedDivStep,
  ]);

  const guidedPromptTip = useMemo(() => {
    if (tab !== 'divide-1d') {
      if (guidedMulSolved) return null;
      if (isAlgoDriven) return currentGuidedAlgoStep?.promptTip ?? null;
      if (guidedMulStep >= mulSolution.cells.length) {
        return 'Line up every partial product by place value and add carefully.';
      }
      const cell = mulSolution.cells[guidedMulStep];
      return `Multiply the basic fact first, then keep all place-value zeros for ${formatInt(cell.rowVal)} × ${formatInt(cell.colVal)}.`;
    }
    if (guidedDivComplete) return null;
    return activeGuidedDivStep?.promptTip ?? null;
  }, [
    tab,
    guidedMulSolved,
    isAlgoDriven,
    currentGuidedAlgoStep,
    guidedMulStep,
    mulSolution,
    guidedDivComplete,
    activeGuidedDivStep,
  ]);

  const guidedPromptSpeech = useMemo(
    () => (guidedPromptTip ? `${guidedPromptTitle} ${guidedPromptTip}` : guidedPromptTitle),
    [guidedPromptTitle, guidedPromptTip]
  );

  const exploreSummary = useMemo(() => {
    if (tab === 'divide-1d') {
      return `Explore ${formatInt(dividend)} ÷ ${divisor} = ${divSolution.answerLabel}. Click any quotient, product, carry, or remainder cell to show or hide it.`;
    }
    if (view === 'standard') {
      return `Standard algorithm for ${formatInt(mulSolution.a)} × ${mulSolution.b} = ${formatInt(mulSolution.product)}. Use Reveal All or Hide All, or switch to Side-by-Side or Area Model.`;
    }
    return `Explore ${formatInt(mulSolution.a)} × ${mulSolution.b} = ${formatInt(mulSolution.product)}. Click any area box to show or hide its partial product.`;
  }, [tab, view, dividend, divisor, divSolution.answerLabel, mulSolution]);

  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') return sprintFeedback?.message ?? sprintProblem.prompt;
    if (mode === 'demo') return demoNarration;
    if (mode === 'guided') return guidedFeedback?.message ?? guidedPromptSpeech;
    return exploreSummary;
  }, [mode, sprintFeedback, sprintProblem.prompt, demoNarration, guidedFeedback, guidedPromptSpeech, exploreSummary]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const toggleExploreMulCell = (idx: number) => {
    playSound('click');
    setExploreMulCells((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleExploreDivCell = (boxIndex: number, cell: 'quotient' | 'carry' | 'product' | 'remainder') => {
    playSound('click');
    setExploreDivVis((prev) =>
      prev.map((col, idx) => {
        if (cell === 'carry') {
          if (idx === boxIndex) return { ...col, showCarryIn: !col.showCarryIn };
          if (boxIndex > 0 && idx === boxIndex - 1) return { ...col, showCarryOut: !prev[boxIndex].showCarryIn };
          return col;
        }
        if (idx !== boxIndex) return col;
        if (cell === 'quotient') return { ...col, showQuotient: !col.showQuotient };
        if (cell === 'product') return { ...col, showProduct: !col.showProduct };
        return { ...col, showRemainder: !col.showRemainder };
      })
    );
  };

  const setAllExploreVisible = (visible: boolean) => {
    playSound('click');
    if (tab === 'divide-1d') {
      setExploreDivVis(
        divSolution.boxes.map(() => ({
          showQuotient: visible,
          showCarryIn: visible,
          showProduct: visible,
          showRemainder: visible,
          showCarryOut: visible,
        }))
      );
    } else {
      setExploreMulCells(visible ? new Set(mulSolution.cells.map((c) => c.index)) : new Set());
    }
  };

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const m1ARef = useRef(m1A);
  m1ARef.current = m1A;
  const m1BRef = useRef(m1B);
  m1BRef.current = m1B;
  const m2ARef = useRef(m2A);
  m2ARef.current = m2A;
  const m2BRef = useRef(m2B);
  m2BRef.current = m2B;
  const nextSprintProblemRef = useRef(nextSprintProblem);
  nextSprintProblemRef.current = nextSprintProblem;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setInputErr(null);
    setDemoStep(0);
    setAutoPlay(false);
    setGuidedMulStep(0);
    setGuidedMulAlgoStep(0);
    setGuidedMulInput('');
    setGuidedMulSolved(false);
    setGuidedDivStepIdx(0);
    setGuidedDivInput('');
    setGuidedFeedback(null);
    setSpotlightFactor(null);
    if (modeRef.current === 'sprint') {
      nextSprintProblemRef.current(nextTab);
    }
    if (nextTab === 'multiply-1d') {
      const sol = solveMultiply1d(m1ARef.current, m1BRef.current);
      setExploreMulCells(new Set(sol.cells.map((c) => c.index)));
    } else if (nextTab === 'multiply-2d') {
      const sol = solveMultiply2d(m2ARef.current, m2BRef.current);
      setExploreMulCells(new Set(sol.cells.map((c) => c.index)));
    }
  }, [params.tab]);

  const storySpec: WordProblemSpec = useMemo(() => {
    if (mode === 'sprint') {
      if (sprintProblem.kind === 'divide-1d') {
        return {
          kind: 'g4-multi-digit-ops',
          sub: 'divide',
          dividend: sprintProblem.dividend,
          divisor: sprintProblem.divisor,
        };
      }
      return {
        kind: 'g4-multi-digit-ops',
        sub: 'multiply',
        a: sprintProblem.a,
        b: sprintProblem.b,
      };
    }
    if (tab === 'divide-1d') {
      return { kind: 'g4-multi-digit-ops', sub: 'divide', dividend, divisor };
    }
    if (tab === 'multiply-1d') {
      return { kind: 'g4-multi-digit-ops', sub: 'multiply', a: m1A, b: m1B };
    }
    return { kind: 'g4-multi-digit-ops', sub: 'multiply', a: m2A, b: m2B };
  }, [mode, tab, sprintProblem, dividend, divisor, m1A, m1B, m2A, m2B]);

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 sm:px-5 sm:py-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-indigo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black uppercase tracking-wide">
          <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 4 · Unit 6 · 4.NBT.B.5–6
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          Multiplying &amp; Dividing Multi-Digit Numbers
        </span>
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

      <section className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Multi-Digit Area Models, Standard Algorithm & Box Division"
            steps={[
              {
                label: 'Break Apart or Multiply by Place',
                detail: 'Split multi-digit factors into area boxes or multiply right-to-left in the standard algorithm, carrying tens above.',
                roleClass: 'role-slate',
              },
              {
                label: 'Sum Partial Products',
                detail: 'Add every partial product (remembering the 0 placeholder when multiplying by tens) without losing place-value zeros.',
                roleClass: 'role-emerald',
              },
              {
                label: 'Box Division Left-to-Right',
                detail: 'Divide, multiply, subtract, verify remainder < divisor, and carry leftovers up to the next place.',
                roleClass: 'role-indigo',
              },
            ]}
            commonMistake="Watch out for dropped place-value zeros (like writing 300 × 4 = 120 instead of 1,200), forgetting the 0 placeholder in Row 2, and skipping 0 in the quotient when a working value is smaller than the divisor!"
          />
          <StoryContextCard className="mb-3" problem={buildWordProblem(storySpec)} />
        </div>

        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Multi-digit multiplication and division tabs"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-indigo-200/80 bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5"
        >
          {(
            [
              { id: 'multiply-1d', label: 'Up to 4-Digit × 1-Digit', short: '4d × 1d' },
              { id: 'multiply-2d', label: '2-Digit × 2-Digit Area', short: '2d × 2d' },
              { id: 'divide-1d', label: 'Box Division (÷ 1-Digit)', short: 'Box Div' },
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
                className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-extrabold transition sm:px-4 sm:text-sm ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-[var(--ink-muted)] hover:bg-white hover:text-indigo-900'
                }`}
              >
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Presets & Custom Loader (Explore / Demo / Guided) */}
        {mode !== 'sprint' && (
          <div className="mb-4 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                Presets:
              </span>
              {tab === 'multiply-1d' &&
                MULT_1D_PRESETS.map((p) => {
                  const active = m1A === p.a && m1B === p.b;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyMultiply1d(p.a, p.b);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-bold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              {tab === 'multiply-2d' &&
                MULT_2D_PRESETS.map((p) => {
                  const active = m2A === p.a && m2B === p.b;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyMultiply2d(p.a, p.b);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-bold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              {tab === 'divide-1d' &&
                DIV_1D_PRESETS.map((p) => {
                  const active = dividend === p.dividend && divisor === p.divisor;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyDivide1d(p.dividend, p.divisor);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-bold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-300'
                      }`}
                    >
                      {p.label}{' '}
                      <span className={active ? 'text-indigo-100' : 'text-[var(--ink-soft)]'}>
                        ({p.tag})
                      </span>
                    </button>
                  );
                })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Custom:
                </span>
                {tab === 'multiply-1d' && (
                  <>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftM1A}
                      onChange={(e) => setDraftM1A(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadProblem()}
                      aria-label="Multi-digit factor (10 to 9999)"
                      className="tabular-nums h-11 w-20 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <span className="font-black text-[var(--ink-soft)]">×</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftM1B}
                      onChange={(e) => setDraftM1B(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadProblem()}
                      aria-label="1-digit multiplier (2 to 9)"
                      className="tabular-nums h-11 w-14 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                  </>
                )}
                {tab === 'multiply-2d' && (
                  <>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftM2A}
                      onChange={(e) => setDraftM2A(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadProblem()}
                      aria-label="First 2-digit factor (11 to 99)"
                      className="tabular-nums h-11 w-16 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <span className="font-black text-[var(--ink-soft)]">×</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftM2B}
                      onChange={(e) => setDraftM2B(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadProblem()}
                      aria-label="Second 2-digit factor (11 to 99)"
                      className="tabular-nums h-11 w-16 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                  </>
                )}
                {tab === 'divide-1d' && (
                  <>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftDividend}
                      onChange={(e) => setDraftDividend(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadProblem()}
                      aria-label="Dividend (12 to 9999)"
                      className="tabular-nums h-11 w-20 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <span className="font-black text-[var(--ink-soft)]">÷</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftDivisor}
                      onChange={(e) => setDraftDivisor(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadProblem()}
                      aria-label="1-digit divisor (2 to 9)"
                      className="tabular-nums h-11 w-14 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={handleLoadProblem}
                  className="min-h-[44px] rounded-xl bg-indigo-600 px-3.5 text-xs font-extrabold text-white transition hover:bg-indigo-700"
                >
                  Load
                </button>
                <button
                  type="button"
                  onClick={handleRandomProblem}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--surface-strip)]"
                >
                  <Dices className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  Random
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {tab !== 'divide-1d' && (
                  <div
                    role="group"
                    aria-label="Multiplication view mode"
                    className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold"
                  >
                    {(
                      [
                        { id: 'both', label: 'Side-by-Side' },
                        { id: 'area', label: 'Area Model' },
                        { id: 'standard', label: 'Standard' },
                      ] as Array<{ id: ViewMode; label: string }>
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        aria-pressed={view === v.id}
                        onClick={() => handleViewChange(v.id)}
                        className={`min-h-[44px] rounded-lg px-2.5 py-1 transition ${
                          view === v.id
                            ? 'bg-white text-[var(--ink)] shadow-xs'
                            : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                )}

                {mode === 'guided' && tab === 'divide-1d' && (
                  <button
                    type="button"
                    aria-pressed={showMultiples}
                    onClick={() => setShowMultiples((v) => !v)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition ${
                      showMultiples
                        ? 'border-amber-400 bg-amber-100 text-amber-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                    }`}
                  >
                    Easy Multiples
                  </button>
                )}

                {mode === 'explore' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAllExploreVisible(true)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-900"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Reveal All
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllExploreVisible(false)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold text-[var(--ink-muted)]"
                    >
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Hide All
                    </button>
                  </div>
                )}
              </div>
            </div>

            {inputErr && (
              <div className="role-rose rounded-xl border px-3 py-2 text-xs font-bold" role="status">
                {inputErr}
              </div>
            )}
          </div>
        )}

        {/* ==================== EXPLORE MODE ==================== */}
        {mode === 'explore' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs font-bold text-indigo-950 sm:text-sm">
              <span>{exploreSummary}</span>
              <SpeakButton text={exploreSummary} />
            </div>

            {tab === 'divide-1d' ? (
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                <G4BoxDivisionBoard
                  solution={divSolution}
                  visibility={exploreDivVis}
                  onToggleCell={toggleExploreDivCell}
                  showAnswerSummary={exploreDivVis.every((v) => v.showQuotient && v.showRemainder)}
                />
              </div>
            ) : (
              <div className={`grid gap-4 ${view === 'both' ? 'lg:grid-cols-[minmax(0,1fr)_minmax(340px,24rem)]' : ''}`}>
                {(view === 'both' || view === 'area') && (
                  <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                    <G4AreaModelBoard
                      solution={mulSolution}
                      revealedCells={exploreMulCells}
                      revealTotal={exploreMulCells.size === mulSolution.cells.length}
                      onToggleCell={toggleExploreMulCell}
                    />
                  </div>
                )}
                {(view === 'both' || view === 'standard') && (
                  <G4StandardAlgoCard
                    plan={mulAlgoPlan}
                    revealOnesRow={exploreOnesRowRevealed}
                    revealTensRow={exploreTensRowRevealed}
                    revealSum={exploreMulCells.size === mulSolution.cells.length}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== DEMO MODE ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    setAutoPlay(false);
                    if (demoStep > 0) {
                      playSound('click');
                      setDemoStep(demoStep - 1);
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoMaxStep}
                  onClick={() => {
                    setAutoPlay(false);
                    if (demoStep < demoMaxStep) {
                      const next = Math.min(demoMaxStep, demoStep + 1);
                      setDemoStep(next);
                      playSound(next === demoMaxStep ? 'complete' : 'step');
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-indigo-600 px-3.5 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={autoPlay}
                  onClick={() => {
                    if (demoStep >= demoMaxStep) setDemoStep(0);
                    setAutoPlay((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 text-xs font-extrabold ${
                    autoPlay
                      ? 'role-amber border-amber-400'
                      : 'border-indigo-300 bg-white text-indigo-900'
                  }`}
                >
                  {autoPlay ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {autoPlay ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setDemoStep(0);
                    playSound('click');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold text-[var(--ink-muted)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                  {(['slow', 'normal', 'fast'] as SpeedKey[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 capitalize ${
                        speed === s ? 'bg-indigo-600 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  {tab === 'divide-1d'
                    ? demoStep === 0
                      ? 'Ready'
                      : `Step ${demoStep} / ${divSolution.steps.length}`
                    : isAlgoDriven
                      ? `Step ${demoStep} / ${mulAlgoPlan.steps.length}`
                      : `Step ${currentMulDemo.stepNumber} / ${mulDemoSteps.length}`}
                </span>
                <span className="hidden text-xs font-semibold text-[var(--ink-soft)] md:inline">
                  Keys: ← →
                </span>
              </div>
            </div>

            <div className="role-indigo flex items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-sm font-bold">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            {tab === 'divide-1d' ? (
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                <G4BoxDivisionBoard
                  solution={divSolution}
                  visibility={demoDivVis}
                  activeBoxIndex={demoDivActiveStep?.boxIndex ?? null}
                  activePhase={demoDivActiveStep?.phase ?? null}
                  showAnswerSummary={demoStep >= divSolution.steps.length}
                />
              </div>
            ) : isAlgoDriven ? (
              <div className={`grid gap-4 ${view === 'both' ? 'lg:grid-cols-[minmax(0,1fr)_minmax(340px,24rem)]' : ''}`}>
                {view === 'both' && (
                  <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                    <G4AreaModelBoard
                      solution={mulSolution}
                      revealedCells={demoAlgoRevealState.revealedAreaCells}
                      revealTotal={demoStep >= mulAlgoPlan.steps.length}
                      activeRowIdx={demoAlgoActiveRowIdx}
                      activeCellIndex={demoStep >= mulAlgoPlan.steps.length ? null : (currentDemoAlgoStep?.areaCellIdx ?? null)}
                    />
                  </div>
                )}
                <G4StandardAlgoCard
                  plan={mulAlgoPlan}
                  revealedOnesCols={demoAlgoRevealState.revealedOnesCols}
                  revealedOnesCarries={demoAlgoRevealState.revealedOnesCarries}
                  revealedTensCols={demoAlgoRevealState.revealedTensCols}
                  revealedTensCarries={demoAlgoRevealState.revealedTensCarries}
                  revealedSumCols={demoAlgoRevealState.revealedSumCols}
                  revealedAddCarries={demoAlgoRevealState.revealedAddCarries}
                  revealOnesRow={false}
                  revealTensRow={false}
                  revealSum={demoStep >= mulAlgoPlan.steps.length}
                  crossOutOnesCarries={demoAlgoRevealState.crossOutOnesCarries}
                  activePhase={currentDemoAlgoStep?.phase ?? null}
                  activeCols={getActiveCols(currentDemoAlgoStep)}
                  activeCarryCol={getActiveCarryCol(currentDemoAlgoStep)}
                  activeFactorACol={currentDemoAlgoStep?.aCol ?? null}
                  activeFactorBCol={currentDemoAlgoStep?.bCol ?? null}
                />
              </div>
            ) : (
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                <G4AreaModelBoard
                  solution={mulSolution}
                  revealedCells={demoMulRevealed}
                  revealTotal={Boolean(currentMulDemo?.showTotal)}
                  activeCellIndex={currentMulDemo?.activeCellIndex ?? null}
                />
              </div>
            )}
          </div>
        )}

        {/* ==================== GUIDED MODE ==================== */}
        {mode === 'guided' && (
          <div className={tab === 'divide-1d' && showMultiples ? 'grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_228px]' : 'space-y-4'}>
            <div className="min-w-0 space-y-4">
              {tab === 'divide-1d' ? (
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                  <G4BoxDivisionBoard
                    solution={divSolution}
                    visibility={guidedDivVis}
                    activeBoxIndex={activeGuidedDivStep?.boxIndex ?? null}
                    activePhase={activeGuidedDivStep?.phase ?? null}
                    showAnswerSummary={guidedDivComplete}
                  />
                </div>
              ) : isAlgoDriven ? (
                <div className={`grid gap-4 ${view === 'both' ? 'lg:grid-cols-[minmax(0,1fr)_minmax(340px,24rem)]' : ''}`}>
                  {view === 'both' && (
                    <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                      <G4AreaModelBoard
                        solution={mulSolution}
                        revealedCells={guidedAlgoRevealState.revealedAreaCells}
                        revealTotal={guidedMulSolved}
                        activeRowIdx={guidedAlgoActiveRowIdx}
                        activeCellIndex={guidedMulSolved ? null : (currentGuidedAlgoStep?.areaCellIdx ?? null)}
                      />
                    </div>
                  )}
                  <G4StandardAlgoCard
                    plan={mulAlgoPlan}
                    revealedOnesCols={guidedAlgoRevealState.revealedOnesCols}
                    revealedOnesCarries={guidedAlgoRevealState.revealedOnesCarries}
                    revealedTensCols={guidedAlgoRevealState.revealedTensCols}
                    revealedTensCarries={guidedAlgoRevealState.revealedTensCarries}
                    revealedSumCols={guidedAlgoRevealState.revealedSumCols}
                    revealedAddCarries={guidedAlgoRevealState.revealedAddCarries}
                    revealOnesRow={false}
                    revealTensRow={false}
                    revealSum={guidedMulSolved}
                    crossOutOnesCarries={guidedAlgoRevealState.crossOutOnesCarries}
                    activePhase={currentGuidedAlgoStep?.phase ?? null}
                    activeCols={getActiveCols(currentGuidedAlgoStep)}
                    activeCarryCol={getActiveCarryCol(currentGuidedAlgoStep)}
                    activeFactorACol={currentGuidedAlgoStep?.aCol ?? null}
                    activeFactorBCol={currentGuidedAlgoStep?.bCol ?? null}
                  />
                </div>
              ) : (
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                  <G4AreaModelBoard
                    solution={mulSolution}
                    revealedCells={guidedMulRevealed}
                    revealTotal={guidedMulSolved}
                    activeCellIndex={
                      !guidedMulSolved && guidedMulStep < mulSolution.cells.length
                        ? guidedMulStep
                        : null
                    }
                  />
                </div>
              )}

              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5 sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-[var(--ink)] sm:text-base">
                      {guidedStepBadge && (
                        <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[var(--ink-soft)]">
                          {guidedStepBadge}
                        </span>
                      )}
                      <span className="tabular-nums">{guidedPromptTitle}</span>
                      <SpeakButton text={guidedPromptSpeech} />
                    </div>
                    {guidedPromptTip && (
                      <p className="text-xs font-semibold text-[var(--ink-soft)]">
                        {guidedPromptTip}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap shrink-0 items-center gap-2">
                    {tab !== 'divide-1d' ? (
                      !guidedMulSolved ? (
                        <>
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="numeric"
                            value={guidedMulInput}
                            onChange={(e) => setGuidedMulInput(e.target.value.replace(/[^\d]/g, ''))}
                            onKeyDown={(e) => e.key === 'Enter' && handleGuidedMulCheck()}
                            aria-label={guidedPromptTitle || 'Enter multiplication step answer'}
                            placeholder="?"
                            className="tabular-nums h-11 w-28 rounded-xl border-2 border-indigo-500 bg-white text-center text-lg font-black"
                          />
                          <button
                            type="button"
                            onClick={handleGuidedMulCheck}
                            className="min-h-[44px] rounded-xl bg-indigo-600 px-4 text-sm font-extrabold text-white hover:bg-indigo-700"
                          >
                            Check
                          </button>
                          <button
                            type="button"
                            onClick={handleGuidedMulShowStep}
                            className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-50"
                          >
                            Show Step
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={handleRandomProblem}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-sm font-extrabold text-white"
                        >
                          <Dices className="h-4 w-4" aria-hidden="true" />
                          Next Problem
                        </button>
                      )
                    ) : !guidedDivComplete && activeGuidedDivStep ? (
                      activeGuidedDivStep.phase === 'bringUp' ? (
                        <button
                          type="button"
                          onClick={handleGuidedDivCheck}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-extrabold text-white hover:bg-indigo-700"
                        >
                          <CornerUpRight className="h-4 w-4" aria-hidden="true" />
                          Carry Up
                        </button>
                      ) : (
                        <>
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="numeric"
                            value={guidedDivInput}
                            onChange={(e) => setGuidedDivInput(e.target.value.replace(/[^\d]/g, ''))}
                            onKeyDown={(e) => e.key === 'Enter' && handleGuidedDivCheck()}
                            aria-label="Enter division step value"
                            placeholder="?"
                            className="tabular-nums h-11 w-24 rounded-xl border-2 border-indigo-500 bg-white text-center text-lg font-black"
                          />
                          <button
                            type="button"
                            onClick={handleGuidedDivCheck}
                            className="min-h-[44px] rounded-xl bg-indigo-600 px-4 text-sm font-extrabold text-white hover:bg-indigo-700"
                          >
                            Check
                          </button>
                          <button
                            type="button"
                            onClick={handleGuidedDivShowStep}
                            className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-50"
                          >
                            Show Step
                          </button>
                        </>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={handleRandomProblem}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-sm font-extrabold text-white"
                      >
                        <Dices className="h-4 w-4" aria-hidden="true" />
                        Next Problem
                      </button>
                    )}
                  </div>
                </div>

                {guidedFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold sm:text-sm ${
                      guidedFeedback.info
                        ? 'role-indigo'
                        : guidedFeedback.ok
                          ? 'role-emerald'
                          : 'role-rose'
                    }`}
                  >
                    <span>
                      {guidedFeedback.ok && !guidedFeedback.info && (
                        <CheckCircle2 className="mr-1 inline h-4 w-4" aria-hidden="true" />
                      )}
                      {guidedFeedback.message}
                    </span>
                    <SpeakButton text={guidedFeedback.message} />
                  </div>
                )}
              </div>
            </div>

            {tab === 'divide-1d' && showMultiples && (
              <MultiplesHelper
                divisor={divisor}
                mode="guided"
                activePhase={activeGuidedDivStep?.phase ?? null}
                workingValue={activeGuidedDivStep?.workingValue ?? null}
                spotlightFactor={spotlightFactor}
                onSelectRow={handleGuidedSelectMultiple}
                onHide={() => setShowMultiples(false)}
              />
            )}
          </div>
        )}

        {/* ==================== SPRINT MODE ==================== */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
                nextSprintProblem(tab);
              }}
            />

            <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="role-indigo rounded-full border px-3 py-1 text-xs font-black uppercase tracking-wide">
                  {sprintProblem.kind === 'multiply-1d'
                    ? 'Multi-Digit × 1-Digit'
                    : sprintProblem.kind === 'multiply-2d'
                      ? '2-Digit × 2-Digit'
                      : 'Division with Remainder (Q R r)'}
                </span>
                <SpeakButton text={sprintProblem.prompt} />
              </div>

              <h2 className="tabular-nums mb-4 text-2xl font-black text-[var(--ink)] sm:text-3xl">
                {sprintProblem.prompt}
              </h2>

              {sprintProblem.kind === 'divide-1d' ? (
                <div className="mb-4 flex flex-wrap items-end gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      Quotient (Q)
                    </span>
                    <input
                      ref={sprintQRef}
                      type="text"
                      inputMode="numeric"
                      value={sprintQuotientInput}
                      disabled={sprintSolved}
                      onFocus={() => setActiveSprintDivField('quotient')}
                      onClick={() => setActiveSprintDivField('quotient')}
                      onChange={(e) => setSprintQuotientInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                      aria-label="Quotient"
                      placeholder="Q"
                      className={`tabular-nums h-12 w-28 rounded-xl border-2 bg-white px-3 text-center text-lg font-black ${
                        activeSprintDivField === 'quotient' && !sprintSolved
                          ? 'border-indigo-600 ring-2 ring-indigo-300'
                          : 'border-indigo-300'
                      }`}
                    />
                  </label>

                  <span className="pb-2.5 text-lg font-black text-indigo-800">R</span>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      Remainder (0 if exact)
                    </span>
                    <input
                      ref={sprintRRef}
                      type="text"
                      inputMode="numeric"
                      value={sprintRemInput}
                      disabled={sprintSolved}
                      onFocus={() => setActiveSprintDivField('remainder')}
                      onClick={() => setActiveSprintDivField('remainder')}
                      onChange={(e) => setSprintRemInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                      aria-label="Remainder"
                      placeholder="0"
                      className={`tabular-nums h-12 w-24 rounded-xl border-2 bg-white px-3 text-center text-lg font-black ${
                        activeSprintDivField === 'remainder' && !sprintSolved
                          ? 'border-indigo-600 ring-2 ring-indigo-300'
                          : 'border-indigo-300'
                      }`}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={sprintSolved || !sprintQuotientInput.trim()}
                    onClick={handleSprintCheck}
                    className="min-h-[48px] rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-45"
                  >
                    Check Answer
                  </button>
                </div>
              ) : (
                <div className="mb-4 flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={sprintInput}
                    disabled={sprintSolved}
                    onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                    aria-label="Enter product"
                    placeholder="Product..."
                    className="tabular-nums h-12 w-36 rounded-xl border-2 border-indigo-400 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                  />
                  <button
                    type="button"
                    disabled={sprintSolved || !sprintInput.trim()}
                    onClick={handleSprintCheck}
                    className="min-h-[48px] rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-45"
                  >
                    Check Answer
                  </button>
                </div>
              )}

              {sprintFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`animate-step-pop mb-4 flex items-center justify-between gap-2 rounded-2xl border-2 p-3.5 text-sm font-bold ${
                    sprintFeedback.ok ? 'role-emerald' : 'role-rose'
                  }`}
                >
                  <span>
                    {sprintFeedback.ok && <CheckCircle2 className="mr-1 inline h-4 w-4" aria-hidden="true" />}
                    {sprintFeedback.message}
                  </span>
                  <SpeakButton text={sprintFeedback.message} />
                </div>
              )}

              {sprintSolved && (
                <div className="mb-4 min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3 sm:p-4">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    Visual Proof
                  </div>
                  {sprintProblem.kind === 'divide-1d' ? (
                    <G4BoxDivisionBoard solution={sprintProblem.solution} showAnswerSummary />
                  ) : (
                    <G4AreaModelBoard
                      solution={sprintProblem.solution}
                      revealedCells={new Set(sprintProblem.solution.cells.map((c) => c.index))}
                      revealTotal
                    />
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  nextSprintProblem(tab);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-white px-4 py-2 text-sm font-extrabold text-indigo-900 transition hover:bg-indigo-50"
              >
                <Dices className="h-4 w-4" aria-hidden="true" />
                <span>{sprintSolved ? 'Next Problem' : 'Skip / New'}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
