import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
  Lightbulb,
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
import { DEMO_SPEED_MS, type DemoSpeed } from '../../hooks/useStudioShell.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { buildPowersOfTenWorksheet } from './worksheet.ts';
import {
  ALL_METRIC_UNITS,
  buildMetricSteps,
  buildPowerShiftSteps,
  exactNumericStringsEqual,
  generateRandomMetricProblem,
  generateRandomPowerShift,
  getMetricStepFeedback,
  getPowerOfTenInfo,
  getPowerStepFeedback,
  getValidMetricTargets,
  METRIC_PRESETS,
  POWER_SHIFT_PRESETS,
  shiftByPowerOfTen,
  solveCustomMetricConversion,
  type MetricConversionPreset,
} from '../../math/powersOfTen.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { ExponentShiftBoard, type ExponentBoardPart } from './components/ExponentShiftBoard.tsx';
import { MetricLadderSvg, type MetricLadderPart } from './components/MetricLadderSvg.tsx';
import { PowersChartHelper } from './components/PowersChartHelper.tsx';

type SubTab = 'exponents' | 'metric';

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Base / Value', swatchClass: 'role-slate' },
  { label: '×10ⁿ (Left)', swatchClass: 'role-amber' },
  { label: '÷10ⁿ (Right)', swatchClass: 'role-indigo' },
  { label: 'Result', swatchClass: 'role-emerald' },
];

const METRIC_FACTOR_EXPS = [1, 2, 3, 4, 5] as const;

interface PowersOfTenStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): SubTab {
  return raw === 'metric' ? 'metric' : 'exponents';
}

function parseInitialExponentProblem(params: Record<string, string>): {
  input: string;
  op: 'mul' | 'div';
  exp: number;
} {
  const op: 'mul' | 'div' = params.op === 'div' ? 'div' : 'mul';
  const parsedExp = Number.parseInt(params.exp ?? '', 10);
  const exp = parsedExp >= 1 && parsedExp <= 4 ? parsedExp : 2;
  if (params.v) {
    const res = shiftByPowerOfTen(params.v, op, exp);
    if (res.valid) {
      return { input: res.input, op, exp };
    }
  }
  return { input: '4.75', op, exp };
}

function parseInitialMetricProblem(params: Record<string, string>): MetricConversionPreset {
  if (params.mv && params.from && params.to) {
    const res = solveCustomMetricConversion(params.mv, params.from, params.to);
    if (res.valid && res.preset) {
      return res.preset;
    }
  }
  return METRIC_PRESETS[0];
}

export function PowersOfTenStudio({ params, updateParams }: PowersOfTenStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } =
    useWorksheetPrint(buildPowersOfTenWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<SubTab>(() => parseTab(params.tab));
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Exponents tab state
  const initialExpProb = useMemo(() => parseInitialExponentProblem(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [numDraft, setNumDraft] = useState(initialExpProb.input);
  const [numVal, setNumVal] = useState(initialExpProb.input);
  const [numDraftErr, setNumDraftErr] = useState<string | null>(null);
  const [op, setOp] = useState<'mul' | 'div'>(initialExpProb.op);
  const [exp, setExp] = useState(initialExpProb.exp);

  const numValRef = useRef(numVal);
  numValRef.current = numVal;
  const opRef = useRef(op);
  opRef.current = op;
  const expRef = useRef(exp);
  expRef.current = exp;

  // Metric tab state
  const initialMetric = useMemo(() => parseInitialMetricProblem(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [metricPreset, setMetricPreset] = useState<MetricConversionPreset>(initialMetric);
  const [metricDraftVal, setMetricDraftVal] = useState(initialMetric.value);
  const [metricFromUnit, setMetricFromUnit] = useState(initialMetric.fromUnit);
  const [metricToUnit, setMetricToUnit] = useState(initialMetric.toUnit);
  const [metricDraftErr, setMetricDraftErr] = useState<string | null>(null);

  const metricPresetRef = useRef(metricPreset);
  metricPresetRef.current = metricPreset;

  const validMetricTargets = useMemo(() => getValidMetricTargets(metricFromUnit), [metricFromUnit]);

  const shiftSol = useMemo(() => shiftByPowerOfTen(numVal, op, exp), [numVal, op, exp]);
  const expInfo = useMemo(() => getPowerOfTenInfo(exp), [exp]);
  const metricExpInfo = useMemo(() => getPowerOfTenInfo(metricPreset.exponent), [metricPreset.exponent]);

  const powerSteps = useMemo(() => buildPowerShiftSteps(shiftSol), [shiftSol]);
  const metricSteps = useMemo(() => buildMetricSteps(metricPreset), [metricPreset]);

  // Explore reveal & helper state
  const [exploreExpVis, setExploreExpVis] = useState<{ expanded: boolean; shift: boolean; result: boolean }>({
    expanded: true,
    shift: true,
    result: true,
  });
  const [exploreMetricVis, setExploreMetricVis] = useState<{ factor: boolean; result: boolean }>({
    factor: true,
    result: true,
  });
  const [showHelper, setShowHelper] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [spotlightKey, setSpotlightKey] = useState<string | null>(null);

  // Demo (0..3 steps with Auto-Play & Slow/Normal/Fast speed)
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [speed, setSpeed] = useState<DemoSpeed>('normal');

  // Guided multi-step state
  const [guidedStepIdx, setGuidedStepIdx] = useState(0);
  const [ansInput, setAnsInput] = useState('');
  const [guidedDirection, setGuidedDirection] = useState<'left' | 'right' | null>(null);
  const [guidedMetricOp, setGuidedMetricOp] = useState<'mul' | 'div' | null>(null);
  const [guidedMetricExp, setGuidedMetricExp] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const ansInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint multi-step state (in-memory stats only)
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintStepIdx, setSprintStepIdx] = useState(0);
  const [sprintMetricOp, setSprintMetricOp] = useState<'mul' | 'div' | null>(null);
  const [sprintMetricExp, setSprintMetricExp] = useState<number | null>(null);
  const [sprintPeek, setSprintPeek] = useState(false);

  const resetProgress = useCallback(() => {
    setGuidedStepIdx(0);
    setAnsInput('');
    setGuidedDirection(null);
    setGuidedMetricOp(null);
    setGuidedMetricExp(null);
    setSprintStepIdx(0);
    setSprintMetricOp(null);
    setSprintMetricExp(null);
    setFeedback(null);
    setSolved(false);
    setSpotlightKey(null);
  }, []);

  // Dedicated params.tab sync (never calls updateParams or playSound)
  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStep(0);
    resetProgress();
  }, [params.tab, resetProgress]);

  // Mount-once initialization check: ensure bare URLs populate active problem params for Copy Link
  const didInitSyncRef = useRef(false);
  useEffect(() => {
    if (didInitSyncRef.current) return;
    didInitSyncRef.current = true;
    if (tabRef.current === 'exponents') {
      const hasExpParams = Boolean(
        params.mode && params.tab === 'exponents' && params.v && params.op && params.exp
      );
      if (!hasExpParams) {
        updateParams({
          mode: modeRef.current,
          tab: 'exponents',
          v: numValRef.current,
          op: opRef.current,
          exp: String(expRef.current),
          mv: undefined,
          from: undefined,
          to: undefined,
        });
      }
    } else {
      const hasMetricParams = Boolean(
        params.mode && params.tab === 'metric' && params.mv && params.from && params.to
      );
      if (!hasMetricParams) {
        updateParams({
          mode: modeRef.current,
          tab: 'metric',
          mv: metricPresetRef.current.value,
          from: metricPresetRef.current.fromUnit,
          to: metricPresetRef.current.toUnit,
          v: undefined,
          op: undefined,
          exp: undefined,
        });
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // External hashchange / Back-Forward synchronization (never calls updateParams)
  useEffect(() => {
    const incomingMode = parseMode(params.mode);
    if (incomingMode !== modeRef.current) {
      setMode(incomingMode);
      setDemoPlaying(false);
      setDemoStep(0);
      resetProgress();
    }

    const incomingTab = parseTab(params.tab);
    if (
      incomingTab === 'exponents' &&
      (params.v !== undefined || params.op !== undefined || params.exp !== undefined)
    ) {
      const nextOp: 'mul' | 'div' =
        params.op === 'div' ? 'div' : params.op === 'mul' ? 'mul' : opRef.current;
      const parsedExp = Number.parseInt(params.exp ?? '', 10);
      const nextExp = parsedExp >= 1 && parsedExp <= 4 ? parsedExp : expRef.current;
      const shifted = params.v !== undefined ? shiftByPowerOfTen(params.v, nextOp, nextExp) : null;
      const nextV = shifted && shifted.valid ? shifted.input : numValRef.current;

      const vDiff = !exactNumericStringsEqual(nextV, numValRef.current);
      const opDiff = nextOp !== opRef.current;
      const expDiff = nextExp !== expRef.current;
      if (vDiff || opDiff || expDiff) {
        setNumVal(nextV);
        setNumDraft(nextV);
        setNumDraftErr(null);
        setOp(nextOp);
        setExp(nextExp);
        setDemoPlaying(false);
        setDemoStep(0);
        resetProgress();
      }
    } else if (incomingTab === 'metric' && params.mv && params.from && params.to) {
      const custom = solveCustomMetricConversion(params.mv, params.from, params.to);
      if (custom.valid && custom.preset) {
        const cur = metricPresetRef.current;
        const same =
          custom.preset.fromUnit === cur.fromUnit &&
          custom.preset.toUnit === cur.toUnit &&
          exactNumericStringsEqual(custom.preset.value, cur.value);
        if (!same) {
          setMetricPreset(custom.preset);
          setMetricDraftVal(custom.preset.value);
          setMetricFromUnit(custom.preset.fromUnit);
          setMetricToUnit(custom.preset.toUnit);
          setMetricDraftErr(null);
          setDemoPlaying(false);
          setDemoStep(0);
          resetProgress();
        }
      }
    }
  }, [params, resetProgress]);

  const applyExponentProblem = useCallback(
    (nextInput: string, nextOp: 'mul' | 'div', nextExp: number) => {
      setNumVal(nextInput);
      setNumDraft(nextInput);
      setNumDraftErr(null);
      setOp(nextOp);
      setExp(nextExp);
      setDemoPlaying(false);
      setDemoStep(0);
      resetProgress();
      updateParams({
        tab: 'exponents',
        v: nextInput,
        op: nextOp,
        exp: String(nextExp),
        mv: undefined,
        from: undefined,
        to: undefined,
      });
    },
    [resetProgress, updateParams]
  );

  const applyMetricProblem = useCallback(
    (preset: MetricConversionPreset) => {
      setMetricPreset(preset);
      setMetricDraftVal(preset.value);
      setMetricFromUnit(preset.fromUnit);
      setMetricToUnit(preset.toUnit);
      setMetricDraftErr(null);
      setDemoPlaying(false);
      setDemoStep(0);
      resetProgress();
      updateParams({
        tab: 'metric',
        mv: preset.value,
        from: preset.fromUnit,
        to: preset.toUnit,
        v: undefined,
        op: undefined,
        exp: undefined,
      });
    },
    [resetProgress, updateParams]
  );

  const applyCustomNum = () => {
    const res = shiftByPowerOfTen(numDraft, op, exp);
    if (!res.valid) {
      playSound('nudge');
      setNumDraftErr(res.error ?? 'Enter a valid non-negative number or decimal.');
      return;
    }
    playSound('click');
    applyExponentProblem(res.input, op, exp);
  };

  const applyCustomMetric = () => {
    const res = solveCustomMetricConversion(metricDraftVal, metricFromUnit, metricToUnit);
    if (!res.valid || !res.preset) {
      playSound('nudge');
      setMetricDraftErr(res.error ?? 'Enter a valid positive measurement.');
      return;
    }
    playSound('click');
    applyMetricProblem(res.preset);
  };

  // StrictMode-safe Demo Auto-Play timer (playSound outside state updater)
  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= 3) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      const next = Math.min(3, demoStep + 1);
      setDemoStep(next);
      playSound(next >= 3 ? 'complete' : 'step');
    }, DEMO_SPEED_MS[speed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, speed, playSound]);

  // Demo keyboard navigation
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        const next = Math.min(3, demoStep + 1);
        if (next !== demoStep) {
          setDemoStep(next);
          playSound(next >= 3 ? 'complete' : 'step');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        const prev = Math.max(0, demoStep - 1);
        if (prev !== demoStep) {
          setDemoStep(prev);
          playSound('click');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStep, playSound]);

  // Guided step check
  const activeGuidedPowerStep =
    mode === 'guided' && tab === 'exponents' && guidedStepIdx < powerSteps.length
      ? powerSteps[guidedStepIdx]
      : null;
  const activeGuidedMetricStep =
    mode === 'guided' && tab === 'metric' && guidedStepIdx < metricSteps.length
      ? metricSteps[guidedStepIdx]
      : null;

  const handleGuidedCheck = useCallback(() => {
    if (solved) return;
    if (tab === 'exponents' && activeGuidedPowerStep) {
      if (activeGuidedPowerStep.phase === 'powerValue') {
        if (!ansInput.trim()) {
          playSound('nudge');
          setFeedback({
            kind: 'err',
            text: 'Enter the value of the power of 10 or tap a row in the Powers of 10 Chart.',
          });
          return;
        }
        const ok = exactNumericStringsEqual(ansInput, activeGuidedPowerStep.expectedValue);
        if (ok) {
          playSound('correct');
          setFeedback({ kind: 'ok', text: activeGuidedPowerStep.narration });
          setGuidedStepIdx((p) => p + 1);
          setAnsInput('');
        } else {
          playSound('nudge');
          setFeedback({
            kind: 'err',
            text: getPowerStepFeedback(activeGuidedPowerStep, shiftSol, ansInput),
          });
        }
        return;
      }

      if (activeGuidedPowerStep.phase === 'direction') {
        if (!guidedDirection) {
          playSound('nudge');
          setFeedback({
            kind: 'err',
            text: 'Choose Shift LEFT (×) or Shift RIGHT (÷) first.',
          });
          return;
        }
        const ok = guidedDirection === activeGuidedPowerStep.expectedDirection;
        if (ok) {
          playSound('correct');
          setFeedback({ kind: 'ok', text: activeGuidedPowerStep.narration });
          setGuidedStepIdx((p) => p + 1);
          setGuidedDirection(null);
          window.setTimeout(() => ansInputRef.current?.focus(), 40);
        } else {
          playSound('nudge');
          setFeedback({
            kind: 'err',
            text: getPowerStepFeedback(activeGuidedPowerStep, shiftSol, guidedDirection),
          });
        }
        return;
      }

      if (activeGuidedPowerStep.phase === 'result') {
        if (!ansInput.trim()) {
          playSound('nudge');
          setFeedback({ kind: 'err', text: 'Enter the final shifted number first.' });
          return;
        }
        const ok = exactNumericStringsEqual(ansInput, activeGuidedPowerStep.expectedValue);
        if (ok) {
          playSound('complete');
          setFeedback({ kind: 'ok', text: shiftSol.narration });
          setGuidedStepIdx(powerSteps.length);
          setSolved(true);
        } else {
          playSound('nudge');
          setFeedback({
            kind: 'err',
            text: getPowerStepFeedback(activeGuidedPowerStep, shiftSol, ansInput),
          });
        }
        return;
      }
    }

    if (tab === 'metric' && activeGuidedMetricStep) {
      if (activeGuidedMetricStep.phase === 'factor') {
        if (!guidedMetricOp || !guidedMetricExp) {
          playSound('nudge');
          setFeedback({
            kind: 'err',
            text: 'Pick × or ÷ and a power of 10 (or tap a Metric Chart rule) first.',
          });
          return;
        }
        const key = `${guidedMetricOp}-${guidedMetricExp}`;
        const ok = key === activeGuidedMetricStep.expectedFactorKey;
        if (ok) {
          playSound('correct');
          setFeedback({ kind: 'ok', text: activeGuidedMetricStep.narration });
          setGuidedStepIdx((p) => p + 1);
          setGuidedMetricOp(null);
          setGuidedMetricExp(null);
          window.setTimeout(() => ansInputRef.current?.focus(), 40);
        } else {
          playSound('nudge');
          setFeedback({
            kind: 'err',
            text: getMetricStepFeedback(activeGuidedMetricStep, metricPreset, key),
          });
        }
        return;
      }

      if (activeGuidedMetricStep.phase === 'result') {
        if (!ansInput.trim()) {
          playSound('nudge');
          setFeedback({ kind: 'err', text: 'Enter the converted measurement first.' });
          return;
        }
        const ok = exactNumericStringsEqual(ansInput, activeGuidedMetricStep.expectedValue);
        if (ok) {
          playSound('complete');
          setFeedback({ kind: 'ok', text: metricPreset.explanation });
          setGuidedStepIdx(metricSteps.length);
          setSolved(true);
        } else {
          playSound('nudge');
          setFeedback({
            kind: 'err',
            text: getMetricStepFeedback(activeGuidedMetricStep, metricPreset, ansInput),
          });
        }
      }
    }
  }, [
    solved,
    tab,
    activeGuidedPowerStep,
    activeGuidedMetricStep,
    ansInput,
    guidedDirection,
    guidedMetricOp,
    guidedMetricExp,
    shiftSol,
    metricPreset,
    powerSteps.length,
    metricSteps.length,
    playSound,
  ]);

  const handleGuidedShowStep = () => {
    if (solved) return;
    if (tab === 'exponents' && activeGuidedPowerStep) {
      const nextIdx = guidedStepIdx + 1;
      const completes = nextIdx >= powerSteps.length;
      playSound(completes ? 'complete' : 'step');
      setFeedback({ kind: 'info', text: activeGuidedPowerStep.narration });
      setGuidedStepIdx(nextIdx);
      setAnsInput('');
      setGuidedDirection(null);
      if (completes) setSolved(true);
    } else if (tab === 'metric' && activeGuidedMetricStep) {
      const nextIdx = guidedStepIdx + 1;
      const completes = nextIdx >= metricSteps.length;
      playSound(completes ? 'complete' : 'step');
      setFeedback({ kind: 'info', text: activeGuidedMetricStep.narration });
      setGuidedStepIdx(nextIdx);
      setAnsInput('');
      setGuidedMetricOp(null);
      setGuidedMetricExp(null);
      if (completes) setSolved(true);
    }
  };

  // Sprint multi-step check
  const handleSprintPickDirection = (dir: 'left' | 'right') => {
    if (mode !== 'sprint' || tab !== 'exponents' || sprintStepIdx !== 0 || solved) return;
    const expectedDir: 'left' | 'right' = shiftSol.op === 'mul' ? 'left' : 'right';
    if (dir === expectedDir) {
      playSound('correct');
      setSprintStats((p) => ({
        ...p,
        score: p.score + 10,
        attempts: p.attempts + 1,
        correct: p.correct + 1,
      }));
      setSprintStepIdx(1);
      setFeedback({
        kind: 'info',
        text: `Right! ${shiftSol.directionLabel}. Now enter the final number!`,
      });
      window.setTimeout(() => ansInputRef.current?.focus(), 40);
    } else {
      playSound('nudge');
      setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      setFeedback({
        kind: 'err',
        text: getPowerStepFeedback(powerSteps[1], shiftSol, dir),
      });
    }
  };

  const handleSprintCheckMetricFactor = useCallback(() => {
    if (mode !== 'sprint' || tab !== 'metric' || sprintStepIdx !== 0 || solved) return;
    if (!sprintMetricOp || !sprintMetricExp) {
      playSound('nudge');
      setFeedback({ kind: 'err', text: 'Pick × or ÷ and a power of 10 first.' });
      return;
    }
    const key = `${sprintMetricOp}-${sprintMetricExp}`;
    if (key === metricSteps[0].expectedFactorKey) {
      playSound('correct');
      setSprintStats((p) => ({
        ...p,
        score: p.score + 10,
        attempts: p.attempts + 1,
        correct: p.correct + 1,
      }));
      setSprintStepIdx(1);
      setFeedback({
        kind: 'info',
        text: `Exact factor (${sprintMetricOp === 'mul' ? '×' : '÷'} ${getPowerOfTenInfo(sprintMetricExp).symbol})! Now enter the converted ${metricPreset.toUnit} value.`,
      });
      window.setTimeout(() => ansInputRef.current?.focus(), 40);
    } else {
      playSound('nudge');
      setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      setFeedback({
        kind: 'err',
        text: getMetricStepFeedback(metricSteps[0], metricPreset, key),
      });
    }
  }, [mode, tab, sprintStepIdx, solved, sprintMetricOp, sprintMetricExp, metricSteps, metricPreset, playSound]);

  const handleSprintCheckResult = useCallback(() => {
    if (mode !== 'sprint' || sprintStepIdx !== 1 || solved || !ansInput.trim()) return;
    if (tab === 'exponents') {
      const ok = exactNumericStringsEqual(ansInput, shiftSol.result);
      playSound(ok ? 'complete' : 'nudge');
      setFeedback({
        kind: ok ? 'ok' : 'err',
        text: ok ? shiftSol.narration : getPowerStepFeedback(powerSteps[2], shiftSol, ansInput),
      });
      if (ok) {
        setSolved(true);
        setSprintStats((p) => ({
          score: p.score + 25,
          streak: p.streak + 1,
          attempts: p.attempts + 1,
          correct: p.correct + 1,
          solved: p.solved + 1,
        }));
      } else {
        setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      }
    } else {
      const ok = exactNumericStringsEqual(ansInput, metricPreset.result);
      playSound(ok ? 'complete' : 'nudge');
      setFeedback({
        kind: ok ? 'ok' : 'err',
        text: ok ? metricPreset.explanation : getMetricStepFeedback(metricSteps[1], metricPreset, ansInput),
      });
      if (ok) {
        setSolved(true);
        setSprintStats((p) => ({
          score: p.score + 25,
          streak: p.streak + 1,
          attempts: p.attempts + 1,
          correct: p.correct + 1,
          solved: p.solved + 1,
        }));
      } else {
        setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      }
    }
  }, [mode, sprintStepIdx, solved, ansInput, tab, shiftSol, powerSteps, metricPreset, metricSteps, playSound]);

  const nextProblem = () => {
    playSound('click');
    if (tab === 'exponents') {
      const p = generateRandomPowerShift(`${numVal}-${op}-${exp}`);
      applyExponentProblem(p.input, p.op, p.exp);
    } else {
      const next = generateRandomMetricProblem(metricPreset.id);
      applyMetricProblem(next);
    }
  };

  // Wire global On-Screen Keypad to active text input
  const keypadActive =
    !solved &&
    ((mode === 'guided' &&
      ((tab === 'exponents' &&
        (activeGuidedPowerStep?.phase === 'powerValue' || activeGuidedPowerStep?.phase === 'result')) ||
        (tab === 'metric' && activeGuidedMetricStep?.phase === 'result'))) ||
      (mode === 'sprint' && sprintStepIdx === 1));

  const submitActiveText = useCallback(() => {
    if (mode === 'guided') handleGuidedCheck();
    else if (mode === 'sprint') handleSprintCheckResult();
  }, [mode, handleGuidedCheck, handleSprintCheckResult]);

  useEffect(() => {
    if (keypadActive) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') submitActiveText();
        else if (key === 'BACKSPACE') setAnsInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setAnsInput('');
        else if (key === '.') setAnsInput((v) => (v.includes('.') ? v : v + '.'));
        else setAnsInput((v) => (v.length < 11 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [keypadActive, submitActiveText, registerKeypadHandler]);

  // Helper click handlers
  const handleHelperSelectPower = (selectedExp: number, valueStr: string) => {
    playSound('click');
    if (mode === 'guided' && tab === 'exponents' && activeGuidedPowerStep?.phase === 'powerValue') {
      setAnsInput(valueStr);
      setSpotlightKey(`pow-${selectedExp}`);
      setFeedback({
        kind: 'info',
        text: `Selected ${getPowerOfTenInfo(selectedExp).symbol} = ${Number(valueStr).toLocaleString('en-US')}. Press Check!`,
      });
      ansInputRef.current?.focus();
    } else {
      const key = `pow-${selectedExp}`;
      setSpotlightKey((prev) => (prev === key ? null : key));
    }
  };

  const handleHelperSelectDirection = (dir: 'left' | 'right') => {
    playSound('click');
    if (mode === 'guided' && tab === 'exponents' && activeGuidedPowerStep?.phase === 'direction') {
      setGuidedDirection(dir);
      setSpotlightKey(`dir-${dir}`);
      setFeedback({
        kind: 'info',
        text: `Selected Shift ${dir.toUpperCase()} (${dir === 'left' ? '×' : '÷'}). Press Check!`,
      });
    } else {
      const key = `dir-${dir}`;
      setSpotlightKey((prev) => (prev === key ? null : key));
    }
  };

  const handleHelperSelectMetricRule = (ruleExp: number, label: string, ruleId?: string) => {
    playSound('click');
    const key = ruleId ? `rule-${ruleId}` : `mfac-${ruleExp}`;
    if (mode === 'guided' && tab === 'metric' && activeGuidedMetricStep?.phase === 'factor') {
      setGuidedMetricExp(ruleExp);
      setSpotlightKey(key);
      setFeedback({
        kind: 'info',
        text: `Selected ${label} (${getPowerOfTenInfo(ruleExp).symbol}). Pick × or ÷ and press Check!`,
      });
    } else {
      setSpotlightKey((prev) => (prev === key ? null : key));
    }
  };

  // Determine board spotlight from helper
  const expBoardSpotlight: ExponentBoardPart | null =
    spotlightKey?.startsWith('pow-')
      ? 'expanded'
      : spotlightKey?.startsWith('dir-')
        ? 'shift'
        : null;

  const metricLadderSpotlightPart: MetricLadderPart | null =
    spotlightKey?.startsWith('rule-') || spotlightKey?.startsWith('mfac-') ? 'factor' : null;

  // Narration & speech synthesis
  const feedbackSpeech = mode === 'guided' || mode === 'sprint' ? (feedback?.text ?? null) : null;
  const demoNarration =
    mode === 'demo'
      ? tab === 'exponents'
        ? demoStep === 0
          ? `Start with ${shiftSol.input} ${shiftSol.op === 'mul' ? '×' : '÷'} ${shiftSol.powerSymbol}. Click Next to expand the exponent.`
          : demoStep === 1
            ? exp === 1
              ? `${shiftSol.powerSymbol} = ${expInfo.valueStr}. Notice there is 1 zero!`
              : `${shiftSol.powerSymbol} = ${expInfo.expanded} = ${expInfo.valueStr}. Notice there are ${exp} zeros!`
            : demoStep === 2
              ? `Since we ${shiftSol.op === 'mul' ? 'multiply (make BIGGER)' : 'divide (make SMALLER)'}, ${shiftSol.directionLabel.toLowerCase()}.`
              : shiftSol.narration
        : demoStep === 0
          ? `Convert ${metricPreset.value} ${metricPreset.fromUnit} to ${metricPreset.toUnit}. Click Next to find the power of 10.`
          : demoStep === 1
            ? `${
                metricPreset.op === 'mul'
                  ? `1 ${metricPreset.fromUnit} = ${metricExpInfo.valueStr} ${metricPreset.toUnit}`
                  : `${metricExpInfo.valueStr} ${metricPreset.fromUnit} = 1 ${metricPreset.toUnit}`
              }, so converting ${metricPreset.fromUnit} to ${metricPreset.toUnit} uses a factor of ${metricExpInfo.symbol} (${metricPreset.exponent} digit shift${metricPreset.exponent === 1 ? '' : 's'}).`
            : demoStep === 2
              ? `${metricPreset.op === 'mul' ? 'Larger → smaller means multiply (shift digits LEFT)' : 'Smaller → larger means divide (shift digits RIGHT)'} ${metricPreset.exponent} place${metricPreset.exponent === 1 ? '' : 's'}.`
              : metricPreset.explanation
      : null;

  const guidedPrompt =
    mode === 'guided'
      ? tab === 'exponents'
        ? activeGuidedPowerStep
          ? activeGuidedPowerStep.promptTitle
          : `${shiftSol.input} ${shiftSol.op === 'mul' ? '×' : '÷'} ${shiftSol.powerSymbol} = ${shiftSol.result}`
        : activeGuidedMetricStep
          ? activeGuidedMetricStep.promptTitle
          : `${metricPreset.value} ${metricPreset.fromUnit} = ${metricPreset.result} ${metricPreset.toUnit}`
      : mode === 'sprint'
        ? tab === 'exponents'
          ? sprintStepIdx === 0 && !solved
            ? `Sprint Step 1: Which direction do digits shift for ${shiftSol.input} ${shiftSol.op === 'mul' ? '×' : '÷'} ${shiftSol.powerSymbol}?`
            : `Sprint Step 2: What is ${shiftSol.input} ${shiftSol.op === 'mul' ? '×' : '÷'} ${shiftSol.powerSymbol}?`
          : sprintStepIdx === 0 && !solved
            ? `Sprint Step 1: Pick × or ÷ and the power of 10 to convert ${metricPreset.fromUnit} to ${metricPreset.toUnit}.`
            : `Sprint Step 2: Convert ${metricPreset.value} ${metricPreset.fromUnit} to ${metricPreset.toUnit}.`
        : null;

  const exploreSummary =
    mode === 'explore'
      ? tab === 'exponents'
        ? `${shiftSol.input} ${shiftSol.op === 'mul' ? '×' : '÷'} ${shiftSol.powerSymbol}. Tap any part of the board to reveal or hide it.`
        : `Convert ${metricPreset.value} ${metricPreset.fromUnit} to ${metricPreset.toUnit}. Tap the factor or answer to reveal or hide it.`
      : null;

  const activeSpeechText = feedbackSpeech ?? demoNarration ?? guidedPrompt ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const storyProblem = useMemo(
    () =>
      buildWordProblem(
        tab === 'exponents'
          ? {
              kind: 'powers-of-ten',
              sub: 'exponents',
              input: shiftSol.input,
              op: shiftSol.op,
              exp: shiftSol.exponent,
              powerSymbol: shiftSol.powerSymbol,
            }
          : {
              kind: 'powers-of-ten',
              sub: 'metric',
              value: metricPreset.value,
              fromUnit: metricPreset.fromUnit,
              toUnit: metricPreset.toUnit,
              op: metricPreset.op,
              exp: metricPreset.exponent,
            }
      ),
    [tab, shiftSol, metricPreset]
  );

  const toggleExploreExpPart = (part: ExponentBoardPart) => {
    playSound('click');
    setExploreExpVis((prev) => ({ ...prev, [part]: !prev[part] }));
  };

  const toggleExploreMetricPart = (part: MetricLadderPart) => {
    playSound('click');
    setExploreMetricVis((prev) => ({ ...prev, [part]: !prev[part] }));
  };

  const setAllExploreVisible = (visible: boolean) => {
    playSound(visible ? 'step' : 'click');
    if (tab === 'exponents') {
      setExploreExpVis({ expanded: visible, shift: visible, result: visible });
    } else {
      setExploreMetricVis({ factor: visible, result: visible });
    }
  };

  const helperVisible = mode === 'sprint' ? sprintPeek : showHelper;
  const helperMode: 'demo' | 'guided' | 'peek' =
    mode === 'sprint' ? 'peek' : mode === 'guided' ? 'guided' : 'demo';
  const activeHelperPhase =
    mode === 'guided'
      ? tab === 'exponents'
        ? activeGuidedPowerStep?.phase ?? null
        : activeGuidedMetricStep?.phase ?? null
      : null;

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          setDemoPlaying(false);
          setDemoStep(0);
          resetProgress();
          updateParams({ mode: m });
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card rounded-3xl p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
          {(
            [
              { id: 'exponents', label: 'Exponents & ×/÷ 10ⁿ' },
              { id: 'metric', label: 'Metric Conversions' },
            ] as Array<{ id: SubTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playSound('click');
                setTab(item.id);
                setDemoPlaying(false);
                setDemoStep(0);
                resetProgress();
                if (item.id === 'exponents') {
                  updateParams({
                    tab: 'exponents',
                    v: numVal,
                    op,
                    exp: String(exp),
                    mv: undefined,
                    from: undefined,
                    to: undefined,
                  });
                } else {
                  updateParams({
                    tab: 'metric',
                    mv: metricPreset.value,
                    from: metricPreset.fromUnit,
                    to: metricPreset.toUnit,
                    v: undefined,
                    op: undefined,
                    exp: undefined,
                  });
                }
              }}
              className={`min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-extrabold focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:flex-none sm:text-sm ${
                tab === item.id
                  ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Powers of 10 Shift Rule"
            steps={[
              {
                label: 'Count the Exponent',
                detail: '10³ = 10 × 10 × 10 = 1,000 (3 zeros = 3 shifts).',
                roleClass: 'role-slate',
              },
              {
                label: 'Pick Direction',
                detail: 'Multiply = shift digits LEFT (bigger). Divide = shift RIGHT (smaller).',
                roleClass: 'role-amber',
              },
              {
                label: 'Fill Empty Spots',
                detail: 'Drop in 0 placeholders whenever digits slide past the decimal.',
                roleClass: 'role-emerald',
              },
            ]}
            commonMistake="10³ is NOT 10 × 3 = 30 — it is 10 multiplied by itself 3 times (1,000)!"
          />
          <StoryContextCard problem={storyProblem} className="mb-3" />
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard
            stats={sprintStats}
            onReset={() => {
              playSound('click');
              setSprintStats(INITIAL_SPRINT_STATS);
            }}
          />
        )}

        {/* Presets (hidden in Sprint) */}
        {mode !== 'sprint' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
            {tab === 'exponents'
              ? POWER_SHIFT_PRESETS.map((p) => {
                  const active = exactNumericStringsEqual(numVal, p.input) && op === p.op && exp === p.exp;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyExponentProblem(p.input, p.op, p.exp);
                      }}
                      className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                        active
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-[var(--border-warm)] bg-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })
              : METRIC_PRESETS.map((p) => {
                  const active =
                    metricPreset.fromUnit === p.fromUnit &&
                    metricPreset.toUnit === p.toUnit &&
                    exactNumericStringsEqual(metricPreset.value, p.value);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyMetricProblem(p);
                      }}
                      className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                        active
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-[var(--border-warm)] bg-white'
                      }`}
                    >
                      {p.value} {p.fromUnit} → {p.toUnit}
                    </button>
                  );
                })}
          </div>
        )}

        {/* Custom Controls for Exponents (Explore, Demo, & Guided) */}
        {(mode === 'explore' || mode === 'demo' || mode === 'guided') && tab === 'exponents' && (
          <div className="mb-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  inputMode="decimal"
                  value={numDraft}
                  onChange={(e) => {
                    setNumDraft(e.target.value);
                    if (numDraftErr) setNumDraftErr(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyCustomNum();
                  }}
                  aria-label="Decimal value"
                  className="tabular-nums h-11 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white text-center text-sm font-black focus-visible:ring-3 focus-visible:ring-teal-700/45"
                />
                <button
                  type="button"
                  onClick={applyCustomNum}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  Show
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                  <button
                    type="button"
                    aria-pressed={op === 'mul'}
                    onClick={() => {
                      playSound('click');
                      applyExponentProblem(numVal, 'mul', exp);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                      op === 'mul' ? 'bg-amber-700 text-white' : ''
                    }`}
                  >
                    × Multiply
                  </button>
                  <button
                    type="button"
                    aria-pressed={op === 'div'}
                    onClick={() => {
                      playSound('click');
                      applyExponentProblem(numVal, 'div', exp);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                      op === 'div' ? 'bg-indigo-600 text-white' : ''
                    }`}
                  >
                    ÷ Divide
                  </button>
                </div>
                <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                  {[1, 2, 3, 4].map((e) => (
                    <button
                      key={e}
                      type="button"
                      aria-pressed={exp === e}
                      onClick={() => {
                        playSound('click');
                        applyExponentProblem(numVal, op, e);
                      }}
                      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-2.5 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                        exp === e ? 'bg-slate-800 text-white' : ''
                      }`}
                    >
                      {getPowerOfTenInfo(e).symbol}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {numDraftErr && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
              >
                {numDraftErr}
              </div>
            )}
          </div>
        )}

        {/* Custom Controls for Metric (Explore, Demo, & Guided) */}
        {(mode === 'explore' || mode === 'demo' || mode === 'guided') && tab === 'metric' && (
          <div className="mb-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                  Custom:
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={metricDraftVal}
                  onChange={(e) => {
                    setMetricDraftVal(e.target.value);
                    if (metricDraftErr) setMetricDraftErr(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyCustomMetric();
                  }}
                  aria-label="Custom metric measurement value"
                  className="tabular-nums h-11 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white text-center text-sm font-black focus-visible:ring-3 focus-visible:ring-teal-700/45"
                />
                <select
                  value={metricFromUnit}
                  onChange={(e) => {
                    const nextFrom = e.target.value;
                    setMetricFromUnit(nextFrom);
                    const nextTargets = getValidMetricTargets(nextFrom);
                    if (nextTargets.length > 0 && !nextTargets.includes(metricToUnit)) {
                      setMetricToUnit(nextTargets[0]);
                    }
                    if (metricDraftErr) setMetricDraftErr(null);
                  }}
                  aria-label="Convert from metric unit"
                  className="min-h-[44px] rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 text-sm font-extrabold text-[var(--ink)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  {ALL_METRIC_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <span className="text-sm font-black text-[var(--ink-soft)]" aria-hidden="true">
                  →
                </span>
                <select
                  value={metricToUnit}
                  onChange={(e) => {
                    setMetricToUnit(e.target.value);
                    if (metricDraftErr) setMetricDraftErr(null);
                  }}
                  aria-label="Convert to metric unit"
                  className="min-h-[44px] rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 text-sm font-extrabold text-[var(--ink)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  {validMetricTargets.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={applyCustomMetric}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  Load
                </button>
              </div>

              <button
                type="button"
                aria-pressed={showHelper}
                onClick={() => setShowHelper((v) => !v)}
                className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  showHelper
                    ? 'border-amber-400 bg-amber-100 text-amber-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                }`}
              >
                Metric Chart
              </button>
            </div>
            {metricDraftErr && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
              >
                {metricDraftErr}
              </div>
            )}
          </div>
        )}

        {/* Toolbar row: Explore Reveal All / Hide All + Helper Toggle */}
        {mode === 'explore' && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAllExploreVisible(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 focus-visible:ring-3 focus-visible:ring-teal-700/45"
              >
                <Eye className="h-3.5 w-3.5" />
                Reveal All
              </button>
              <button
                type="button"
                onClick={() => setAllExploreVisible(false)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
              >
                <EyeOff className="h-3.5 w-3.5" />
                Hide All
              </button>
            </div>
            {tab === 'exponents' && (
              <button
                type="button"
                aria-pressed={showHelper}
                onClick={() => setShowHelper((v) => !v)}
                className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  showHelper
                    ? 'border-amber-400 bg-amber-100 text-amber-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                }`}
              >
                Powers Chart
              </button>
            )}
          </div>
        )}

        {/* Demo controls (4-step walkthrough with Slow/Normal/Fast Auto-Play) */}
        {mode === 'demo' && (
          <div className="mb-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    setDemoPlaying(false);
                    const prev = Math.max(0, demoStep - 1);
                    setDemoStep(prev);
                    playSound('click');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= 3}
                  onClick={() => {
                    setDemoPlaying(false);
                    const next = Math.min(3, demoStep + 1);
                    setDemoStep(next);
                    playSound(next >= 3 ? 'complete' : 'step');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={demoPlaying}
                  onClick={() => {
                    if (demoStep >= 3) setDemoStep(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                    demoPlaying
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                  }`}
                >
                  {demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {demoPlaying ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep(0);
                    playSound('click');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                  {(['slow', 'normal', 'fast'] as DemoSpeed[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={`min-h-[44px] rounded-lg px-2.5 capitalize focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                        speed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {tab === 'exponents' && (
                  <button
                    type="button"
                    aria-pressed={showHelper}
                    onClick={() => setShowHelper((v) => !v)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                      showHelper
                        ? 'border-amber-400 bg-amber-100 text-amber-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    Powers Chart
                  </button>
                )}
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / 3
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>
          </div>
        )}

        {/* Guided / Sprint Top Helper & Peek Row */}
        {mode === 'guided' && tab === 'exponents' && (
          <div className="mb-3 flex flex-wrap items-center justify-end">
            <button
              type="button"
              aria-pressed={showHelper}
              onClick={() => setShowHelper((v) => !v)}
              className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                showHelper
                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
              }`}
            >
              Powers Chart
            </button>
          </div>
        )}

        {mode === 'sprint' && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="tabular-nums text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
              Step {solved ? 2 : sprintStepIdx + 1} of 2
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={sprintPeek}
                onClick={() => setSprintPeek((v) => !v)}
                className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  sprintPeek
                    ? 'border-amber-400 bg-amber-100 text-amber-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                }`}
              >
                Chart Peek
              </button>
              <button
                type="button"
                onClick={nextProblem}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900 focus-visible:ring-3 focus-visible:ring-teal-700/45"
              >
                New Problem
              </button>
            </div>
          </div>
        )}

        {mode === 'explore' && exploreSummary && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-muted)] sm:text-sm">
            <span className="tabular-nums">{exploreSummary}</span>
            <SpeakButton text={exploreSummary} />
          </div>
        )}

        {(mode === 'guided' || mode === 'sprint') && guidedPrompt && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-sm font-extrabold text-teal-950">
            <span className="tabular-nums">{guidedPrompt}</span>
            <SpeakButton text={guidedPrompt} />
          </div>
        )}

        {/* Main Visual + Live Sidekick Helper Grid */}
        <div className={`grid gap-4 ${helperVisible ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
          <div className="min-w-0 space-y-4">
            {tab === 'exponents' ? (
              <ExponentShiftBoard
                solution={shiftSol}
                revealExpanded={
                  mode === 'explore'
                    ? exploreExpVis.expanded
                    : mode === 'demo'
                      ? demoStep >= 1
                      : mode === 'guided'
                        ? guidedStepIdx >= 1 || solved
                        : solved
                }
                revealShift={
                  mode === 'explore'
                    ? exploreExpVis.shift
                    : mode === 'demo'
                      ? demoStep >= 2
                      : mode === 'guided'
                        ? guidedStepIdx >= 2 || solved
                        : sprintStepIdx >= 1 || solved
                }
                revealResult={
                  mode === 'explore'
                    ? exploreExpVis.result
                    : mode === 'demo'
                      ? demoStep >= 3
                      : solved
                }
                onTogglePart={mode === 'explore' ? toggleExploreExpPart : undefined}
                spotlightPart={expBoardSpotlight}
              />
            ) : (
              <MetricLadderSvg
                preset={metricPreset}
                revealFactor={
                  mode === 'explore'
                    ? exploreMetricVis.factor
                    : mode === 'demo'
                      ? demoStep >= 1
                      : mode === 'guided'
                        ? guidedStepIdx >= 1 || solved
                        : sprintStepIdx >= 1 || solved
                }
                revealResult={
                  mode === 'explore'
                    ? exploreMetricVis.result
                    : mode === 'demo'
                      ? demoStep >= 3
                      : solved
                }
                onTogglePart={mode === 'explore' ? toggleExploreMetricPart : undefined}
                spotlightPart={metricLadderSpotlightPart}
              />
            )}

            {/* Guided Multi-Step Controls */}
            {mode === 'guided' && !solved && (
              <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                {tab === 'exponents' && activeGuidedPowerStep?.phase === 'direction' ? (
                  <>
                    <button
                      type="button"
                      aria-pressed={guidedDirection === 'left'}
                      onClick={() => {
                        playSound('click');
                        setGuidedDirection('left');
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 px-3.5 text-xs font-extrabold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:text-sm ${
                        guidedDirection === 'left'
                          ? 'border-amber-600 bg-amber-100 text-amber-950'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                      }`}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Shift LEFT (×)
                    </button>
                    <button
                      type="button"
                      aria-pressed={guidedDirection === 'right'}
                      onClick={() => {
                        playSound('click');
                        setGuidedDirection('right');
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 px-3.5 text-xs font-extrabold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:text-sm ${
                        guidedDirection === 'right'
                          ? 'border-indigo-600 bg-indigo-100 text-indigo-950'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                      }`}
                    >
                      Shift RIGHT (÷)
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleGuidedCheck}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      Check
                    </button>
                  </>
                ) : tab === 'metric' && activeGuidedMetricStep?.phase === 'factor' ? (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-extrabold">
                      <button
                        type="button"
                        aria-pressed={guidedMetricOp === 'mul'}
                        onClick={() => {
                          playSound('click');
                          setGuidedMetricOp('mul');
                        }}
                        className={`min-h-[44px] rounded-lg px-3 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                          guidedMetricOp === 'mul' ? 'bg-amber-700 text-white' : 'text-[var(--ink)]'
                        }`}
                      >
                        × Multiply
                      </button>
                      <button
                        type="button"
                        aria-pressed={guidedMetricOp === 'div'}
                        onClick={() => {
                          playSound('click');
                          setGuidedMetricOp('div');
                        }}
                        className={`min-h-[44px] rounded-lg px-3 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                          guidedMetricOp === 'div' ? 'bg-indigo-600 text-white' : 'text-[var(--ink)]'
                        }`}
                      >
                        ÷ Divide
                      </button>
                    </div>
                    <div className="flex flex-wrap rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-extrabold">
                      {METRIC_FACTOR_EXPS.map((e) => (
                        <button
                          key={e}
                          type="button"
                          aria-pressed={guidedMetricExp === e}
                          onClick={() => {
                            playSound('click');
                            setGuidedMetricExp(e);
                          }}
                          className={`tabular-nums inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-2 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                            guidedMetricExp === e ? 'bg-slate-800 text-white' : 'text-[var(--ink)]'
                          }`}
                        >
                          {getPowerOfTenInfo(e).symbol}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleGuidedCheck}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      Check
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      ref={ansInputRef}
                      type="text"
                      inputMode="decimal"
                      value={ansInput}
                      onChange={(e) => setAnsInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                      placeholder="Answer"
                      aria-label={
                        activeGuidedPowerStep?.phase === 'powerValue'
                          ? 'Power of 10 value'
                          : 'Powers of 10 answer'
                      }
                      className="tabular-nums h-11 w-32 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    />
                    <button
                      type="button"
                      onClick={handleGuidedCheck}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      Check
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleGuidedShowStep}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                  Show Step
                </button>
              </div>
            )}

            {/* Sprint Multi-Step Controls */}
            {mode === 'sprint' && !solved && (
              <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                {sprintStepIdx === 0 ? (
                  tab === 'exponents' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSprintPickDirection('left')}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-amber-400 bg-white px-4 text-xs font-extrabold text-amber-950 hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:text-sm"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Shift LEFT (×)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSprintPickDirection('right')}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-indigo-400 bg-white px-4 text-xs font-extrabold text-indigo-950 hover:bg-indigo-50 focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:text-sm"
                      >
                        Shift RIGHT (÷)
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-extrabold">
                        <button
                          type="button"
                          aria-pressed={sprintMetricOp === 'mul'}
                          onClick={() => {
                            playSound('click');
                            setSprintMetricOp('mul');
                          }}
                          className={`min-h-[44px] rounded-lg px-3 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                            sprintMetricOp === 'mul' ? 'bg-amber-700 text-white' : 'text-[var(--ink)]'
                          }`}
                        >
                          × Multiply
                        </button>
                        <button
                          type="button"
                          aria-pressed={sprintMetricOp === 'div'}
                          onClick={() => {
                            playSound('click');
                            setSprintMetricOp('div');
                          }}
                          className={`min-h-[44px] rounded-lg px-3 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                            sprintMetricOp === 'div' ? 'bg-indigo-600 text-white' : 'text-[var(--ink)]'
                          }`}
                        >
                          ÷ Divide
                        </button>
                      </div>
                      <div className="flex flex-wrap rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-extrabold">
                        {METRIC_FACTOR_EXPS.map((e) => (
                          <button
                            key={e}
                            type="button"
                            aria-pressed={sprintMetricExp === e}
                            onClick={() => {
                              playSound('click');
                              setSprintMetricExp(e);
                            }}
                            className={`tabular-nums inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-2 focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                              sprintMetricExp === e ? 'bg-slate-800 text-white' : 'text-[var(--ink)]'
                            }`}
                          >
                            {getPowerOfTenInfo(e).symbol}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleSprintCheckMetricFactor}
                        className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                      >
                        Check
                      </button>
                    </div>
                  )
                ) : (
                  <>
                    <input
                      ref={ansInputRef}
                      type="text"
                      inputMode="decimal"
                      value={ansInput}
                      onChange={(e) => setAnsInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSprintCheckResult()}
                      placeholder="Answer"
                      aria-label="Powers of 10 answer"
                      className="tabular-nums h-11 w-32 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    />
                    <button
                      type="button"
                      onClick={handleSprintCheckResult}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      Check
                    </button>
                  </>
                )}
              </div>
            )}

            {(mode === 'guided' || mode === 'sprint') && feedback && (
              <div
                role="status"
                aria-live="polite"
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                  feedback.kind === 'ok'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : feedback.kind === 'info'
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <span>
                  {feedback.kind === 'ok' && <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" />}
                  {feedback.text}
                </span>
                <div className="flex items-center gap-2">
                  <SpeakButton text={feedback.text} />
                  {solved && (
                    <button
                      type="button"
                      onClick={nextProblem}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      Next Problem →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {helperVisible && (
            <PowersChartHelper
              tab={tab}
              exponent={exp}
              metricFamily={metricPreset.family}
              mode={helperMode}
              activePhase={activeHelperPhase}
              spotlightKey={spotlightKey}
              onSelectPower={handleHelperSelectPower}
              onSelectDirection={handleHelperSelectDirection}
              onSelectMetricRule={handleHelperSelectMetricRule}
              onHide={() => (mode === 'sprint' ? setSprintPeek(false) : setShowHelper(false))}
            />
          )}
        </div>
      </section>
      {printOverlay}
    </main>
  );
}
