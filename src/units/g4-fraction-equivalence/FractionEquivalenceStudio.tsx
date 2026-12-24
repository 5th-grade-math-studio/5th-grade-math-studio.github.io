import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Scale,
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
import { stopSpeaking } from '../../utils/speech.ts';
import { gcd } from '../../math/fractions.ts';
import {
  BENCHMARK_PRESETS,
  benchmarkLabel,
  buildBenchmarkDemoSteps,
  buildCompareDemoSteps,
  buildEquivalenceDemoSteps,
  buildEquivalentFraction,
  checkEquivalentGuess,
  classifyBenchmark,
  COMPARE_PRESETS,
  compareToHalf,
  compareTwoFractions,
  EQUIV_PRESETS,
  G4_EQUIV_DENOMS,
  generateG4Unit2SprintProblem,
  getBenchmarkCompareFeedback,
  getFractionCompareFeedback,
  getG4Unit2SprintKey,
  getSimplificationDivisors,
  validateFractionInput,
  type G4Unit2SprintProblem,
  type G4Unit2Tab,
} from '../../math/g4FractionEquivalence.ts';
import { BenchmarkNumberLineSvg, DualFractionStripsSvg } from './components/FractionVisuals.tsx';
import { buildG4FractionEquivalenceWorksheet } from './worksheet.ts';

interface FractionEquivalenceStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Fraction A', swatchClass: 'role-indigo' },
  { label: 'Fraction B / Match', swatchClass: 'role-emerald' },
  { label: '1/2 Benchmark', swatchClass: 'role-amber' },
  { label: 'Watch Out Trap', swatchClass: 'role-rose' },
  { label: 'Whole / Reference', swatchClass: 'role-slate' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2600,
  normal: 1700,
  fast: 950,
};

const GUIDED_EQUIV_POOL: Array<{ n: number; d: number; k: number }> = [
  { n: 2, d: 3, k: 4 },
  { n: 1, d: 2, k: 3 },
  { n: 3, d: 4, k: 3 },
  { n: 2, d: 5, k: 2 },
  { n: 1, d: 4, k: 3 },
  { n: 5, d: 6, k: 2 },
];

const GUIDED_BENCHMARK_POOL: Array<{ n: number; d: number }> = [
  { n: 3, d: 8 },
  { n: 5, d: 8 },
  { n: 4, d: 8 },
  { n: 2, d: 5 },
  { n: 7, d: 10 },
  { n: 5, d: 12 },
  { n: 6, d: 12 },
  { n: 2, d: 3 },
];

const GUIDED_COMPARE_POOL: Array<{ n1: number; d1: number; n2: number; d2: number }> = [
  { n1: 3, d1: 8, n2: 3, d2: 5 },
  { n1: 2, d1: 3, n2: 3, d2: 5 },
  { n1: 3, d1: 4, n2: 5, d2: 8 },
  { n1: 2, d1: 6, n2: 1, d2: 3 },
  { n1: 5, d1: 6, n2: 7, d2: 8 },
  { n1: 1, d1: 4, n2: 1, d2: 6 },
];

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G4Unit2Tab {
  if (raw === 'equivalent' || raw === 'benchmarks' || raw === 'compare') return raw;
  return 'equivalent';
}

function parseClampedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

export function FractionEquivalenceStudio({ params, updateParams }: FractionEquivalenceStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG4FractionEquivalenceWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G4Unit2Tab>(() => parseTab(params.tab));

  // Shared URL-synced parameters
  const [denA, setDenA] = useState<number>(() => parseClampedInt(params.d, 3, 2, 12));
  const [numA, setNumA] = useState<number>(() => {
    const d = parseClampedInt(params.d, 3, 2, 12);
    return parseClampedInt(params.n, 2, 0, d);
  });
  const [scaleK, setScaleK] = useState<number>(() => {
    const d = parseClampedInt(params.d, 3, 2, 12);
    const maxK = Math.max(1, Math.floor(24 / d));
    return parseClampedInt(params.k, Math.min(4, maxK), 1, maxK);
  });
  const [denB, setDenB] = useState<number>(() => parseClampedInt(params.d2, 5, 2, 12));
  const [numB, setNumB] = useState<number>(() => {
    const d2 = parseClampedInt(params.d2, 5, 2, 12);
    return parseClampedInt(params.n2, 3, 0, d2);
  });

  // Explore options
  const [simplifyDivisor, setSimplifyDivisor] = useState<number | null>(null);
  const [showCommonSplit, setShowCommonSplit] = useState(false);

  // Guided Tab 1 (Equivalent) state
  const [guidedEquivIdx, setGuidedEquivIdx] = useState(0);
  const [guidedEquivInput, setGuidedEquivInput] = useState('');
  const [guidedEquivShaded, setGuidedEquivShaded] = useState(0);
  const [guidedEquivFeedback, setGuidedEquivFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedEquivHintLevel, setGuidedEquivHintLevel] = useState(0);
  const [guidedEquivSolved, setGuidedEquivSolved] = useState(false);

  // Guided Tab 2 (Benchmarks) state
  const [guidedBenchIdx, setGuidedBenchIdx] = useState(0);
  const [guidedBenchGuess, setGuidedBenchGuess] = useState<'<' | '=' | '>' | null>(null);
  const [guidedBenchFeedback, setGuidedBenchFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedBenchHintShown, setGuidedBenchHintShown] = useState(false);

  // Guided Tab 3 (Compare) state
  const [guidedCompareIdx, setGuidedCompareIdx] = useState(0);
  const [guidedCompareGuess, setGuidedCompareGuess] = useState<'<' | '=' | '>' | null>(null);
  const [guidedCompareFeedback, setGuidedCompareFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedCompareHintStep, setGuidedCompareHintStep] = useState(0);

  // Demo state
  const [demoStep, setDemoStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');
  const [draftNumA, setDraftNumA] = useState(() => String(numA));
  const [draftDenA, setDraftDenA] = useState(() => String(denA));
  const [draftScaleK, setDraftScaleK] = useState(() => String(scaleK));
  const [draftNumB, setDraftNumB] = useState(() => String(numB));
  const [draftDenB, setDraftDenB] = useState(() => String(denB));
  const [demoErr, setDemoErr] = useState<string | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<G4Unit2Tab | 'all'>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G4Unit2SprintProblem>(() =>
    generateG4Unit2SprintProblem(undefined)
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);

  const maxScaleForDenA = Math.max(1, Math.floor(24 / denA));
  const clampedScaleK = Math.max(1, Math.min(maxScaleForDenA, scaleK));

  const equivBuild = useMemo(
    () => buildEquivalentFraction(numA, denA, clampedScaleK),
    [numA, denA, clampedScaleK]
  );

  const simplifyDivisors = useMemo(() => getSimplificationDivisors(numA, denA), [numA, denA]);
  const activeBottomFraction = useMemo(() => {
    if (simplifyDivisor && gcd(numA, denA) % simplifyDivisor === 0) {
      return { num: numA / simplifyDivisor, den: denA / simplifyDivisor };
    }
    return equivBuild.scaled;
  }, [simplifyDivisor, numA, denA, equivBuild.scaled]);

  const benchmarkClassA = useMemo(() => classifyBenchmark(numA, denA), [numA, denA]);
  const benchmarkSymA = useMemo(() => compareToHalf(numA, denA), [numA, denA]);

  const compareSummary = useMemo(
    () => compareTwoFractions({ num: numA, den: denA }, { num: numB, den: denB }),
    [numA, denA, numB, denB]
  );

  const demoSteps = useMemo(() => {
    if (tab === 'equivalent') return buildEquivalenceDemoSteps(numA, denA, clampedScaleK);
    if (tab === 'benchmarks') return buildBenchmarkDemoSteps(numA, denA);
    return buildCompareDemoSteps({ num: numA, den: denA }, { num: numB, den: denB });
  }, [tab, numA, denA, clampedScaleK, numB, denB]);

  const currentDemoStep = demoSteps[Math.min(demoStep, demoSteps.length - 1)];

  const resetGuidedStates = useCallback(() => {
    setGuidedEquivInput('');
    setGuidedEquivShaded(0);
    setGuidedEquivFeedback(null);
    setGuidedEquivHintLevel(0);
    setGuidedEquivSolved(false);
    setGuidedBenchGuess(null);
    setGuidedBenchFeedback(null);
    setGuidedBenchHintShown(false);
    setGuidedCompareGuess(null);
    setGuidedCompareFeedback(null);
    setGuidedCompareHintStep(0);
  }, []);

  const updateFractionA = useCallback(
    (nextN: number, nextD: number, nextK?: number) => {
      const safeD = Math.max(2, Math.min(12, nextD));
      const safeN = Math.max(0, Math.min(safeD, nextN));
      const maxK = Math.max(1, Math.floor(24 / safeD));
      const safeK = Math.max(1, Math.min(maxK, nextK ?? clampedScaleK));
      setDenA(safeD);
      setNumA(safeN);
      setScaleK(safeK);
      setDraftNumA(String(safeN));
      setDraftDenA(String(safeD));
      setDraftScaleK(String(safeK));
      setDemoErr(null);
      setSimplifyDivisor(null);
      setDemoStep(0);
      setAutoPlay(false);
      resetGuidedStates();
      updateParams({
        n: String(safeN),
        d: String(safeD),
        k: String(safeK),
      });
    },
    [clampedScaleK, resetGuidedStates, updateParams]
  );

  const updateFractionB = useCallback(
    (nextN2: number, nextD2: number) => {
      const safeD2 = Math.max(2, Math.min(12, nextD2));
      const safeN2 = Math.max(0, Math.min(safeD2, nextN2));
      setDenB(safeD2);
      setNumB(safeN2);
      setDraftNumB(String(safeN2));
      setDraftDenB(String(safeD2));
      setDemoErr(null);
      setDemoStep(0);
      setAutoPlay(false);
      resetGuidedStates();
      updateParams({
        n2: String(safeN2),
        d2: String(safeD2),
      });
    },
    [resetGuidedStates, updateParams]
  );

  const applyCustomDemo = useCallback(() => {
    const parsedN1 = Number.parseInt(draftNumA.trim(), 10);
    const parsedD1 = Number.parseInt(draftDenA.trim(), 10);
    const checkA = validateFractionInput(parsedN1, parsedD1, 12);
    if (!checkA.valid || parsedD1 < 2) {
      setDemoErr(
        parsedD1 === 1
          ? 'Keep denominator between 2 and 12.'
          : (checkA.error ?? 'Enter a denominator from 2 to 12 and numerator from 0 to denominator.')
      );
      playSound('nudge');
      return;
    }

    if (tab === 'equivalent') {
      const parsedK = Number.parseInt(draftScaleK.trim(), 10);
      const maxK = Math.min(6, Math.max(1, Math.floor(24 / parsedD1)));
      if (!Number.isInteger(parsedK) || parsedK < 1 || parsedK > maxK) {
        setDemoErr(
          `For denominator ${parsedD1}, choose scale factor k from 1 to ${maxK} (so scaled denominator ≤ 24).`
        );
        playSound('nudge');
        return;
      }
      playSound('click');
      updateFractionA(parsedN1, parsedD1, parsedK);
      return;
    }

    if (tab === 'compare') {
      const parsedN2 = Number.parseInt(draftNumB.trim(), 10);
      const parsedD2 = Number.parseInt(draftDenB.trim(), 10);
      const checkB = validateFractionInput(parsedN2, parsedD2, 12);
      if (!checkB.valid || parsedD2 < 2) {
        setDemoErr(
          parsedD2 === 1
            ? 'For Fraction B, keep denominator between 2 and 12.'
            : (checkB.error ?? 'For Fraction B, enter a denominator from 2 to 12 and numerator from 0 to denominator.')
        );
        playSound('nudge');
        return;
      }
      playSound('click');
      updateFractionA(parsedN1, parsedD1);
      updateFractionB(parsedN2, parsedD2);
      return;
    }

    playSound('click');
    updateFractionA(parsedN1, parsedD1);
  }, [draftNumA, draftDenA, draftScaleK, draftNumB, draftDenB, tab, playSound, updateFractionA, updateFractionB]);

  // Guided Tab 1 submit
  const handleCheckGuidedEquiv = useCallback(
    (overrideGuessNum?: number) => {
      const targetDen = equivBuild.scaled.den;
      const guessNum =
        overrideGuessNum !== undefined
          ? overrideGuessNum
          : Number.parseInt(guidedEquivInput.trim(), 10);

      if (!Number.isInteger(guessNum) || guessNum < 0) {
        setGuidedEquivFeedback({ ok: false, message: 'Enter a whole number for the missing numerator.' });
        playSound('nudge');
        return;
      }

      setGuidedEquivShaded(Math.min(targetDen, guessNum));
      const fb = checkEquivalentGuess(numA, denA, guessNum, targetDen);
      setGuidedEquivFeedback({ ok: fb.ok, message: fb.message });
      if (fb.ok) {
        setGuidedEquivSolved(true);
        playSound('correct');
      } else {
        playSound('nudge');
      }
    },
    [equivBuild.scaled.den, guidedEquivInput, numA, denA, playSound]
  );

  const handleShowEquivStep = useCallback(() => {
    playSound('click');
    if (guidedEquivHintLevel === 0) {
      setGuidedEquivHintLevel(1);
      return;
    }
    const targetNum = equivBuild.scaled.num;
    setGuidedEquivInput(String(targetNum));
    setGuidedEquivShaded(targetNum);
    setGuidedEquivSolved(true);
    setGuidedEquivFeedback({
      ok: true,
      message: `Step revealed: ${denA} × ${clampedScaleK} = ${equivBuild.scaled.den}, so multiply ${numA} × ${clampedScaleK} = ${targetNum}. Thus ${numA}/${denA} = ${targetNum}/${equivBuild.scaled.den}!`,
    });
  }, [guidedEquivHintLevel, equivBuild.scaled.num, equivBuild.scaled.den, denA, clampedScaleK, numA, playSound]);

  // Guided Tab 2 submit
  const handleGuidedBenchChoice = useCallback(
    (choice: '<' | '=' | '>') => {
      setGuidedBenchGuess(choice);
      const fb = getBenchmarkCompareFeedback(numA, denA, choice);
      setGuidedBenchFeedback({ ok: fb.ok, message: fb.message });
      playSound(fb.ok ? 'correct' : 'nudge');
    },
    [numA, denA, playSound]
  );

  // Guided Tab 3 submit
  const handleGuidedCompareChoice = useCallback(
    (choice: '<' | '=' | '>') => {
      setGuidedCompareGuess(choice);
      const fb = getFractionCompareFeedback({ num: numA, den: denA }, { num: numB, den: denB }, choice);
      setGuidedCompareFeedback({ ok: fb.ok, message: fb.message });
      playSound(fb.ok ? 'correct' : 'nudge');
    },
    [numA, denA, numB, denB, playSound]
  );

  // Sprint handlers
  const nextSprintProblem = useCallback(
    (overrideFilter?: G4Unit2Tab | 'all') => {
      const f = overrideFilter ?? sprintFilter;
      setSprintProblem(
        generateG4Unit2SprintProblem(
          f === 'all' ? undefined : f,
          Math.random,
          getG4Unit2SprintKey(sprintProblem)
        )
      );
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
    },
    [sprintFilter, sprintProblem]
  );

  const handleSprintSubmitNumeric = useCallback(() => {
    if (sprintSolved || sprintProblem.kind !== 'equivalent-missing') return;
    const raw = sprintInput.trim();
    if (!raw) return;
    const val = Number.parseInt(raw, 10);
    if (!Number.isInteger(val)) return;

    const fb = checkEquivalentGuess(
      sprintProblem.baseNum,
      sprintProblem.baseDen,
      val,
      sprintProblem.targetDen
    );
    setSprintFeedback({ ok: fb.ok, message: fb.message });
    playSound(fb.ok ? 'correct' : 'nudge');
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
  }, [sprintSolved, sprintProblem, sprintInput, playSound]);

  const handleSprintChoice = useCallback(
    (choice: '<' | '=' | '>') => {
      if (sprintSolved || sprintProblem.kind === 'equivalent-missing') return;
      let ok = false;
      let message = '';
      if (sprintProblem.kind === 'benchmark-sort') {
        const fb = getBenchmarkCompareFeedback(sprintProblem.num, sprintProblem.den, choice);
        ok = fb.ok;
        message = fb.message;
      } else {
        const fb = getFractionCompareFeedback(sprintProblem.a, sprintProblem.b, choice);
        ok = fb.ok;
        message = fb.message;
      }
      setSprintFeedback({ ok, message });
      playSound(ok ? 'correct' : 'nudge');
      if (ok) {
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
    },
    [sprintSolved, sprintProblem, playSound]
  );

  // Auto-play demo timer (StrictMode-safe: playSound outside updater)
  useEffect(() => {
    if (mode !== 'demo' || !autoPlay) return;
    if (demoStep >= demoSteps.length - 1) {
      setAutoPlay(false);
      return;
    }
    const next = Math.min(demoStep + 1, demoSteps.length - 1);
    const timer = window.setTimeout(() => {
      setDemoStep(next);
      playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, autoPlay, demoStep, demoSteps.length, speed, playSound]);

  // Demo keyboard arrows
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep < demoSteps.length - 1) {
          const next = demoStep + 1;
          setDemoStep(next);
          playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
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
  }, [mode, demoStep, demoSteps.length, playSound]);

  // On-screen Touch Keypad wiring
  useEffect(() => {
    if (mode === 'sprint' && !sprintSolved && sprintProblem.kind === 'equivalent-missing') {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintSubmitNumeric();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 2 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'guided' && tab === 'equivalent' && !guidedEquivSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleCheckGuidedEquiv();
        else if (key === 'BACKSPACE') setGuidedEquivInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedEquivInput('');
        else if (key !== '.') setGuidedEquivInput((v) => (v.length < 2 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [
    mode,
    tab,
    sprintSolved,
    sprintProblem.kind,
    guidedEquivSolved,
    handleSprintSubmitNumeric,
    handleCheckGuidedEquiv,
    registerKeypadHandler,
  ]);

  // Speech text
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') {
      return sprintFeedback?.message ?? sprintProblem.prompt;
    }
    if (mode === 'demo') {
      return currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null;
    }
    if (mode === 'guided') {
      if (tab === 'equivalent') {
        if (guidedEquivFeedback) return guidedEquivFeedback.message;
        return `Shade the bottom strip or enter the missing numerator so ${numA}/${denA} equals blank over ${equivBuild.scaled.den}.`;
      }
      if (tab === 'benchmarks') {
        return (
          guidedBenchFeedback?.message ??
          `Predict whether ${numA}/${denA} is less than, equal to, or greater than one half before revealing it on the number line.`
        );
      }
      return (
        guidedCompareFeedback?.message ??
        `Compare ${numA}/${denA} and ${numB}/${denB}. Choose less than, equal to, or greater than.`
      );
    }
    if (tab === 'equivalent') {
      return `${numA}/${denA} equals ${activeBottomFraction.num}/${activeBottomFraction.den}. Both cover the exact same length.`;
    }
    if (tab === 'benchmarks') {
      return `${numA}/${denA} is ${benchmarkLabel(benchmarkClassA).toLowerCase()}.`;
    }
    return compareSummary.explanation;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem,
    currentDemoStep,
    guidedEquivFeedback,
    numA,
    denA,
    equivBuild.scaled.den,
    guidedBenchFeedback,
    guidedCompareFeedback,
    numB,
    denB,
    activeBottomFraction,
    benchmarkClassA,
    compareSummary.explanation,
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
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedStates();
    if (nextMode === 'sprint') {
      nextSprintProblem(sprintFilter);
    }
    updateParams({ mode: nextMode });
  };

  const handleTabChange = (nextTab: G4Unit2Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedStates();
    if (mode === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblem(nextTab);
    }
    updateParams({ tab: nextTab });
  };

  const availableFactors = useMemo(() => {
    const out: number[] = [];
    for (let k = 1; k <= maxScaleForDenA; k += 1) {
      if (k <= 6) out.push(k);
    }
    return out;
  }, [maxScaleForDenA]);

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const resetGuidedStatesRef = useRef(resetGuidedStates);
  resetGuidedStatesRef.current = resetGuidedStates;
  const nextSprintProblemRef = useRef(nextSprintProblem);
  nextSprintProblemRef.current = nextSprintProblem;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedStatesRef.current();
    if (modeRef.current === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblemRef.current(nextTab);
    }
  }, [params.tab]);

  const storySpec: WordProblemSpec = useMemo(() => {
    if (mode === 'sprint') {
      if (sprintProblem.kind === 'equivalent-missing') {
        return {
          kind: 'g4-fraction-equivalence',
          sub: 'equivalent',
          num: sprintProblem.baseNum,
          den: sprintProblem.baseDen,
          targetDen: sprintProblem.targetDen,
        };
      }
      if (sprintProblem.kind === 'benchmark-sort') {
        return {
          kind: 'g4-fraction-equivalence',
          sub: 'benchmarks',
          num: sprintProblem.num,
          den: sprintProblem.den,
        };
      }
      return {
        kind: 'g4-fraction-equivalence',
        sub: 'compare',
        aLabel: `${sprintProblem.a.num}/${sprintProblem.a.den}`,
        bLabel: `${sprintProblem.b.num}/${sprintProblem.b.den}`,
      };
    }
    if (tab === 'equivalent') {
      return {
        kind: 'g4-fraction-equivalence',
        sub: 'equivalent',
        num: numA,
        den: denA,
        targetDen: mode === 'explore' ? activeBottomFraction.den : equivBuild.scaled.den,
      };
    }
    if (tab === 'benchmarks') {
      return {
        kind: 'g4-fraction-equivalence',
        sub: 'benchmarks',
        num: numA,
        den: denA,
      };
    }
    return {
      kind: 'g4-fraction-equivalence',
      sub: 'compare',
      aLabel: `${numA}/${denA}`,
      bLabel: `${numB}/${denB}`,
    };
  }, [
    mode,
    tab,
    sprintProblem,
    numA,
    denA,
    activeBottomFraction.den,
    equivBuild.scaled.den,
    numB,
    denB,
  ]);

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-indigo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 4 · Unit 2 · 4.NF.A.1–2
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          Fraction Equivalence &amp; Comparison Studio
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

      <div className="mb-1 flex flex-wrap items-start gap-2">
        <QuickTipCard
          title="How Fraction Equivalence & Comparison Work"
          steps={[
            {
              label: 'Multiply Top & Bottom Equally',
              detail: 'Multiply (or divide) BOTH numerator and denominator by the same factor k to keep the shaded length identical.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Use 0, 1/2, and 1 Benchmarks',
              detail: 'Compare 2 × numerator against the denominator to tell right away if a fraction is < 1/2, = 1/2, or > 1/2.',
              roleClass: 'role-amber',
            },
            {
              label: 'Common Denominator Strips',
              detail: 'When comparing two fractions, split both strips into the same denominator (LCM) so every piece is the same size.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Watch out for two common traps: (1) adding the same number to top and bottom changes the fraction's value, and (2) a larger denominator means SMALLER pieces, not a bigger fraction (3/8 < 3/5)!"
        />
        <StoryContextCard className="mb-3" problem={buildWordProblem(storySpec)} />
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Fraction equivalence and comparison tabs"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-indigo-200/80 bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5"
        >
          {(
            [
              { id: 'equivalent', label: 'Equivalent Fractions', short: 'Equivalent' },
              { id: 'benchmarks', label: 'Benchmarks (0, 1/2, 1)', short: 'Benchmarks' },
              { id: 'compare', label: 'Compare Two Fractions', short: 'Compare' },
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
                    ? 'bg-indigo-700 text-white shadow-sm'
                    : 'text-[var(--ink-muted)] hover:bg-white hover:text-indigo-900'
                }`}
              >
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* SPRINT MODE */}
        {mode === 'sprint' ? (
          <div>
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
                nextSprintProblem(sprintFilter);
              }}
            />

            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                Topic Mix:
              </span>
              {(
                [
                  { id: 'all', label: 'All Topics' },
                  { id: 'equivalent', label: 'Equivalent' },
                  { id: 'benchmarks', label: 'Benchmark 1/2' },
                  { id: 'compare', label: 'Compare Pairs' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={sprintFilter === f.id}
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    nextSprintProblem(f.id);
                  }}
                  className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                    sprintFilter === f.id
                      ? 'border-indigo-700 bg-indigo-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="role-indigo rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                  {sprintProblem.kind === 'equivalent-missing'
                    ? 'Missing Equivalent Numerator'
                    : sprintProblem.kind === 'benchmark-sort'
                      ? 'Compare to 1/2 Benchmark'
                      : 'Compare Fraction Pair'}
                </span>
                <SpeakButton text={sprintProblem.prompt} />
              </div>

              <h2 className="tabular-nums mb-4 text-xl font-black text-[var(--ink)] sm:text-2xl">
                {sprintProblem.prompt}
              </h2>

              {sprintProblem.kind === 'equivalent-missing' ? (
                <div className="mb-4 flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={sprintInput}
                    disabled={sprintSolved}
                    onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSprintSubmitNumeric();
                    }}
                    aria-label="Enter missing numerator"
                    placeholder="?"
                    className="tabular-nums h-12 w-28 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                  />
                  <span className="tabular-nums text-lg font-black text-[var(--ink-soft)]">
                    / {sprintProblem.targetDen}
                  </span>
                  <button
                    type="button"
                    disabled={sprintSolved || !sprintInput.trim()}
                    onClick={handleSprintSubmitNumeric}
                    className="min-h-[48px] rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-indigo-800 disabled:opacity-45"
                  >
                    Check Answer
                  </button>
                </div>
              ) : (
                <div className="mb-4 grid grid-cols-3 gap-2.5 sm:max-w-md">
                  {(['<', '=', '>'] as const).map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      disabled={sprintSolved}
                      onClick={() => handleSprintChoice(sym)}
                      aria-label={sym === '<' ? 'Less than' : sym === '=' ? 'Equal to' : 'Greater than'}
                      className="role-indigo min-h-[52px] rounded-2xl border-2 px-4 py-3 text-xl font-black shadow-xs transition hover:brightness-95 disabled:opacity-60"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              )}

              {sprintFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`animate-step-pop mb-4 flex items-center justify-between gap-2.5 rounded-2xl border-2 p-3.5 text-sm font-bold ${
                    sprintFeedback.ok ? 'role-emerald' : 'role-rose'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{sprintFeedback.message}</span>
                  </div>
                  <SpeakButton text={sprintFeedback.message} />
                </div>
              )}

              {sprintSolved && (
                <div className="mb-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    Visual Proof
                  </div>
                  {sprintProblem.kind === 'equivalent-missing' ? (
                    <DualFractionStripsSvg
                      top={{ num: sprintProblem.baseNum, den: sprintProblem.baseDen }}
                      bottom={{ num: sprintProblem.answer, den: sprintProblem.targetDen }}
                      bottomTone="emerald"
                    />
                  ) : sprintProblem.kind === 'benchmark-sort' ? (
                    <div className="space-y-2">
                      <DualFractionStripsSvg
                        top={{ num: sprintProblem.num, den: sprintProblem.den }}
                        bottom={{ num: 1, den: 2 }}
                        bottomTone="amber"
                      />
                      <BenchmarkNumberLineSvg
                        fractionA={{ num: sprintProblem.num, den: sprintProblem.den }}
                        showHalfBenchmark
                        showSubdivisionTicks={sprintProblem.den}
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <DualFractionStripsSvg
                        top={sprintProblem.a}
                        bottom={sprintProblem.b}
                        bottomTone="emerald"
                      />
                      <BenchmarkNumberLineSvg
                        fractionA={sprintProblem.a}
                        fractionB={sprintProblem.b}
                        showHalfBenchmark
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    nextSprintProblem(sprintFilter);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-white px-4 py-2 text-sm font-extrabold text-indigo-900 transition hover:bg-indigo-50"
                >
                  <Dices className="h-4 w-4" aria-hidden="true" />
                  <span>{sprintSolved ? 'Next Problem' : 'Skip / New'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : mode === 'demo' ? (
          /* STEP-THROUGH DEMO MODE */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                Presets:
              </span>
              {tab === 'equivalent' &&
                EQUIV_PRESETS.map((p) => {
                  const active = numA === p.n && denA === p.d && clampedScaleK === p.k;
                  return (
                    <button
                      key={`${p.n}-${p.d}-${p.k}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        updateFractionA(p.n, p.d, p.k);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        active
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {p.n}/{p.d} (×{p.k})
                    </button>
                  );
                })}
              {tab === 'benchmarks' &&
                BENCHMARK_PRESETS.map((p) => {
                  const active = numA === p.n && denA === p.d;
                  return (
                    <button
                      key={`${p.n}-${p.d}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        updateFractionA(p.n, p.d);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        active
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {p.n}/{p.d}
                    </button>
                  );
                })}
              {tab === 'compare' &&
                COMPARE_PRESETS.map((p) => {
                  const active = numA === p.n1 && denA === p.d1 && numB === p.n2 && denB === p.d2;
                  return (
                    <button
                      key={`${p.n1}-${p.d1}-${p.n2}-${p.d2}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        updateFractionA(p.n1, p.d1);
                        updateFractionB(p.n2, p.d2);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        active
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {p.n1}/{p.d1} vs {p.n2}/{p.d2}
                    </button>
                  );
                })}
            </div>

            {/* Custom Demo Fraction Loader */}
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2">
              <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                Custom:
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftNumA}
                  onChange={(e) => {
                    setDraftNumA(e.target.value.replace(/[^\d]/g, ''));
                    setDemoErr(null);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && applyCustomDemo()}
                  aria-label="Custom Fraction A numerator"
                  className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white text-center text-sm font-black text-[var(--ink)]"
                />
                <span className="font-black text-[var(--ink-soft)]">/</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftDenA}
                  onChange={(e) => {
                    setDraftDenA(e.target.value.replace(/[^\d]/g, ''));
                    setDemoErr(null);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && applyCustomDemo()}
                  aria-label="Custom Fraction A denominator"
                  className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white text-center text-sm font-black text-[var(--ink)]"
                />
              </div>

              {tab === 'equivalent' && (
                <label className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--ink-muted)]">
                  <span>× k:</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftScaleK}
                    onChange={(e) => {
                      setDraftScaleK(e.target.value.replace(/[^\d]/g, ''));
                      setDemoErr(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && applyCustomDemo()}
                    aria-label="Custom scale factor k"
                    className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white text-center text-sm font-black text-[var(--ink)]"
                  />
                </label>
              )}

              {tab === 'compare' && (
                <div className="flex items-center gap-1">
                  <span className="px-1 text-xs font-black text-[var(--ink-soft)]">vs</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftNumB}
                    onChange={(e) => {
                      setDraftNumB(e.target.value.replace(/[^\d]/g, ''));
                      setDemoErr(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && applyCustomDemo()}
                    aria-label="Custom Fraction B numerator"
                    className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white text-center text-sm font-black text-[var(--ink)]"
                  />
                  <span className="font-black text-[var(--ink-soft)]">/</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftDenB}
                    onChange={(e) => {
                      setDraftDenB(e.target.value.replace(/[^\d]/g, ''));
                      setDemoErr(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && applyCustomDemo()}
                    aria-label="Custom Fraction B denominator"
                    className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white text-center text-sm font-black text-[var(--ink)]"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={applyCustomDemo}
                className="min-h-[44px] rounded-xl bg-indigo-700 px-3.5 text-xs font-extrabold text-white transition hover:bg-indigo-800"
              >
                Load
              </button>
            </div>

            {demoErr && (
              <div
                role="status"
                aria-live="polite"
                className="role-rose rounded-xl border-2 px-3 py-2 text-xs font-bold"
              >
                {demoErr}
              </div>
            )}

            {/* Narration Banner */}
            <div className="role-indigo rounded-2xl border-2 p-3.5 sm:p-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="tabular-nums text-xs font-black uppercase tracking-wide text-indigo-800">
                  Step {currentDemoStep.stepNumber} of {demoSteps.length} · {currentDemoStep.title}
                </div>
                <SpeakButton text={`${currentDemoStep.title}. ${currentDemoStep.narration}`} />
              </div>
              <p className="text-sm font-bold leading-snug text-indigo-950 sm:text-base">
                {currentDemoStep.narration}
              </p>
            </div>

            {/* Demo Visual Stage */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-white p-3 sm:p-4">
              {tab === 'equivalent' && (
                <>
                  <DualFractionStripsSvg
                    top={{ num: numA, den: denA }}
                    bottom={
                      currentDemoStep.showScaledStrip
                        ? {
                            num: currentDemoStep.showAlignmentLine ? equivBuild.scaled.num : 0,
                            den: equivBuild.scaled.den,
                          }
                        : undefined
                    }
                    bottomLabel={
                      currentDemoStep.showAlignmentLine
                        ? `${equivBuild.scaled.num}/${equivBuild.scaled.den}`
                        : `?/${equivBuild.scaled.den}`
                    }
                    showBottom={Boolean(currentDemoStep.showScaledStrip)}
                    showAlignmentLine={Boolean(currentDemoStep.showAlignmentLine)}
                    bottomUnshadedHint={Boolean(
                      currentDemoStep.showScaledStrip && !currentDemoStep.showAlignmentLine
                    )}
                    bottomTone="emerald"
                  />
                  {currentDemoStep.showResult && (
                    <div className="role-emerald animate-step-pop rounded-xl border-2 p-3 text-center text-sm font-black sm:text-base">
                      <span className="tabular-nums">{equivBuild.equationLabel}</span>
                    </div>
                  )}
                </>
              )}

              {tab === 'benchmarks' && (
                <>
                  <BenchmarkNumberLineSvg
                    fractionA={currentDemoStep.showFractionA ? { num: numA, den: denA } : null}
                    showHalfBenchmark={Boolean(currentDemoStep.showBenchmarkHalf)}
                    showSubdivisionTicks={denA}
                  />
                  {currentDemoStep.showFractionA && (
                    <DualFractionStripsSvg
                      top={{ num: numA, den: denA }}
                      bottom={{ num: 1, den: 2 }}
                      bottomTone="amber"
                      showAlignmentLine={Boolean(currentDemoStep.showResult)}
                    />
                  )}
                  {currentDemoStep.showResult && (
                    <div className="role-amber animate-step-pop rounded-xl border-2 p-3 text-center text-sm font-black sm:text-base">
                      <span className="tabular-nums">
                        {numA}/{denA} {benchmarkSymA} 1/2
                      </span>{' '}
                      · {benchmarkLabel(benchmarkClassA)}
                    </div>
                  )}
                </>
              )}

              {tab === 'compare' && (
                <>
                  <DualFractionStripsSvg
                    top={{ num: numA, den: denA }}
                    bottom={{ num: numB, den: denB }}
                    bottomTone="emerald"
                    showAlignmentLine={Boolean(currentDemoStep.showResult)}
                    commonDen={currentDemoStep.showCommonSplit ? compareSummary.commonDen : undefined}
                  />
                  <BenchmarkNumberLineSvg
                    fractionA={currentDemoStep.showFractionA ? { num: numA, den: denA } : null}
                    fractionB={currentDemoStep.showFractionB ? { num: numB, den: denB } : null}
                    showHalfBenchmark={Boolean(currentDemoStep.showBenchmarkHalf)}
                  />
                  {currentDemoStep.showResult && (
                    <div className="role-emerald animate-step-pop rounded-xl border-2 p-3 text-center text-sm font-black sm:text-base">
                      <span className="tabular-nums">{compareSummary.explanation}</span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Demo Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    playSound('click');
                    setAutoPlay(false);
                    setDemoStep((s) => Math.max(0, s - 1));
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink)] disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoSteps.length - 1}
                  onClick={() => {
                    setAutoPlay(false);
                    if (demoStep < demoSteps.length - 1) {
                      const next = demoStep + 1;
                      setDemoStep(next);
                      playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={autoPlay}
                  onClick={() => {
                    playSound('click');
                    if (demoStep >= demoSteps.length - 1) setDemoStep(0);
                    setAutoPlay((v) => !v);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold ${
                    autoPlay
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-indigo-300 bg-white text-indigo-900'
                  }`}
                >
                  {autoPlay ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                  {autoPlay ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setAutoPlay(false);
                    setDemoStep(0);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink-muted)]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1">
                  {(['slow', 'normal', 'fast'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 text-[11px] font-extrabold capitalize transition ${
                        speed === s ? 'bg-indigo-700 text-white' : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep + 1} / {demoSteps.length}
                </span>
                <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">
                  Keys: ← →
                </span>
              </div>
            </div>
          </div>
        ) : tab === 'equivalent' ? (
          /* TAB 1: EQUIVALENT FRACTIONS (EXPLORE & GUIDED) */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {EQUIV_PRESETS.map((p) => {
                  const active = numA === p.n && denA === p.d && clampedScaleK === p.k;
                  return (
                    <button
                      key={`${p.n}-${p.d}-${p.k}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        updateFractionA(p.n, p.d, p.k);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        active
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {p.n}/{p.d} (×{p.k})
                    </button>
                  );
                })}
              </div>

              {mode === 'guided' && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    const nextIdx = (guidedEquivIdx + 1) % GUIDED_EQUIV_POOL.length;
                    setGuidedEquivIdx(nextIdx);
                    const nextItem = GUIDED_EQUIV_POOL[nextIdx];
                    updateFractionA(nextItem.n, nextItem.d, nextItem.k);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-extrabold text-indigo-900"
                >
                  <Dices className="h-4 w-4" aria-hidden="true" />
                  New Fraction
                </button>
              )}
            </div>

            {mode === 'explore' ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">
                    Top Numerator
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-label="Decrease numerator"
                      onClick={() => updateFractionA(Math.max(0, numA - 1), denA)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-lg font-black"
                    >
                      −
                    </button>
                    <span className="role-indigo tabular-nums inline-flex min-h-[44px] min-w-[56px] items-center justify-center rounded-xl border px-3 text-lg font-black">
                      {numA}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase numerator"
                      onClick={() => updateFractionA(Math.min(denA, numA + 1), denA)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-lg font-black"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">
                    Top Denominator
                  </div>
                  <select
                    aria-label="Select top denominator"
                    value={denA}
                    onChange={(e) => updateFractionA(numA, Number.parseInt(e.target.value, 10))}
                    className="role-indigo tabular-nums min-h-[44px] w-full rounded-xl border-2 px-3 text-base font-black"
                  >
                    {G4_EQUIV_DENOMS.map((d) => (
                      <option key={d} value={d}>
                        {d} parts (1/{d})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-emerald-900">
                    Split / Scale Factor (k)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {availableFactors.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSimplifyDivisor(null);
                          updateFractionA(numA, denA, k);
                        }}
                        className={`tabular-nums min-h-[44px] min-w-[44px] rounded-xl border px-2.5 text-sm font-black transition ${
                          !simplifyDivisor && clampedScaleK === k
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink)] hover:border-emerald-500'
                        }`}
                      >
                        ×{k}
                      </button>
                    ))}
                    {simplifyDivisors.map((g) => (
                      <button
                        key={`div-${g}`}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSimplifyDivisor(g);
                        }}
                        className={`tabular-nums min-h-[44px] min-w-[44px] rounded-xl border px-2.5 text-sm font-black transition ${
                          simplifyDivisor === g
                            ? 'border-amber-700 bg-amber-700 text-white'
                            : 'role-amber hover:brightness-95'
                        }`}
                      >
                        ÷{g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* GUIDED TAB 1 */
              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-3.5 sm:p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-black text-[var(--ink)] sm:text-base">
                    Find the missing numerator:{' '}
                    <span className="tabular-nums text-indigo-800">
                      {numA}/{denA} = ?/{equivBuild.scaled.den}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={guidedEquivSolved}
                      onClick={handleShowEquivStep}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      Show Step
                    </button>
                    <SpeakButton
                      text={`Find the missing numerator so ${numA}/${denA} equals blank over ${equivBuild.scaled.den}.`}
                    />
                  </div>
                </div>

                {guidedEquivHintLevel >= 1 && !guidedEquivSolved && (
                  <div className="role-indigo mb-3 rounded-xl border p-2.5 text-xs font-bold">
                    Step tip: To scale denominator <span className="tabular-nums">{denA}</span> to{' '}
                    <span className="tabular-nums">{equivBuild.scaled.den}</span>, multiply by{' '}
                    <span className="tabular-nums font-black">{clampedScaleK}</span>. Multiply the numerator{' '}
                    <span className="tabular-nums">{numA}</span> by{' '}
                    <span className="tabular-nums font-black">{clampedScaleK}</span> too (or tap parts on the bottom strip)!
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={guidedEquivInput}
                    disabled={guidedEquivSolved}
                    onChange={(e) => {
                      const sanitized = e.target.value.replace(/[^\d]/g, '');
                      setGuidedEquivInput(sanitized);
                      const parsed = Number.parseInt(sanitized, 10);
                      if (Number.isInteger(parsed) && parsed >= 0) {
                        setGuidedEquivShaded(Math.min(equivBuild.scaled.den, parsed));
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCheckGuidedEquiv();
                    }}
                    aria-label="Enter missing numerator"
                    placeholder="?"
                    className="tabular-nums h-11 w-24 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-base font-black text-[var(--ink)]"
                  />
                  <span className="tabular-nums text-base font-black text-[var(--ink-soft)]">
                    / {equivBuild.scaled.den}
                  </span>
                  <button
                    type="button"
                    disabled={guidedEquivSolved || !guidedEquivInput.trim()}
                    onClick={() => handleCheckGuidedEquiv()}
                    className="min-h-[44px] rounded-xl bg-indigo-700 px-4 py-2 text-sm font-black text-white disabled:opacity-45"
                  >
                    Check Equivalent
                  </button>
                </div>

                {guidedEquivFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-3 flex items-center justify-between gap-2 rounded-xl border-2 p-2.5 text-xs font-bold sm:text-sm ${
                      guidedEquivFeedback.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <span>{guidedEquivFeedback.message}</span>
                    <SpeakButton text={guidedEquivFeedback.message} />
                  </div>
                )}
              </div>
            )}

            {/* Dual Strips + Number Line */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-white p-3 sm:p-4">
              {mode === 'explore' ? (
                <>
                  <div className="role-emerald flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 text-xs font-bold sm:text-sm">
                    <span className="tabular-nums font-black">
                      {simplifyDivisor
                        ? `${numA}/${denA} = (${numA} ÷ ${simplifyDivisor})/(${denA} ÷ ${simplifyDivisor}) = ${activeBottomFraction.num}/${activeBottomFraction.den}`
                        : equivBuild.equationLabel}
                    </span>
                    <span className="text-xs font-extrabold">Tap top strip parts to adjust numerator</span>
                  </div>
                  <DualFractionStripsSvg
                    top={{ num: numA, den: denA }}
                    bottom={activeBottomFraction}
                    bottomTone={simplifyDivisor ? 'amber' : 'emerald'}
                    onTopPartClick={(idx) => {
                      playSound('click');
                      const nextN = idx + 1 === numA ? idx : idx + 1;
                      updateFractionA(nextN, denA);
                    }}
                  />
                  <BenchmarkNumberLineSvg
                    fractionA={{ num: numA, den: denA }}
                    fractionB={activeBottomFraction}
                    showHalfBenchmark
                    showSubdivisionTicks={denA}
                  />
                </>
              ) : (
                <>
                  <div className="text-xs font-bold text-[var(--ink-soft)]">
                    Tap pieces on the bottom strip to shade up to your answer, or type above!
                  </div>
                  <DualFractionStripsSvg
                    top={{ num: numA, den: denA }}
                    bottom={{ num: guidedEquivShaded, den: equivBuild.scaled.den }}
                    bottomLabel={
                      guidedEquivSolved
                        ? `${equivBuild.scaled.num}/${equivBuild.scaled.den}`
                        : `${guidedEquivShaded}/${equivBuild.scaled.den}`
                    }
                    bottomTone="emerald"
                    bottomUnshadedHint={!guidedEquivSolved}
                    onBottomPartClick={
                      guidedEquivSolved
                        ? undefined
                        : (idx) => {
                            playSound('click');
                            const nextShaded = idx + 1 === guidedEquivShaded ? idx : idx + 1;
                            setGuidedEquivShaded(nextShaded);
                            setGuidedEquivInput(String(nextShaded));
                          }
                    }
                  />
                  <BenchmarkNumberLineSvg
                    fractionA={{ num: numA, den: denA }}
                    fractionB={
                      guidedEquivSolved
                        ? { num: equivBuild.scaled.num, den: equivBuild.scaled.den }
                        : null
                    }
                    showHalfBenchmark
                  />
                </>
              )}
            </div>
          </div>
        ) : tab === 'benchmarks' ? (
          /* TAB 2: BENCHMARKS (0, 1/2, 1) */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {BENCHMARK_PRESETS.map((p) => {
                  const active = numA === p.n && denA === p.d;
                  return (
                    <button
                      key={`${p.n}-${p.d}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        updateFractionA(p.n, p.d);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        active
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {p.n}/{p.d}
                    </button>
                  );
                })}
              </div>

              {mode === 'guided' && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    const nextIdx = (guidedBenchIdx + 1) % GUIDED_BENCHMARK_POOL.length;
                    setGuidedBenchIdx(nextIdx);
                    const nextItem = GUIDED_BENCHMARK_POOL[nextIdx];
                    updateFractionA(nextItem.n, nextItem.d);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-extrabold text-indigo-900"
                >
                  <Dices className="h-4 w-4" aria-hidden="true" />
                  Next Fraction
                </button>
              )}
            </div>

            {mode === 'explore' ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">
                    Numerator (Shaded Parts)
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-label="Decrease numerator"
                      onClick={() => updateFractionA(Math.max(0, numA - 1), denA)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-lg font-black"
                    >
                      −
                    </button>
                    <span className="role-indigo tabular-nums inline-flex min-h-[44px] min-w-[64px] items-center justify-center rounded-xl border px-3 text-lg font-black">
                      {numA} / {denA}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase numerator"
                      onClick={() => updateFractionA(Math.min(denA, numA + 1), denA)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-lg font-black"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">
                    Denominator (Parts in 1 Whole)
                  </div>
                  <select
                    aria-label="Select denominator"
                    value={denA}
                    onChange={(e) => updateFractionA(numA, Number.parseInt(e.target.value, 10))}
                    className="role-indigo tabular-nums min-h-[44px] w-full rounded-xl border-2 px-3 text-base font-black"
                  >
                    {G4_EQUIV_DENOMS.map((d) => (
                      <option key={d} value={d}>
                        {d} parts (1/{d})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              /* GUIDED TAB 2 */
              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-3.5 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-black text-[var(--ink)] sm:text-lg">
                    Compare FIRST: Where does <span className="tabular-nums text-indigo-800">{numA}/{denA}</span> land against{' '}
                    <span className="tabular-nums text-amber-800">1/2</span>?
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedBenchHintShown(true);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1 text-xs font-extrabold text-indigo-900"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      Show Step
                    </button>
                    <SpeakButton text={`Predict whether ${numA}/${denA} is less than, equal to, or greater than one half.`} />
                  </div>
                </div>

                {guidedBenchHintShown && (
                  <div className="role-indigo mb-3 rounded-xl border p-2.5 text-xs font-bold">
                    Halfway check: Double the numerator (<span className="tabular-nums font-black">2 × {numA} = {2 * numA}</span>) and compare to the denominator (<span className="tabular-nums font-black">{denA}</span>)!
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { sym: '<', label: `Less than 1/2 (< 1/2)` },
                      { sym: '=', label: `Equal to 1/2 (= 1/2)` },
                      { sym: '>', label: `Greater than 1/2 (> 1/2)` },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.sym}
                      type="button"
                      onClick={() => handleGuidedBenchChoice(btn.sym)}
                      className={`role-indigo min-h-[48px] rounded-2xl border-2 px-4 py-2.5 text-sm font-black transition hover:brightness-95 ${
                        guidedBenchGuess === btn.sym ? 'ring-2 ring-indigo-700' : ''
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                {guidedBenchFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-3 flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-xs font-bold sm:text-sm ${
                      guidedBenchFeedback.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <span>{guidedBenchFeedback.message}</span>
                    <SpeakButton text={guidedBenchFeedback.message} />
                  </div>
                )}
              </div>
            )}

            {/* Visual Stage */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-white p-3 sm:p-4">
              {mode === 'explore' || guidedBenchGuess !== null ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="role-amber rounded-full border px-3 py-1 text-xs font-black">
                      <span className="tabular-nums">{numA}/{denA}</span> · {benchmarkLabel(benchmarkClassA)}
                    </span>
                    <span className="tabular-nums text-xs font-bold text-[var(--ink-soft)]">
                      2 × {numA} = {2 * numA} {benchmarkSymA} {denA}
                    </span>
                  </div>
                  <BenchmarkNumberLineSvg
                    fractionA={{ num: numA, den: denA }}
                    showHalfBenchmark
                    showSubdivisionTicks={denA}
                  />
                  <DualFractionStripsSvg
                    top={{ num: numA, den: denA }}
                    bottom={{ num: 1, den: 2 }}
                    bottomTone="amber"
                  />
                </>
              ) : (
                <div className="space-y-3">
                  <BenchmarkNumberLineSvg
                    fractionA={null}
                    showHalfBenchmark
                    showSubdivisionTicks={denA}
                    pendingSlotA={`? · ${numA}/${denA}`}
                  />
                  <div className="rounded-xl border border-dashed border-indigo-300 bg-[var(--surface-strip)]/60 p-4 text-center text-xs font-bold text-[var(--ink-muted)] sm:text-sm">
                    Predict whether <span className="tabular-nums font-black text-indigo-800">{numA}/{denA}</span> is less than, equal to, or greater than{' '}
                    <span className="tabular-nums font-black text-amber-800">1/2</span> to plot it on the line!
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TAB 3: COMPARE TWO FRACTIONS (EXPLORE & GUIDED) */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {COMPARE_PRESETS.map((p) => {
                  const active = numA === p.n1 && denA === p.d1 && numB === p.n2 && denB === p.d2;
                  return (
                    <button
                      key={`${p.n1}-${p.d1}-${p.n2}-${p.d2}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        updateFractionA(p.n1, p.d1);
                        updateFractionB(p.n2, p.d2);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        active
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {p.n1}/{p.d1} vs {p.n2}/{p.d2}
                    </button>
                  );
                })}
              </div>

              {mode === 'guided' && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    const nextIdx = (guidedCompareIdx + 1) % GUIDED_COMPARE_POOL.length;
                    setGuidedCompareIdx(nextIdx);
                    const nextItem = GUIDED_COMPARE_POOL[nextIdx];
                    updateFractionA(nextItem.n1, nextItem.d1);
                    updateFractionB(nextItem.n2, nextItem.d2);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-extrabold text-indigo-900"
                >
                  <Dices className="h-4 w-4" aria-hidden="true" />
                  New Pair
                </button>
              )}
            </div>

            {mode === 'explore' ? (
              <div className="grid gap-3 md:grid-cols-2">
                {/* Fraction A controls */}
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">
                    Fraction A (Indigo): <span className="tabular-nums">{numA}/{denA}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease Fraction A numerator"
                        onClick={() => updateFractionA(Math.max(0, numA - 1), denA)}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white font-black"
                      >
                        −
                      </button>
                      <span className="role-indigo tabular-nums flex min-h-[44px] flex-1 items-center justify-center rounded-xl border text-sm font-black">
                        Num: {numA}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase Fraction A numerator"
                        onClick={() => updateFractionA(Math.min(denA, numA + 1), denA)}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white font-black"
                      >
                        +
                      </button>
                    </div>
                    <select
                      aria-label="Select Fraction A denominator"
                      value={denA}
                      onChange={(e) => updateFractionA(numA, Number.parseInt(e.target.value, 10))}
                      className="role-indigo tabular-nums min-h-[44px] rounded-xl border-2 px-2.5 text-sm font-black"
                    >
                      {G4_EQUIV_DENOMS.map((d) => (
                        <option key={d} value={d}>
                          Den: {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Fraction B controls */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-emerald-900">
                    Fraction B (Emerald): <span className="tabular-nums">{numB}/{denB}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease Fraction B numerator"
                        onClick={() => updateFractionB(Math.max(0, numB - 1), denB)}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white font-black"
                      >
                        −
                      </button>
                      <span className="role-emerald tabular-nums flex min-h-[44px] flex-1 items-center justify-center rounded-xl border text-sm font-black">
                        Num: {numB}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase Fraction B numerator"
                        onClick={() => updateFractionB(Math.min(denB, numB + 1), denB)}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white font-black"
                      >
                        +
                      </button>
                    </div>
                    <select
                      aria-label="Select Fraction B denominator"
                      value={denB}
                      onChange={(e) => updateFractionB(numB, Number.parseInt(e.target.value, 10))}
                      className="role-emerald tabular-nums min-h-[44px] rounded-xl border-2 px-2.5 text-sm font-black"
                    >
                      {G4_EQUIV_DENOMS.map((d) => (
                        <option key={d} value={d}>
                          Den: {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              /* GUIDED TAB 3 */
              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-3.5 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="tabular-nums text-base font-black text-[var(--ink)] sm:text-lg">
                    Compare: <span className="text-indigo-800">{numA}/{denA}</span> [ ? ]{' '}
                    <span className="text-emerald-800">{numB}/{denB}</span>
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedCompareHintStep((s) => Math.min(2, s + 1));
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1 text-xs font-extrabold text-indigo-900"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      Show Step
                    </button>
                    <SpeakButton text={`Compare ${numA}/${denA} and ${numB}/${denB}.`} />
                  </div>
                </div>

                {guidedCompareHintStep >= 1 && (
                  <div className="role-indigo mb-3 rounded-xl border p-2.5 text-xs font-bold">
                    {compareSummary.benchmarkHint}
                    {guidedCompareHintStep >= 2 && (
                      <div className="tabular-nums mt-1 font-black">
                        Common denominator {compareSummary.commonDen}: {numA}/{denA} = {compareSummary.scaledANum}/{compareSummary.commonDen} and{' '}
                        {numB}/{denB} = {compareSummary.scaledBNum}/{compareSummary.commonDen}.
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2.5 sm:max-w-md">
                  {(['<', '=', '>'] as const).map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => handleGuidedCompareChoice(sym)}
                      aria-label={sym === '<' ? 'Less than' : sym === '=' ? 'Equal to' : 'Greater than'}
                      className={`role-indigo min-h-[48px] rounded-2xl border-2 px-4 py-2.5 text-xl font-black transition hover:brightness-95 ${
                        guidedCompareGuess === sym ? 'ring-2 ring-indigo-700' : ''
                      }`}
                    >
                      {sym}
                    </button>
                  ))}
                </div>

                {guidedCompareFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-3 flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-xs font-bold sm:text-sm ${
                      guidedCompareFeedback.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <span>{guidedCompareFeedback.message}</span>
                    <SpeakButton text={guidedCompareFeedback.message} />
                  </div>
                )}
              </div>
            )}

            {/* Comparison Visual Stage */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-white p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="tabular-nums text-sm font-black text-[var(--ink)]">
                  {mode === 'explore' ? (
                    <span>
                      {numA}/{denA} <span className="text-indigo-700">{compareSummary.symbol}</span> {numB}/{denB}
                    </span>
                  ) : (
                    <span>
                      Visual Strips &amp; 0–1 Benchmark Line
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-pressed={showCommonSplit}
                  onClick={() => {
                    playSound('click');
                    setShowCommonSplit((v) => !v);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    showCommonSplit
                      ? 'border-indigo-700 bg-indigo-700 text-white'
                      : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink)]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Common Denominator ({compareSummary.commonDen})
                </button>
              </div>

              {mode === 'explore' || guidedCompareGuess !== null ? (
                <>
                  <DualFractionStripsSvg
                    top={{ num: numA, den: denA }}
                    bottom={{ num: numB, den: denB }}
                    bottomTone="emerald"
                    commonDen={
                      showCommonSplit || guidedCompareHintStep >= 2 ? compareSummary.commonDen : undefined
                    }
                  />

                  <BenchmarkNumberLineSvg
                    fractionA={{ num: numA, den: denA }}
                    fractionB={{ num: numB, den: denB }}
                    showHalfBenchmark
                  />
                </>
              ) : (
                <div className="space-y-3">
                  <BenchmarkNumberLineSvg
                    fractionA={null}
                    fractionB={null}
                    showHalfBenchmark
                    pendingSlotA={`? · ${numA}/${denA}`}
                    pendingSlotB={`? · ${numB}/${denB}`}
                  />
                  <div className="rounded-xl border border-dashed border-indigo-300 bg-[var(--surface-strip)]/60 p-4 text-center text-xs font-bold text-[var(--ink-muted)] sm:text-sm">
                    Choose <span className="font-black text-indigo-800">&lt;</span>,{' '}
                    <span className="font-black text-indigo-800">=</span>, or{' '}
                    <span className="font-black text-indigo-800">&gt;</span> above to reveal the aligned comparison strips for{' '}
                    <span className="tabular-nums font-black text-indigo-800">{numA}/{denA}</span> and{' '}
                    <span className="tabular-nums font-black text-emerald-800">{numB}/{denB}</span>!
                  </div>
                </div>
              )}

              {mode === 'explore' && (
                <div className="role-slate rounded-xl border p-2.5 text-xs font-bold sm:text-sm">
                  <span className="tabular-nums font-black">{compareSummary.explanation}</span>{' '}
                  <span className="text-[var(--ink-muted)]">{compareSummary.benchmarkHint}</span>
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
