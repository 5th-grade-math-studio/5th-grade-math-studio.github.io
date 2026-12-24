import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CornerUpRight,
  Dices,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import {
  DIVISION_PRESETS,
  formatInt,
  generateRandomDivisionProblem,
  getDivisionDiagnosticFeedback,
  getFractionRemainderFeedback,
  solveBoxDivision,
  validateDivisionProblem,
  type BoxDivisionSolution,
} from '../../math/boxDivision.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { BoxAreaBoard, type BoxColumnVisibility } from './BoxAreaBoard.tsx';
import { MultiplesHelper } from './MultiplesHelper.tsx';
import { buildBoxDivisionWorksheet } from './worksheet.ts';

const DIVISION_COLOR_KEY: ColorKeyItem[] = [
  { label: 'Dividend', swatchClass: 'role-slate' },
  { label: 'Divisor', swatchClass: 'role-amber' },
  { label: 'Quotient', swatchClass: 'role-emerald' },
  { label: 'Product', swatchClass: 'role-rose' },
  { label: 'Remainder', swatchClass: 'role-indigo' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2300,
  normal: 1450,
  fast: 800,
};

interface BoxDivisionStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function buildVisibilityFromStep(solution: BoxDivisionSolution, completedStepsCount: number): BoxColumnVisibility[] {
  const vis: BoxColumnVisibility[] = solution.boxes.map(() => ({
    showQuotient: false,
    showCarryIn: false,
    showProduct: false,
    showRemainder: false,
    showCheckBadge: false,
    showCarryOutArrow: false,
    showFractionBadge: false,
  }));

  for (let i = 0; i < Math.min(completedStepsCount, solution.steps.length); i++) {
    const step = solution.steps[i];
    const col = vis[step.boxIndex];
    if (step.phase === 'divide') col.showQuotient = true;
    if (step.phase === 'multiply') col.showProduct = true;
    if (step.phase === 'subtract') col.showRemainder = true;
    if (step.phase === 'check') col.showCheckBadge = true;
    if (step.phase === 'fractionRemainder') col.showFractionBadge = true;
    if (step.phase === 'bringUp') {
      col.showCarryOutArrow = true;
      if (vis[step.boxIndex + 1]) {
        vis[step.boxIndex + 1].showCarryIn = true;
      }
    }
  }

  return vis;
}

function parseInitialProblem(params: Record<string, string>): { dividend: number; divisor: number } {
  const check = validateDivisionProblem(params.a ?? '', params.b ?? '');
  if (check.valid && check.dividend !== undefined && check.divisor !== undefined) {
    return { dividend: check.dividend, divisor: check.divisor };
  }
  return { dividend: 768, divisor: 24 };
}

function parseInitialMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'guided';
}

export function BoxDivisionStudio({ params, updateParams }: BoxDivisionStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildBoxDivisionWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseInitialMode(params.mode));

  // Shared problem state for Explore / Demo / Guided
  const initialProb = useMemo(() => parseInitialProblem(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [dividend, setDividend] = useState(initialProb.dividend);
  const [divisor, setDivisor] = useState(initialProb.divisor);
  const [draftDividend, setDraftDividend] = useState(String(initialProb.dividend));
  const [draftDivisor, setDraftDivisor] = useState(String(initialProb.divisor));
  const [inputError, setInputError] = useState<string | null>(null);

  // Generator filters
  const [digitFilter, setDigitFilter] = useState<'3' | '4' | 'mixed'>('3');
  const [remFilter, setRemFilter] = useState<'exact' | 'remainders'>('exact');
  const [showMultiples, setShowMultiples] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  );

  const solution = useMemo(() => solveBoxDivision(dividend, divisor), [dividend, divisor]);

  // Mode 1: Sandbox / Explore state
  const [exploreVis, setExploreVis] = useState<BoxColumnVisibility[]>(() =>
    solution.boxes.map(() => ({
      showQuotient: false,
      showCarryIn: false,
      showProduct: false,
      showRemainder: false,
      showCheckBadge: false,
      showCarryOutArrow: false,
      showFractionBadge: false,
    }))
  );
  const [exploreSpotlightBox, setExploreSpotlightBox] = useState<number | null>(null);
  const [spotlightFactor, setSpotlightFactor] = useState<number | null>(null);

  // Mode 2: Step-Through Demo state
  const [demoStepIdx, setDemoStepIdx] = useState(0); // number of revealed steps (0..steps.length)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');

  // Mode 3: Guided Builder state
  const [guidedStepIdx, setGuidedStepIdx] = useState(0);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFracNum, setGuidedFracNum] = useState('');
  const [guidedFracDen, setGuidedFracDen] = useState('');
  const [guidedFracField, setGuidedFracField] = useState<'num' | 'den'>('num');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [guidedFinalShown, setGuidedFinalShown] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);
  const guidedFracNumRef = useRef<HTMLInputElement | null>(null);
  const guidedFracDenRef = useRef<HTMLInputElement | null>(null);

  // Mode 4: Sprint state (in-memory only!)
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState(() =>
    generateRandomDivisionProblem({ digits: '3', remainderMode: 'exact' })
  );
  const sprintSolution = useMemo(
    () => solveBoxDivision(sprintProblem.dividend, sprintProblem.divisor),
    [sprintProblem]
  );
  const [sprintStepIdx, setSprintStepIdx] = useState(0);
  const [sprintInput, setSprintInput] = useState('');
  const [sprintError, setSprintError] = useState<string | null>(null);
  const [sprintShowPeek, setSprintShowPeek] = useState(false);
  const [sprintCompleted, setSprintCompleted] = useState(false);
  const [sprintLastPoints, setSprintLastPoints] = useState<number | null>(null);

  const resetProgressForProblem = useCallback((sol: BoxDivisionSolution) => {
    setExploreVis(
      sol.boxes.map(() => ({
        showQuotient: false,
        showCarryIn: false,
        showProduct: false,
        showRemainder: false,
        showCheckBadge: false,
        showCarryOutArrow: false,
        showFractionBadge: false,
      }))
    );
    setExploreSpotlightBox(null);
    setSpotlightFactor(null);
    setDemoStepIdx(0);
    setIsAutoPlaying(false);
    setGuidedStepIdx(0);
    setGuidedInput('');
    setGuidedFracNum('');
    setGuidedFracDen('');
    setGuidedFracField('num');
    setGuidedFeedback(null);
    setGuidedFinalShown(false);
  }, []);

  const applyProblem = useCallback(
    (nextDividend: number, nextDivisor: number) => {
      const sol = solveBoxDivision(nextDividend, nextDivisor);
      setDividend(nextDividend);
      setDivisor(nextDivisor);
      setDraftDividend(String(nextDividend));
      setDraftDivisor(String(nextDivisor));
      setInputError(null);
      resetProgressForProblem(sol);
      updateParams({ a: String(nextDividend), b: String(nextDivisor) });
    },
    [resetProgressForProblem, updateParams]
  );

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setIsAutoPlaying(false);
    setSpotlightFactor(null);
    updateParams({ mode: nextMode });
  };

  const handleBuildCustom = () => {
    const check = validateDivisionProblem(draftDividend, draftDivisor);
    if (!check.valid || check.dividend === undefined || check.divisor === undefined) {
      playSound('nudge');
      setInputError(check.error ?? 'Check your numbers.');
      return;
    }
    playSound('step');
    applyProblem(check.dividend, check.divisor);
  };

  const handleRandomProblem = () => {
    playSound('click');
    const digits = digitFilter === 'mixed' ? 'mixed' : digitFilter;
    const next = generateRandomDivisionProblem({ digits, remainderMode: remFilter });
    applyProblem(next.dividend, next.divisor);
  };

  // --- Mode 2: Demo Auto-Play & Keyboard Arrows ---
  useEffect(() => {
    if (mode !== 'demo' || !isAutoPlaying) return;
    if (demoStepIdx >= solution.steps.length) {
      setIsAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setDemoStepIdx((prev) => {
        const next = Math.min(solution.steps.length, prev + 1);
        playSound(next === solution.steps.length ? 'complete' : 'step');
        return next;
      });
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, isAutoPlaying, demoStepIdx, solution.steps.length, speed, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setDemoStepIdx((prev) => {
          const next = Math.min(solution.steps.length, prev + 1);
          if (next !== prev) playSound(next === solution.steps.length ? 'complete' : 'step');
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setDemoStepIdx((prev) => {
          const next = Math.max(0, prev - 1);
          if (next !== prev) playSound('click');
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, solution.steps.length, playSound]);

  // --- Mode 3: Guided Builder Logic ---
  const guidedComplete = guidedStepIdx >= solution.steps.length;
  const activeGuidedStep = !guidedComplete ? solution.steps[guidedStepIdx] : null;

  const handleGuidedCheck = useCallback(() => {
    if (!activeGuidedStep) return;
    if (activeGuidedStep.phase === 'fractionRemainder') {
      if (!guidedFracNum.trim() || !guidedFracDen.trim()) {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'error',
          text: 'Enter both the numerator (top) and denominator (bottom) for the remainder fraction.',
        });
        return;
      }
      const userNum = Number.parseInt(guidedFracNum.trim(), 10);
      const userDen = Number.parseInt(guidedFracDen.trim(), 10);
      const isEquivalent =
        Number.isInteger(userNum) &&
        Number.isInteger(userDen) &&
        userNum > 0 &&
        userDen > 0 &&
        userNum * solution.divisor === solution.remainder * userDen;
      if (isEquivalent) {
        playSound('complete');
        setGuidedFeedback({
          kind: 'success',
          text: `Awesome! R ${solution.remainder} → ${solution.fractionLabel}. Full answer: ${solution.answerLabel}!`,
        });
        setGuidedStepIdx((prev) => prev + 1);
        setGuidedFracNum('');
        setGuidedFracDen('');
        setGuidedFracField('num');
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'error',
          text: getFractionRemainderFeedback(solution, userNum, userDen),
        });
      }
      return;
    }

    if (activeGuidedStep.phase === 'bringUp') {
      playSound('step');
      setGuidedFeedback({
        kind: 'success',
        text: `Carried ${activeGuidedStep.remainder} up to ${activeGuidedStep.targetPlaceLabel} to make ${activeGuidedStep.nextWorkingValue}!`,
      });
      setGuidedStepIdx((prev) => prev + 1);
      setGuidedInput('');
      return;
    }

    if (guidedInput.trim() === '') {
      playSound('nudge');
      const mentionsMultiples =
        activeGuidedStep.phase === 'divide' || activeGuidedStep.phase === 'multiply';
      setGuidedFeedback({
        kind: 'error',
        text: mentionsMultiples
          ? 'Type a number or click a row in Easy Multiples first.'
          : 'Type a number first.',
      });
      return;
    }

    const userVal = Number.parseInt(guidedInput.trim(), 10);
    if (userVal === activeGuidedStep.expectedValue) {
      playSound(guidedStepIdx + 1 === solution.steps.length ? 'complete' : 'correct');
      setGuidedFeedback({
        kind: 'success',
        text:
          activeGuidedStep.phase === 'divide'
            ? `Nice! ${divisor} × ${userVal} = ${activeGuidedStep.product} fits inside ${activeGuidedStep.workingValue}.`
            : activeGuidedStep.phase === 'multiply'
              ? `Exact! ${activeGuidedStep.quotientDigit} × ${divisor} = ${userVal}.`
              : `Spot on! ${activeGuidedStep.workingValue} − ${activeGuidedStep.product} = ${userVal}.`,
      });
      setGuidedStepIdx((prev) => prev + 1);
      setGuidedInput('');
      window.setTimeout(() => guidedInputRef.current?.focus(), 40);
    } else {
      playSound('nudge');
      setGuidedFeedback({
        kind: 'error',
        text: getDivisionDiagnosticFeedback(activeGuidedStep, userVal),
      });
    }
  }, [activeGuidedStep, guidedInput, guidedFracNum, guidedFracDen, guidedStepIdx, solution, divisor, playSound]);

  const handleGuidedCheckCompare = useCallback(
    (answeredSmaller: boolean) => {
      if (!activeGuidedStep || activeGuidedStep.phase !== 'check') return;
      if (answeredSmaller) {
        playSound(guidedStepIdx + 1 === solution.steps.length ? 'complete' : 'correct');
        setGuidedFeedback({
          kind: 'success',
          text: `Checked! ${activeGuidedStep.remainder} < ${activeGuidedStep.divisor}, so no more groups of ${activeGuidedStep.divisor} fit${
            guidedStepIdx + 1 < solution.steps.length ? ' — ready to Bring Up!' : '!'
          }`,
        });
        setGuidedStepIdx((prev) => prev + 1);
        setGuidedInput('');
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'error',
          text: `Compare ${activeGuidedStep.remainder} and ${activeGuidedStep.divisor}: ${activeGuidedStep.remainder} is smaller than ${activeGuidedStep.divisor} (${activeGuidedStep.remainder} < ${activeGuidedStep.divisor}), so it passes the check! Click "Yes, ${activeGuidedStep.remainder} < ${activeGuidedStep.divisor}" to continue.`,
        });
      }
    },
    [activeGuidedStep, guidedStepIdx, solution.steps.length, playSound]
  );

  const handleGuidedShowStep = () => {
    if (!activeGuidedStep) return;
    playSound('step');
    setGuidedFeedback({
      kind: 'info',
      text: activeGuidedStep.narration,
    });
    setGuidedStepIdx((prev) => prev + 1);
    setGuidedInput('');
    setGuidedFracNum('');
    setGuidedFracDen('');
    setGuidedFracField('num');
  };

  const handleGuidedSelectMultiple = (factor: number, product: number) => {
    if (!activeGuidedStep) return;
    playSound('click');
    if (activeGuidedStep.phase === 'divide') {
      setGuidedInput(String(factor));
      setGuidedFeedback({
        kind: 'info',
        text: `Selected ${divisor} × ${factor} = ${product}. Press Check to see if ${factor} is the largest digit that fits!`,
      });
      guidedInputRef.current?.focus();
    } else if (activeGuidedStep.phase === 'multiply') {
      setGuidedInput(String(product));
      setGuidedFeedback({
        kind: 'info',
        text: `Selected ${divisor} × ${factor} = ${product}. Press Check to verify your product!`,
      });
      guidedInputRef.current?.focus();
    } else {
      setSpotlightFactor((prev) => (prev === factor ? null : factor));
    }
  };

  // --- Mode 4: Sprint Logic ---
  const activeSprintStep = !sprintCompleted ? sprintSolution.steps[sprintStepIdx] : null;

  const advanceSprintPastAutoSteps = useCallback(
    (nextIdx: number) => {
      let idx = nextIdx;
      while (
        idx < sprintSolution.steps.length &&
        (sprintSolution.steps[idx].phase === 'check' ||
          sprintSolution.steps[idx].phase === 'bringUp' ||
          sprintSolution.steps[idx].phase === 'fractionRemainder')
      ) {
        idx += 1;
      }
      if (idx >= sprintSolution.steps.length) {
        setSprintCompleted(true);
        setSprintStepIdx(sprintSolution.steps.length);
        setSprintStats((prev) => ({
          ...prev,
          score: prev.score + 100,
          streak: prev.streak + 1,
          solved: prev.solved + 1,
        }));
        setSprintLastPoints(100);
        playSound('complete');
      } else {
        setSprintStepIdx(idx);
      }
    },
    [sprintSolution.steps, playSound]
  );

  const handleSprintCheck = useCallback(() => {
    if (!activeSprintStep || sprintCompleted) return;
    if (sprintInput.trim() === '') return;

    const userVal = Number.parseInt(sprintInput.trim(), 10);
    const isCorrect = userVal === activeSprintStep.expectedValue;

    if (isCorrect) {
      const pts = activeSprintStep.phase === 'divide' ? 10 : 25;
      setSprintStats((prev) => ({
        ...prev,
        score: prev.score + pts,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
      }));
      setSprintError(null);
      setSprintInput('');
      playSound('correct');
      advanceSprintPastAutoSteps(sprintStepIdx + 1);
    } else {
      setSprintStats((prev) => ({
        ...prev,
        streak: 0,
        attempts: prev.attempts + 1,
      }));
      setSprintError(getDivisionDiagnosticFeedback(activeSprintStep, userVal, true));
      playSound('nudge');
    }
  }, [activeSprintStep, sprintCompleted, sprintInput, sprintStepIdx, advanceSprintPastAutoSteps, playSound]);

  const handleNewSprintProblem = useCallback(() => {
    playSound('click');
    const next = generateRandomDivisionProblem({ digits: digitFilter, remainderMode: remFilter });
    setSprintProblem(next);
    setSprintStepIdx(0);
    setSprintInput('');
    setSprintError(null);
    setSprintCompleted(false);
    setSprintLastPoints(null);
  }, [digitFilter, remFilter, playSound]);

  // Wire global On-Screen Keypad to active Guided or Sprint input
  useEffect(() => {
    if (mode === 'guided' && activeGuidedStep?.phase === 'fractionRemainder') {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleGuidedCheck();
        } else if (key === 'BACKSPACE') {
          if (guidedFracField === 'num') setGuidedFracNum((v) => v.slice(0, -1));
          else setGuidedFracDen((v) => v.slice(0, -1));
        } else if (key === 'CLEAR') {
          if (guidedFracField === 'num') setGuidedFracNum('');
          else setGuidedFracDen('');
        } else if (key !== '.') {
          if (guidedFracField === 'num') setGuidedFracNum((v) => (v.length < 3 ? v + key : v));
          else setGuidedFracDen((v) => (v.length < 3 ? v + key : v));
        }
      });
      return () => registerKeypadHandler(null);
    }

    if (
      mode === 'guided' &&
      activeGuidedStep &&
      activeGuidedStep.phase !== 'bringUp' &&
      activeGuidedStep.phase !== 'check'
    ) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleGuidedCheck();
        } else if (key === 'BACKSPACE') {
          setGuidedInput((v) => v.slice(0, -1));
        } else if (key === 'CLEAR') {
          setGuidedInput('');
        } else if (key !== '.') {
          setGuidedInput((v) => (v.length < 4 ? v + key : v));
        }
      });
      return () => registerKeypadHandler(null);
    }

    if (mode === 'sprint' && activeSprintStep && !sprintCompleted) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleSprintCheck();
        } else if (key === 'BACKSPACE') {
          setSprintInput((v) => v.slice(0, -1));
        } else if (key === 'CLEAR') {
          setSprintInput('');
        } else if (key !== '.') {
          setSprintInput((v) => (v.length < 4 ? v + key : v));
        }
      });
      return () => registerKeypadHandler(null);
    }

    registerKeypadHandler(null);
  }, [mode, activeGuidedStep, activeSprintStep, sprintCompleted, guidedFracField, handleGuidedCheck, handleSprintCheck, registerKeypadHandler]);

  // Compute board props by mode
  const demoVis = useMemo(() => buildVisibilityFromStep(solution, demoStepIdx), [solution, demoStepIdx]);
  const demoActiveStep = demoStepIdx > 0 && demoStepIdx <= solution.steps.length ? solution.steps[demoStepIdx - 1] : null;
  const demoCompleted = demoStepIdx >= solution.steps.length;

  const guidedVis = useMemo(() => buildVisibilityFromStep(solution, guidedStepIdx), [solution, guidedStepIdx]);
  const sprintVis = useMemo(
    () => buildVisibilityFromStep(sprintSolution, sprintStepIdx),
    [sprintSolution, sprintStepIdx]
  );

  const demoNarration =
    mode === 'demo'
      ? demoCompleted
        ? `${solution.steps[solution.steps.length - 1].narration} Complete! Expanded sum: ${solution.expandedSumLabel}. Multiplication check: ${solution.multiplicationCheck}.`
        : demoStepIdx === 0
          ? `Ready to walk through ${formatInt(dividend)} ÷ ${divisor}. Click Next Step (or press →) to start in the ${solution.boxes[0].placeLabel} box.`
          : solution.steps[demoStepIdx - 1].narration
      : null;

  const guidedPrompt =
    mode === 'guided'
      ? guidedComplete
        ? guidedFinalShown
          ? `Solved and checked! ${solution.expandedSumLabel}. Multiplication Check: ${solution.multiplicationCheck}.`
          : `All place-value boxes complete! Click See Final Answer to view the full quotient and multiplication check.`
        : activeGuidedStep
          ? `${activeGuidedStep.promptTitle} ${activeGuidedStep.promptTip}`
          : null
      : mode === 'sprint'
        ? sprintCompleted
          ? `Awesome! ${formatInt(sprintProblem.dividend)} ÷ ${sprintProblem.divisor} = ${sprintSolution.answerLabel}. Check: ${sprintSolution.multiplicationCheck}`
          : activeSprintStep
            ? activeSprintStep.promptTitle
            : null
        : null;

  const exploreSummary =
    mode === 'explore'
      ? `Teacher Sandbox: ${formatInt(dividend)} ÷ ${divisor}. Click any quotient, product, carry, remainder, or check cell to reveal or hide it during live modeling.`
      : null;

  const activeFeedbackText =
    mode === 'guided' ? (guidedFeedback?.text ?? null) : mode === 'sprint' ? sprintError : null;

  const activeSpeechText = activeFeedbackText ?? demoNarration ?? guidedPrompt ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const toggleExploreCell = (
    boxIndex: number,
    cell: 'quotient' | 'product' | 'remainder' | 'check' | 'carry' | 'column'
  ) => {
    playSound('click');
    setExploreVis((prev) => {
      if (cell === 'carry') {
        const nextCarry = !prev[boxIndex].showCarryIn;
        return prev.map((col, idx) => {
          if (idx === boxIndex) return { ...col, showCarryIn: nextCarry };
          if (boxIndex > 0 && idx === boxIndex - 1) return { ...col, showCarryOutArrow: nextCarry };
          return col;
        });
      }
      return prev.map((col, idx) => {
        if (idx !== boxIndex) return col;
        if (cell === 'quotient') return { ...col, showQuotient: !col.showQuotient };
        if (cell === 'product') return { ...col, showProduct: !col.showProduct };
        if (cell === 'remainder') {
          const nextRem = !col.showRemainder;
          return {
            ...col,
            showRemainder: nextRem,
            showCheckBadge: nextRem ? col.showCheckBadge : false,
            showFractionBadge: idx === solution.boxes.length - 1 ? nextRem : col.showFractionBadge,
          };
        }
        if (cell === 'check') {
          const nextCheck = !col.showCheckBadge;
          return {
            ...col,
            showRemainder: nextCheck ? true : col.showRemainder,
            showCheckBadge: nextCheck,
            showFractionBadge:
              idx === solution.boxes.length - 1 && nextCheck ? true : col.showFractionBadge,
          };
        }
        return col;
      });
    });
  };

  const setAllExploreVisible = (visible: boolean) => {
    playSound(visible ? 'step' : 'click');
    setExploreVis(
      solution.boxes.map(() => ({
        showQuotient: visible,
        showCarryIn: visible,
        showProduct: visible,
        showRemainder: visible,
        showCheckBadge: visible,
        showCarryOutArrow: visible,
        showFractionBadge: visible,
      }))
    );
  };

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={handleModeChange}
        colorKey={DIVISION_COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card rounded-3xl p-3 sm:p-5">
        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Box Division Rhythm"
            steps={[
              { label: 'Divide & Multiply', detail: 'Find how many groups fit using Easy Multiples, then multiply.', roleClass: 'role-emerald' },
              { label: 'Subtract & Check', detail: 'Subtract and check that your difference is SMALLER than the divisor.', roleClass: 'role-amber' },
              { label: 'Bring Up & Fraction', detail: 'Carry leftovers to the next box; write any final remainder as remainder/divisor.', roleClass: 'role-indigo' },
            ]}
            commonMistake="If your difference is equal to or bigger than the divisor, one more group fits!"
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              mode === 'sprint'
                ? { kind: 'box-division', dividend: sprintProblem.dividend, divisor: sprintProblem.divisor }
                : { kind: 'box-division', dividend, divisor }
            )}
          />
        </div>

        {/* ==================== MODE 1: SANDBOX / EXPLORE ==================== */}
        {mode === 'explore' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 shrink-0 text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Presets:
              </span>
              {DIVISION_PRESETS.map((preset) => {
                const active = dividend === preset.dividend && divisor === preset.divisor;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      applyProblem(preset.dividend, preset.divisor);
                    }}
                    className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition ${
                      active
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                    }`}
                  >
                    {preset.label}
                    <span className={`ml-1 text-[10px] ${active ? 'text-teal-100' : 'text-[var(--ink-soft)]'}`}>
                      ({preset.tag})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                  Problem:
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftDividend}
                  onChange={(e) => setDraftDividend(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBuildCustom()}
                  aria-label="Custom dividend"
                  className="tabular-nums h-[38px] w-20 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-extrabold"
                />
                <span className="font-black text-[var(--ink-muted)]">÷</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftDivisor}
                  onChange={(e) => setDraftDivisor(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBuildCustom()}
                  aria-label="Custom divisor"
                  className="tabular-nums h-[38px] w-14 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-extrabold"
                />
                <button
                  type="button"
                  onClick={handleBuildCustom}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
                >
                  Load
                </button>
                <button
                  type="button"
                  onClick={handleRandomProblem}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-strip)]"
                >
                  <Dices className="h-3.5 w-3.5 text-indigo-600" />
                  Random
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAllExploreVisible(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Reveal All
                </button>
                <button
                  type="button"
                  onClick={() => setAllExploreVisible(false)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide All
                </button>
                <button
                  type="button"
                  onClick={() => setShowMultiples((v) => !v)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    showMultiples
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  Easy Multiples
                </button>
              </div>
            </div>

            {inputError && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {inputError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5 text-base font-black sm:text-lg">
                <span className="role-slate tabular-nums rounded-lg border px-2.5 py-0.5">{formatInt(dividend)}</span>
                <span className="text-[var(--ink-soft)]">÷</span>
                <span className="role-amber tabular-nums rounded-lg border px-2.5 py-0.5">{divisor}</span>
                <span className="text-[var(--ink-soft)]">=</span>
                <span className="role-emerald tabular-nums rounded-lg border px-2.5 py-0.5">
                  {exploreVis.every((c) => c.showQuotient) &&
                  (solution.isExact || exploreVis[exploreVis.length - 1]?.showRemainder)
                    ? solution.answerLabel
                    : exploreVis.every((c) => c.showQuotient)
                      ? `${formatInt(solution.quotient)} ?/?`
                      : '?'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                <span>
                  <strong>Teacher Sandbox:</strong> Tap any cell to reveal or hide, or tap a box to spotlight.
                </span>
                <SpeakButton text={exploreSummary} />
                {exploreSpotlightBox !== null && (
                  <button
                    type="button"
                    onClick={() => setExploreSpotlightBox(null)}
                    className="min-h-[44px] rounded-xl border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-950"
                  >
                    Clear Spotlight
                  </button>
                )}
              </div>
            </div>

            <div className={`grid gap-4 ${showMultiples ? 'lg:grid-cols-[minmax(0,1fr)_220px]' : ''}`}>
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-2.5 sm:p-6">
                <BoxAreaBoard
                  solution={solution}
                  visibility={exploreVis}
                  onToggleCell={toggleExploreCell}
                  spotlightBoxIndex={exploreSpotlightBox}
                  onSelectSpotlight={(idx) => {
                    playSound('click');
                    setExploreSpotlightBox((prev) => (prev === idx ? null : idx));
                  }}
                  showHeaderPhasePill={false}
                />
              </div>

              {showMultiples && (
                <MultiplesHelper
                  divisor={divisor}
                  mode="demo"
                  spotlightFactor={spotlightFactor}
                  onSelectRow={(factor) => {
                    playSound('click');
                    setSpotlightFactor((prev) => (prev === factor ? null : factor));
                  }}
                  onHide={() => setShowMultiples(false)}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== MODE 2: STEP-THROUGH DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 shrink-0 text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {DIVISION_PRESETS.map((preset) => {
                  const active = dividend === preset.dividend && divisor === preset.divisor;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyProblem(preset.dividend, preset.divisor);
                      }}
                      className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition ${
                        active
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                      }`}
                    >
                      {preset.label}
                      <span className={`ml-1 text-[10px] ${active ? 'text-teal-100' : 'text-[var(--ink-soft)]'}`}>
                        ({preset.tag})
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftDividend}
                  onChange={(e) => setDraftDividend(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBuildCustom()}
                  aria-label="Demo dividend"
                  className="tabular-nums h-[38px] w-16 rounded-lg border border-[var(--border-warm)] bg-white px-2 text-center text-xs font-bold"
                />
                <span className="text-xs font-black text-[var(--ink-soft)]">÷</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftDivisor}
                  onChange={(e) => setDraftDivisor(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBuildCustom()}
                  aria-label="Demo divisor"
                  className="tabular-nums h-[38px] w-12 rounded-lg border border-[var(--border-warm)] bg-white px-2 text-center text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={handleBuildCustom}
                  className="min-h-[44px] rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                >
                  Load
                </button>
                <button
                  type="button"
                  onClick={() => setShowMultiples((v) => !v)}
                  className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    showMultiples
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  Multiples
                </button>
              </div>
            </div>

            {inputError && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {inputError}
              </div>
            )}

            {/* Playback Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStepIdx === 0}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    playSound('click');
                    setDemoStepIdx((p) => Math.max(0, p - 1));
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={demoCompleted}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setDemoStepIdx((p) => {
                      const n = Math.min(solution.steps.length, p + 1);
                      playSound(n === solution.steps.length ? 'complete' : 'step');
                      return n;
                    });
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800 disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (demoCompleted) {
                      setDemoStepIdx(0);
                      setIsAutoPlaying(true);
                    } else {
                      setIsAutoPlaying((p) => !p);
                    }
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    isAutoPlaying
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                  }`}
                >
                  {isAutoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isAutoPlaying ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setDemoStepIdx(0);
                    playSound('click');
                  }}
                  aria-label="Reset demo"
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as SpeedKey[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`min-h-[44px] rounded-md px-2 py-0.5 capitalize ${
                        speed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold text-[var(--ink)]">
                  Step {demoStepIdx} / {solution.steps.length}
                </span>
                <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">
                  Keys: ← →
                </span>
              </div>
            </div>

            {/* Narration Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              {demoCompleted ? (
                <div className="flex flex-col gap-1.5">
                  <span>{solution.steps[solution.steps.length - 1].narration}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      <strong>Complete!</strong> Expanded sum: <span className="tabular-nums font-extrabold">{solution.expandedSumLabel}</span>
                    </span>
                    <span className="role-emerald tabular-nums rounded-lg border px-2.5 py-0.5 text-xs font-extrabold">
                      Check: {solution.multiplicationCheck} ✓
                    </span>
                  </div>
                </div>
              ) : demoStepIdx === 0 ? (
                <span>Ready to walk through {formatInt(dividend)} ÷ {divisor}. Click Next Step (or press →) to start in the {solution.boxes[0].placeLabel} box.</span>
              ) : (
                <span>{solution.steps[demoStepIdx - 1].narration}</span>
              )}
              <SpeakButton text={demoNarration} />
            </div>

            <div className={`grid gap-4 ${showMultiples ? 'lg:grid-cols-[minmax(0,1fr)_220px]' : ''}`}>
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-2.5 sm:p-6">
                <BoxAreaBoard
                  solution={solution}
                  visibility={demoVis}
                  activeBoxIndex={demoActiveStep ? demoActiveStep.boxIndex : null}
                  activePhase={demoActiveStep ? demoActiveStep.phase : null}
                />
              </div>

              {showMultiples && (
                <MultiplesHelper
                  divisor={divisor}
                  mode="demo"
                  spotlightFactor={spotlightFactor}
                  onSelectRow={(factor) => {
                    playSound('click');
                    setSpotlightFactor((prev) => (prev === factor ? null : factor));
                  }}
                  onHide={() => setShowMultiples(false)}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== MODE 3: GUIDED BUILDER ==================== */}
        {mode === 'guided' && (
          <div className="space-y-4">
            {/* Problem Setup Bar */}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2.5">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="hidden text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)] sm:inline">
                  Problem:
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftDividend}
                  onChange={(e) => setDraftDividend(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBuildCustom()}
                  aria-label="Dividend (3 or 4 digits)"
                  className="tabular-nums h-10 w-20 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-extrabold sm:h-9"
                />
                <span className="font-black text-[var(--ink-muted)]">÷</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftDivisor}
                  onChange={(e) => setDraftDivisor(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBuildCustom()}
                  aria-label="Divisor (2 digits)"
                  className="tabular-nums h-10 w-14 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-extrabold sm:h-9"
                />
                <button
                  type="button"
                  onClick={handleBuildCustom}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
                >
                  Build Box
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex shrink-0 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                  {(['3', '4'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDigitFilter(d)}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 ${
                        digitFilter === d ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {d}-Digit
                    </button>
                  ))}
                </div>

                <div className="flex shrink-0 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                  {(['exact', 'remainders'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRemFilter(r)}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 capitalize ${
                        remFilter === r ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {r === 'exact' ? 'Exact' : 'Remainders'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleRandomProblem}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-strip)]"
                >
                  <Dices className="h-3.5 w-3.5 text-indigo-600" />
                  Random
                </button>
                <button
                  type="button"
                  onClick={() => setShowMultiples((v) => !v)}
                  className={`min-h-[44px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    showMultiples
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  Easy Multiples
                </button>
                <button
                  type="button"
                  onClick={() => resetProgressForProblem(solution)}
                  className="min-h-[44px] shrink-0 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]"
                >
                  Restart
                </button>
              </div>
            </div>

            {inputError && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {inputError}
              </div>
            )}

            {/* Equation + Step Pipeline Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5 text-base font-black sm:text-lg">
                <span className="role-slate tabular-nums rounded-lg border px-2.5 py-0.5">{formatInt(dividend)}</span>
                <span className="text-[var(--ink-soft)]">÷</span>
                <span className="role-amber tabular-nums rounded-lg border px-2.5 py-0.5">{divisor}</span>
                <span className="text-[var(--ink-soft)]">=</span>
                <span className="role-emerald tabular-nums rounded-lg border px-2.5 py-0.5">
                  {guidedComplete ? solution.answerLabel : '?'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                {[
                  { n: 1, label: 'Divide', phase: 'divide' },
                  { n: 2, label: 'Multiply', phase: 'multiply' },
                  { n: 3, label: 'Subtract', phase: 'subtract' },
                  { n: 4, label: 'Check', phase: 'check' },
                  { n: 5, label: 'Bring Up', phase: 'bringUp' },
                  ...(!solution.isExact ? [{ n: 6, label: 'Fraction', phase: 'fractionRemainder' }] : []),
                ].map((item) => {
                  const isCurrent = activeGuidedStep?.phase === item.phase;
                  return (
                    <span
                      key={item.phase}
                      className={`rounded-full border px-2.5 py-1 transition ${
                        isCurrent
                          ? 'border-teal-600 bg-teal-100 text-teal-950 shadow-xs'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)]'
                      }`}
                    >
                      {item.n}. {item.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Board + Prompt kept together on mobile; Easy Multiples sits right column on desktop, below Prompt on mobile */}
            <div className={`grid gap-3 sm:gap-4 ${showMultiples ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0 space-y-3">
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-2.5 sm:p-6">
                  <BoxAreaBoard
                    solution={solution}
                    visibility={guidedVis}
                    activeBoxIndex={activeGuidedStep ? activeGuidedStep.boxIndex : null}
                    activePhase={activeGuidedStep ? activeGuidedStep.phase : null}
                  />
                </div>

                {/* Interactive Prompt Bar directly under the board! */}
                {!guidedComplete && activeGuidedStep && (
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-start gap-2 text-sm font-extrabold text-[var(--ink)] sm:text-base">
                          <span>{activeGuidedStep.promptTitle}</span>
                          <SpeakButton text={guidedPrompt} />
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-[var(--ink-muted)]">
                          {activeGuidedStep.promptTip}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {activeGuidedStep.phase === 'check' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleGuidedCheckCompare(true)}
                              className="tabular-nums min-h-[44px] flex-1 rounded-xl border-2 border-[var(--border-warm)] bg-white px-3.5 py-2 text-sm font-extrabold text-[var(--ink)] shadow-xs transition hover:border-teal-600 hover:bg-teal-50 sm:flex-none"
                            >
                              Yes, {activeGuidedStep.remainder} &lt; {activeGuidedStep.divisor}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleGuidedCheckCompare(false)}
                              className="tabular-nums min-h-[44px] flex-1 rounded-xl border-2 border-[var(--border-warm)] bg-white px-3.5 py-2 text-sm font-extrabold text-[var(--ink)] shadow-xs transition hover:border-rose-400 hover:bg-rose-50 sm:flex-none"
                            >
                              No, {activeGuidedStep.remainder} ≥ {activeGuidedStep.divisor}
                            </button>
                          </>
                        ) : activeGuidedStep.phase === 'fractionRemainder' ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-2 rounded-xl border border-indigo-300 bg-white px-2.5 py-1.5">
                              <span className="tabular-nums text-lg font-black text-emerald-900">
                                {formatInt(solution.quotient)}
                              </span>
                              <div className="flex flex-col items-center gap-1">
                                <input
                                  ref={guidedFracNumRef}
                                  type="text"
                                  inputMode="numeric"
                                  value={guidedFracNum}
                                  onFocus={() => setGuidedFracField('num')}
                                  onChange={(e) => setGuidedFracNum(e.target.value.replace(/[^\d]/g, ''))}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleGuidedCheck();
                                  }}
                                  aria-label="Remainder fraction numerator"
                                  placeholder="r"
                                  className="tabular-nums h-11 w-14 rounded-lg border-2 border-indigo-500 bg-indigo-50/50 text-center text-base font-black text-indigo-950 focus:border-teal-600 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                                />
                                <div className="h-[2.5px] w-14 rounded-full bg-slate-800" />
                                <input
                                  ref={guidedFracDenRef}
                                  type="text"
                                  inputMode="numeric"
                                  value={guidedFracDen}
                                  onFocus={() => setGuidedFracField('den')}
                                  onChange={(e) => setGuidedFracDen(e.target.value.replace(/[^\d]/g, ''))}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleGuidedCheck();
                                  }}
                                  aria-label="Remainder fraction denominator"
                                  placeholder="d"
                                  className="tabular-nums h-11 w-14 rounded-lg border-2 border-amber-500 bg-amber-50/50 text-center text-base font-black text-amber-950 focus:border-teal-600 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleGuidedCheck}
                              className="min-h-[44px] flex-1 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800 sm:flex-none"
                            >
                              Check
                            </button>
                            <button
                              type="button"
                              onClick={handleGuidedShowStep}
                              className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-50"
                            >
                              Show Step
                            </button>
                          </div>
                        ) : activeGuidedStep.phase === 'bringUp' ? (
                          <button
                            type="button"
                            onClick={handleGuidedCheck}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-700 sm:w-auto"
                          >
                            <CornerUpRight className="h-4 w-4" />
                            Bring Up {activeGuidedStep.remainder}
                          </button>
                        ) : (
                          <>
                            <input
                              ref={guidedInputRef}
                              type="text"
                              inputMode="numeric"
                              value={guidedInput}
                              onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                              onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                              aria-label={
                                activeGuidedStep.phase === 'divide'
                                  ? 'Quotient digit'
                                  : activeGuidedStep.phase === 'multiply'
                                    ? 'Product'
                                    : 'Remainder'
                              }
                              placeholder="?"
                              className="tabular-nums h-11 w-20 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black text-[var(--ink)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                            />
                            <button
                              type="button"
                              onClick={handleGuidedCheck}
                              className="min-h-[44px] flex-1 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800 sm:flex-none"
                            >
                              Check
                            </button>
                            <button
                              type="button"
                              onClick={handleGuidedShowStep}
                              className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-50"
                            >
                              Show Step
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {guidedFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                          guidedFeedback.kind === 'error'
                            ? 'border-rose-300 bg-rose-50 text-rose-900'
                            : guidedFeedback.kind === 'success'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                              : 'border-indigo-200 bg-indigo-50 text-indigo-900'
                        }`}
                      >
                        <span>{guidedFeedback.text}</span>
                        <SpeakButton text={guidedFeedback.text} />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {showMultiples && (
                <MultiplesHelper
                  divisor={divisor}
                  mode="guided"
                  activePhase={activeGuidedStep?.phase ?? null}
                  workingValue={activeGuidedStep?.workingValue ?? null}
                  spotlightFactor={spotlightFactor}
                  onSelectRow={handleGuidedSelectMultiple}
                  onHide={() => setShowMultiples(false)}
                />
              )}
            </div>

            {/* Guided Completion Bar — exact wording match! */}
            {guidedComplete && !guidedFinalShown && (
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50/80 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="text-base font-extrabold text-emerald-950">All place-value boxes complete!</div>
                  <div className="text-xs font-medium text-emerald-900">
                    Click <strong>See Final Answer</strong> to view the full quotient and multiplication check.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('complete');
                    setGuidedFinalShown(true);
                  }}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  See Final Answer ✓
                </button>
              </div>
            )}

            {guidedComplete && guidedFinalShown && (
              <div className="animate-step-pop rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                      <Sparkles className="h-4 w-4" />
                      Solved & Checked!
                    </div>
                    <div className="tabular-nums mt-1 text-xl font-black text-emerald-950 sm:text-2xl">
                      {solution.expandedSumLabel}
                      {solution.isExact && (
                        <span className="ml-2 text-sm font-bold text-emerald-800">(Exact — no remainder!)</span>
                      )}
                    </div>
                    <div className="tabular-nums mt-1 text-sm font-bold text-emerald-900">
                      Multiplication Check: {solution.multiplicationCheck} ✓
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRandomProblem}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800"
                  >
                    <Dices className="h-4 w-4" />
                    Next Random Problem
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== MODE 4: SPRINT ==================== */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                  {(['3', '4', 'mixed'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDigitFilter(d)}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 ${
                        digitFilter === d ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {d === 'mixed' ? 'Mixed' : `${d}-Digit`}
                    </button>
                  ))}
                </div>
                <div className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                  {(['exact', 'remainders'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRemFilter(r)}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 capitalize ${
                        remFilter === r ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {r === 'exact' ? 'Exact' : 'Remainders'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSprintShowPeek((v) => !v)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    sprintShowPeek
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  Multiples Peek
                </button>
                <button
                  type="button"
                  onClick={handleNewSprintProblem}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-slate-900"
                >
                  New Problem
                </button>
              </div>
            </div>

            <div className={`grid gap-4 ${sprintShowPeek ? 'lg:grid-cols-[minmax(0,1fr)_210px]' : ''}`}>
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-2.5 sm:p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="tabular-nums text-lg font-black text-[var(--ink)]">
                    {formatInt(sprintProblem.dividend)} ÷ {sprintProblem.divisor}
                  </div>
                  {!sprintCompleted && activeSprintStep && (
                    <div className="flex items-center gap-1 text-[11px] font-extrabold">
                      {(['divide', 'multiply', 'subtract'] as const).map((ph) => (
                        <span
                          key={ph}
                          className={`rounded-full border px-2 py-0.5 capitalize ${
                            activeSprintStep.phase === ph
                              ? 'border-teal-600 bg-teal-100 text-teal-950'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)]'
                          }`}
                        >
                          {ph}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <BoxAreaBoard
                  solution={sprintSolution}
                  visibility={sprintVis}
                  activeBoxIndex={activeSprintStep ? activeSprintStep.boxIndex : null}
                  activePhase={activeSprintStep ? activeSprintStep.phase : null}
                  inlineInput={
                    !sprintCompleted &&
                    activeSprintStep &&
                    (activeSprintStep.phase === 'divide' ||
                      activeSprintStep.phase === 'multiply' ||
                      activeSprintStep.phase === 'subtract')
                      ? {
                          boxIndex: activeSprintStep.boxIndex,
                          phase: activeSprintStep.phase,
                          value: sprintInput,
                          onChange: (val) => {
                            setSprintInput(val);
                            if (sprintError) setSprintError(null);
                          },
                          onSubmit: handleSprintCheck,
                          isError: Boolean(sprintError),
                        }
                      : undefined
                  }
                />

                {!sprintCompleted && activeSprintStep && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                      <span>{activeSprintStep.promptTitle} (Check &amp; Bring Up happen automatically!)</span>
                      <SpeakButton text={activeSprintStep.promptTitle} />
                    </div>
                    <button
                      type="button"
                      onClick={handleSprintCheck}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-800"
                    >
                      Check Answer
                    </button>
                  </div>
                )}

                {sprintError && (
                  <div role="status" aria-live="polite" className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">
                    <span>{sprintError}</span>
                    <SpeakButton text={sprintError} />
                  </div>
                )}

                {sprintCompleted && (
                  <div className="animate-step-pop mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-3.5">
                    <div>
                    <div className="text-sm font-extrabold text-emerald-950">
                      Awesome! {formatInt(sprintProblem.dividend)} ÷ {sprintProblem.divisor} ={' '}
                      <span className="tabular-nums">{sprintSolution.answerLabel}</span>
                    </div>
                    <div className="tabular-nums text-xs font-bold text-emerald-900">
                      Check: {sprintSolution.multiplicationCheck} ✓
                      {sprintLastPoints ? ` · +${sprintLastPoints} completion bonus!` : ''}
                    </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleNewSprintProblem}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-extrabold text-white hover:bg-emerald-800"
                    >
                      Next Problem
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {sprintShowPeek && (
                <MultiplesHelper
                  divisor={sprintProblem.divisor}
                  mode="peek"
                  onHide={() => setSprintShowPeek(false)}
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
