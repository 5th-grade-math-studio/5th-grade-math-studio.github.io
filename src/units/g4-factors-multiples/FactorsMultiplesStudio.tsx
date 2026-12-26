import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Grid2x2,
  Hash,
  Lightbulb,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import {
  buildFactorsDemoSteps,
  buildMultiplesDemoSteps,
  FACTOR_PRESETS,
  generateG4Unit1SprintProblem,
  getCommonMultiples,
  getFactorCheckFeedback,
  getFactorPairs,
  getFactors,
  getG4Unit1SprintKey,
  getLcm,
  getMultipleCheckFeedback,
  getMultiplesUpTo,
  getPrimeClassificationFeedback,
  isPrime,
  MULTIPLE_PAIR_PRESETS,
  PRIME_PRESETS,
  validateCustomFactorTarget,
  validateCustomMultiplePair,
  type FactorPair,
  type G4SprintProblem,
  type G4Unit1Tab,
} from '../../math/g4FactorsMultiples.ts';
import { buildG4FactorsMultiplesWorksheet } from './worksheet.ts';

interface FactorsMultiplesStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Target / Whole', swatchClass: 'role-slate' },
  { label: 'Base A / Too Small', swatchClass: 'role-amber' },
  { label: 'Match / Prime / Common', swatchClass: 'role-emerald' },
  { label: 'Too Big / Watch Out', swatchClass: 'role-rose' },
  { label: 'Base B / Composite', swatchClass: 'role-indigo' },
];

const GUIDED_FACTOR_TARGETS = [12, 18, 16, 20, 24, 36];
const GUIDED_PRIME_POOL = [9, 2, 15, 13, 21, 17, 25, 27, 11, 29];
const GUIDED_MULT_PAIRS: Array<[number, number]> = [
  [3, 4],
  [4, 6],
  [3, 5],
  [2, 5],
  [6, 8],
];

function parseTab(raw?: string): G4Unit1Tab {
  if (raw === 'factors' || raw === 'prime' || raw === 'multiples') return raw;
  return 'factors';
}

function parseClampedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

function canonicalPair(r: number, c: number): FactorPair {
  return r <= c ? [r, c] : [c, r];
}

function pairKey(pair: FactorPair): string {
  return `${pair[0]}x${pair[1]}`;
}

interface MiniRectSvgProps {
  rows: number;
  cols: number;
  tone: 'emerald' | 'indigo' | 'amber' | 'slate';
  maxWidth?: number;
  maxHeight?: number;
}

function MiniFactorRectSvg({ rows, cols, tone, maxWidth = 108, maxHeight = 64 }: MiniRectSvgProps) {
  const pad = 4;
  const cell = Math.max(3, Math.min(18, Math.floor((maxWidth - pad * 2) / cols), Math.floor((maxHeight - pad * 2) / rows)));
  const w = cols * cell;
  const h = rows * cell;
  const svgW = w + pad * 2;
  const svgH = h + pad * 2;

  const fill =
    tone === 'emerald'
      ? '#d1fae5'
      : tone === 'indigo'
        ? '#e0e7ff'
        : tone === 'amber'
          ? '#fef3c7'
          : '#eef2f6';
  const stroke =
    tone === 'emerald'
      ? '#059669'
      : tone === 'indigo'
        ? '#4f46e5'
        : tone === 'amber'
          ? '#d97706'
          : '#64748b';

  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push(
        <rect
          key={`${r}-${c}`}
          x={pad + c * cell}
          y={pad + r * cell}
          width={cell}
          height={cell}
          rx={cell >= 8 ? 2 : 0.75}
          fill={fill}
          stroke={stroke}
          strokeWidth={cell >= 8 ? 1 : 0.5}
        />
      );
    }
  }

  return (
    <svg
      width={svgW}
      height={svgH}
      viewBox={`0 0 ${svgW} ${svgH}`}
      role="img"
      aria-label={`${rows} by ${cols} factor rectangle`}
      className="mx-auto block max-w-full"
    >
      {cells}
    </svg>
  );
}

interface InteractiveRectSvgProps {
  rows: number;
  cols: number;
  target: number;
}

function InteractiveTileRectSvg({ rows, cols, target }: InteractiveRectSvgProps) {
  const area = rows * cols;
  const status = area === target ? 'match' : area < target ? 'small' : 'big';

  const fill = status === 'match' ? '#a7f3d0' : status === 'small' ? '#fde68a' : '#fecdd3';
  const stroke = status === 'match' ? '#059669' : status === 'small' ? '#d97706' : '#e11d48';
  const labelInk = status === 'match' ? '#065f46' : status === 'small' ? '#92400e' : '#9f1239';

  const marginLeft = 36;
  const marginTop = 28;
  const marginRight = 16;
  const marginBottom = 16;
  const maxGridW = 360;
  const maxGridH = 220;
  const cell = Math.max(10, Math.min(34, Math.floor(maxGridW / cols), Math.floor(maxGridH / rows)));
  const gridW = cols * cell;
  const gridH = rows * cell;
  const totalW = Math.max(200, marginLeft + gridW + marginRight);
  const totalH = Math.max(110, marginTop + gridH + marginBottom);

  const tiles = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      tiles.push(
        <rect
          key={`${r}-${c}`}
          x={marginLeft + c * cell + 1}
          y={marginTop + r * cell + 1}
          width={Math.max(4, cell - 2)}
          height={Math.max(4, cell - 2)}
          rx={cell >= 16 ? 4 : 2}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.25}
        />
      );
    }
  }

  return (
    <div className="flex items-center justify-start overflow-x-auto px-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3 @min-[640px]:justify-center">
      <svg
        width={totalW}
        height={totalH}
        viewBox={`0 0 ${totalW} ${totalH}`}
        role="img"
        aria-label={`${rows} rows by ${cols} columns equals ${area} tiles`}
        className="h-auto max-w-full"
      >
        <text
          x={marginLeft + gridW / 2}
          y={18}
          textAnchor="middle"
          fontSize="13"
          fontWeight="800"
          fill={labelInk}
        >
          {cols} {cols === 1 ? 'column' : 'columns'}
        </text>
        <text
          x={14}
          y={marginTop + gridH / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="13"
          fontWeight="800"
          fill={labelInk}
          transform={`rotate(-90 14 ${marginTop + gridH / 2})`}
        >
          {rows} {rows === 1 ? 'row' : 'rows'}
        </text>
        {tiles}
      </svg>
    </div>
  );
}

const HUNDRED_CELLS = Array.from({ length: 100 }, (_, i) => i + 1);

export function FactorsMultiplesStudio({ params, updateParams }: FactorsMultiplesStudioProps) {
  const { setActiveSpeechText } = useClassroom();

  // Shared numeric parameters
  const [targetN, setTargetN] = useState<number>(() => parseClampedInt(params.n, 12, 2, 36));
  const [primeN, setPrimeN] = useState<number>(() => parseClampedInt(params.p, 15, 2, 40));
  const [baseA, setBaseA] = useState<number>(() => parseClampedInt(params.a, 4, 2, 12));
  const [baseB, setBaseB] = useState<number | null>(() => {
    if (params.b === 'none') return null;
    return parseClampedInt(params.b, 6, 2, 12);
  });

  // Tab 1: Factor rectangle builder state
  const [rectRows, setRectRows] = useState(3);
  const [rectCols, setRectCols] = useState(4);
  const [savedPairs, setSavedPairs] = useState<FactorPair[]>([]);
  const [factorCheckInput, setFactorCheckInput] = useState('');
  const [factorCheckResult, setFactorCheckResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedFactorIdx, setGuidedFactorIdx] = useState(0);

  // Tab 2: Prime vs. Composite guided state
  const [guidedPrimeIdx, setGuidedPrimeIdx] = useState(0);
  const [primeGuess, setPrimeGuess] = useState<'prime' | 'composite' | null>(null);
  const [primeFeedback, setPrimeFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Tab 3: Multiples guided state
  const [guidedMultIdx, setGuidedMultIdx] = useState(0);
  const [guidedMultKind, setGuidedMultKind] = useState<'multiple' | 'lcm'>('lcm');
  const [multInput, setMultInput] = useState('');
  const [multFeedback, setMultFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [multSolved, setMultSolved] = useState(false);

  // Custom Demo Loader state
  const [demoTargetDraft, setDemoTargetDraft] = useState<string>(() => String(targetN));
  const [demoPrimeDraft, setDemoPrimeDraft] = useState<string>(() => String(primeN));
  const [demoBaseADraft, setDemoBaseADraft] = useState<string>(() => String(baseA));
  const [demoBaseBDraft, setDemoBaseBDraft] = useState<string>(() => String(baseB ?? 6));
  const [demoCustomErr, setDemoCustomErr] = useState<string | null>(null);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G4SprintProblem>(() =>
    generateG4Unit1SprintProblem(parseTab(params.tab))
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);

  const currentTabFromParams = parseTab(params.tab);
  const demoStepCount = useMemo(() => {
    if (currentTabFromParams === 'factors') return buildFactorsDemoSteps(targetN).length;
    if (currentTabFromParams === 'prime') return buildFactorsDemoSteps(primeN).length;
    return buildMultiplesDemoSteps(baseA, baseB ?? 6).length;
  }, [currentTabFromParams, targetN, primeN, baseA, baseB]);

  const activeModeFromParams = params.mode ?? 'explore';
  const keypadActionRef = useRef<((key: KeypadKey) => void) | null>(null);
  const stableKeypadHandler = useCallback((key: KeypadKey) => {
    keypadActionRef.current?.(key);
  }, []);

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
    triggerPrint,
    triggerDownloadPdf,
    pdfLoading,
    pdfNotice,
    printOverlay,
    playSound,
  } = useStudioShell<G4Unit1Tab>({
    grade: 4,
    params,
    updateParams,
    buildWorksheet: buildG4FactorsMultiplesWorksheet,
    defaultMode: 'explore',
    defaultTab: 'factors',
    parseTab,
    demoStepCount,
    keypadHandler:
      activeModeFromParams === 'guided' || activeModeFromParams === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  // Derived math data
  const allFactorPairs = useMemo(() => getFactorPairs(targetN), [targetN]);
  const allFactors = useMemo(() => getFactors(targetN), [targetN]);
  const savedPairKeys = useMemo(() => new Set(savedPairs.map(pairKey)), [savedPairs]);
  const allPairsFound = savedPairs.length === allFactorPairs.length && allFactorPairs.length > 0;

  const primePairs = useMemo(() => getFactorPairs(primeN), [primeN]);
  const primeFactors = useMemo(() => getFactors(primeN), [primeN]);
  const primeIsPrime = useMemo(() => isPrime(primeN), [primeN]);

  const multiplesA = useMemo(() => getMultiplesUpTo(baseA, 100), [baseA]);
  const multiplesB = useMemo(() => (baseB !== null ? getMultiplesUpTo(baseB, 100) : []), [baseB]);
  const multiplesASet = useMemo(() => new Set(multiplesA), [multiplesA]);
  const multiplesBSet = useMemo(() => new Set(multiplesB), [multiplesB]);
  const commonMultiples = useMemo(
    () => (baseB !== null ? getCommonMultiples(baseA, baseB, 100) : []),
    [baseA, baseB]
  );
  const lcmValue = useMemo(() => (baseB !== null ? getLcm(baseA, baseB) : 0), [baseA, baseB]);

  const demoSteps = useMemo(() => {
    if (tab === 'factors') return buildFactorsDemoSteps(targetN);
    if (tab === 'prime') return buildFactorsDemoSteps(primeN);
    return buildMultiplesDemoSteps(baseA, baseB ?? 6);
  }, [tab, targetN, primeN, baseA, baseB]);

  const currentDemoStep = demoSteps[Math.min(demoStep, demoSteps.length - 1)];

  const maxBuilderDim = Math.min(12, targetN);
  const canUseLargeRect = targetN > 12;
  const activeMaxDim = canUseLargeRect ? Math.max(12, targetN) : maxBuilderDim;
  const currentArea = rectRows * rectCols;
  const isRectMatch = currentArea === targetN;
  const currentCanonPair = canonicalPair(rectRows, rectCols);
  const isAlreadySaved = savedPairKeys.has(pairKey(currentCanonPair));

  const switchTargetN = useCallback(
    (nextN: number) => {
      const clamped = Math.max(2, Math.min(36, nextN));
      setTargetN(clamped);
      setDemoTargetDraft(String(clamped));
      setDemoCustomErr(null);
      setSavedPairs([]);
      setFactorCheckInput('');
      setFactorCheckResult(null);
      setRectRows(Math.min(rectRows, clamped));
      setRectCols(Math.min(rectCols, clamped));
      resetDemo();
      updateParams({ n: String(clamped) });
    },
    [rectRows, rectCols, resetDemo, updateParams]
  );

  const switchPrimeN = useCallback(
    (nextP: number) => {
      const clamped = Math.max(2, Math.min(40, nextP));
      setPrimeN(clamped);
      setDemoPrimeDraft(String(clamped));
      setDemoCustomErr(null);
      setPrimeGuess(null);
      setPrimeFeedback(null);
      resetDemo();
      updateParams({ p: String(clamped) });
    },
    [resetDemo, updateParams]
  );

  const switchMultiplesBases = useCallback(
    (nextA: number, nextB: number | null) => {
      const clampedA = Math.max(2, Math.min(12, nextA));
      const clampedB = nextB === null ? null : Math.max(2, Math.min(12, nextB));
      setBaseA(clampedA);
      setBaseB(clampedB);
      setDemoBaseADraft(String(clampedA));
      if (clampedB !== null) setDemoBaseBDraft(String(clampedB));
      setDemoCustomErr(null);
      setMultInput('');
      setMultFeedback(null);
      setMultSolved(false);
      resetDemo();
      updateParams({ a: String(clampedA), b: clampedB === null ? 'none' : String(clampedB) });
    },
    [resetDemo, updateParams]
  );

  const handleApplyDemoCustom = useCallback(() => {
    if (tab === 'factors') {
      const res = validateCustomFactorTarget(demoTargetDraft, 2, 36);
      if (!res.valid) {
        playSound('nudge');
        setDemoCustomErr(res.error);
        return;
      }
      playSound('click');
      setDemoCustomErr(null);
      switchTargetN(res.value);
      return;
    }
    if (tab === 'prime') {
      const res = validateCustomFactorTarget(demoPrimeDraft, 2, 40);
      if (!res.valid) {
        playSound('nudge');
        setDemoCustomErr(res.error);
        return;
      }
      playSound('click');
      setDemoCustomErr(null);
      switchPrimeN(res.value);
      return;
    }
    const res = validateCustomMultiplePair(demoBaseADraft, demoBaseBDraft, 2, 12);
    if (!res.valid) {
      playSound('nudge');
      setDemoCustomErr(res.error);
      return;
    }
    playSound('click');
    setDemoCustomErr(null);
    switchMultiplesBases(res.a, res.b);
  }, [
    tab,
    demoTargetDraft,
    demoPrimeDraft,
    demoBaseADraft,
    demoBaseBDraft,
    playSound,
    switchTargetN,
    switchPrimeN,
    switchMultiplesBases,
  ]);

  const handleSavePair = useCallback(
    (pairToSave?: FactorPair) => {
      const p = pairToSave ?? currentCanonPair;
      if (p[0] * p[1] !== targetN) {
        playSound('nudge');
        return;
      }
      const key = pairKey(p);
      if (savedPairKeys.has(key)) {
        playSound('click');
        return;
      }
      const next = [...savedPairs, p].sort((x, y) => x[0] - y[0]);
      setSavedPairs(next);
      playSound(next.length === allFactorPairs.length ? 'correct' : 'click');
    },
    [currentCanonPair, targetN, savedPairKeys, savedPairs, allFactorPairs.length, playSound]
  );

  const handleCheckFactorInput = useCallback(() => {
    const raw = factorCheckInput.trim();
    if (!raw) return;
    if (!/^\d+$/.test(raw)) {
      setFactorCheckResult({ ok: false, message: 'Enter a positive whole number.' });
      playSound('nudge');
      return;
    }
    const val = Number.parseInt(raw, 10);
    const fb = getFactorCheckFeedback(targetN, val);
    setFactorCheckResult({ ok: fb.ok, message: fb.message });
    playSound(fb.ok ? 'correct' : 'nudge');
    if (fb.ok) {
      const pair = canonicalPair(val, targetN / val);
      if (!savedPairKeys.has(pairKey(pair))) {
        setSavedPairs((prev) => [...prev, pair].sort((x, y) => x[0] - y[0]));
      }
    }
  }, [factorCheckInput, targetN, savedPairKeys, playSound]);

  const handleShowFactorHint = useCallback(() => {
    const missing = allFactorPairs.find((p) => !savedPairKeys.has(pairKey(p)));
    if (!missing) return;
    setRectRows(missing[0]);
    setRectCols(missing[1]);
    setSavedPairs((prev) => [...prev, missing].sort((x, y) => x[0] - y[0]));
    playSound('click');
  }, [allFactorPairs, savedPairKeys, playSound]);

  const handlePrimePredict = useCallback(
    (guess: 'prime' | 'composite') => {
      setPrimeGuess(guess);
      const fb = getPrimeClassificationFeedback(primeN, guess);
      setPrimeFeedback({ ok: fb.ok, message: fb.message });
      playSound(fb.ok ? 'correct' : 'nudge');
    },
    [primeN, playSound]
  );

  const handleCheckMultGuided = useCallback(
    (overrideVal?: number) => {
      if (multSolved) return;
      let candidate: number;
      if (overrideVal !== undefined) {
        candidate = overrideVal;
      } else {
        const raw = multInput.trim();
        if (!/^\d+$/.test(raw)) {
          setMultFeedback({ ok: false, message: 'Enter a whole number greater than 0.' });
          playSound('nudge');
          return;
        }
        candidate = Number.parseInt(raw, 10);
      }
      if (guidedMultKind === 'lcm' && baseB !== null) {
        if (!Number.isInteger(candidate) || candidate < 1) {
          setMultFeedback({ ok: false, message: 'Enter a whole number greater than 0.' });
          playSound('nudge');
          return;
        }
        if (candidate === lcmValue) {
          setMultSolved(true);
          setMultFeedback({
            ok: true,
            message: `Exact match! ${lcmValue} is the least common multiple (LCM) of ${baseA} and ${baseB}.`,
          });
          playSound('correct');
          return;
        }
        if (candidate % baseA === 0 && candidate % baseB === 0 && candidate > lcmValue) {
          setMultFeedback({
            ok: false,
            message: `${candidate} IS a common multiple of ${baseA} and ${baseB}, good eye! Can you find the SMALLEST one (LCM)?`,
          });
          playSound('nudge');
          return;
        }
        const fbA = getMultipleCheckFeedback(baseA, candidate);
        const fbB = getMultipleCheckFeedback(baseB, candidate);
        if (fbA.kind === 'is-factor-not-multiple' || fbB.kind === 'is-factor-not-multiple') {
          setMultFeedback({
            ok: false,
            message: fbA.kind === 'is-factor-not-multiple' ? fbA.message : fbB.message,
          });
        } else if (fbA.ok) {
          setMultFeedback({
            ok: false,
            message: `${candidate} is a multiple of ${baseA}, but not a multiple of ${baseB}. Look for a square in BOTH skip-counts!`,
          });
        } else if (fbB.ok) {
          setMultFeedback({
            ok: false,
            message: `${candidate} is a multiple of ${baseB}, but not a multiple of ${baseA}. Look for a square in BOTH skip-counts!`,
          });
        } else {
          setMultFeedback({
            ok: false,
            message: `${candidate} is not a multiple of both ${baseA} and ${baseB}. Skip-count by ${baseA} and by ${baseB} until they match!`,
          });
        }
        playSound('nudge');
      } else {
        const fb = getMultipleCheckFeedback(baseA, candidate);
        setMultFeedback({ ok: fb.ok, message: fb.message });
        if (fb.ok) setMultSolved(true);
        playSound(fb.ok ? 'correct' : 'nudge');
      }
    },
    [multSolved, multInput, guidedMultKind, baseA, baseB, lcmValue, playSound]
  );

  const handleSprintSubmitNumeric = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved || sprintProblem.kind === 'prime-check') return;
    const raw = sprintInput.trim();
    if (!raw) return;
    if (!/^\d+$/.test(raw)) {
      setSprintFeedback({ ok: false, message: 'Enter a whole number.' });
      playSound('nudge');
      return;
    }
    const val = Number.parseInt(raw, 10);
    if (!Number.isInteger(val)) return;

    let ok = false;
    let message = '';
    if (sprintProblem.kind === 'factor-pair') {
      ok = val === sprintProblem.answer;
      if (ok) {
        message = `Correct! ${sprintProblem.explanation}`;
      } else {
        const fb = getFactorCheckFeedback(sprintProblem.target, val);
        message =
          fb.kind === 'is-multiple-not-factor'
            ? fb.message
            : `Not quite. Think multiplication: ${sprintProblem.knownFactor} × ? = ${sprintProblem.target} (or divide ${sprintProblem.target} ÷ ${sprintProblem.knownFactor}).`;
      }
    } else if (sprintProblem.kind === 'multiple-check') {
      ok = val === sprintProblem.answer;
      if (ok) {
        message = `Correct! ${sprintProblem.explanation}`;
      } else {
        const fb = getMultipleCheckFeedback(sprintProblem.base, val);
        const ordinal =
          sprintProblem.multipleIndex === 3 ? '3rd' : `${sprintProblem.multipleIndex}th`;
        message =
          fb.kind === 'is-factor-not-multiple'
            ? fb.message
            : `Not quite. Skip-count by ${sprintProblem.base} (or multiply ${sprintProblem.base} × ${sprintProblem.multipleIndex}) to find the ${ordinal} multiple.`;
      }
    } else if (sprintProblem.kind === 'common-multiple') {
      ok = val === sprintProblem.answer;
      if (ok) {
        message = `Correct! ${sprintProblem.explanation}`;
      } else if (val % sprintProblem.a === 0 && val % sprintProblem.b === 0 && val > sprintProblem.answer) {
        message = `${val} is a common multiple of ${sprintProblem.a} and ${sprintProblem.b}, but we want the SMALLEST one! Check earlier skip-counts of ${sprintProblem.a} and ${sprintProblem.b}.`;
      } else {
        const fbA = getMultipleCheckFeedback(sprintProblem.a, val);
        message =
          fbA.kind === 'is-factor-not-multiple'
            ? fbA.message
            : `Not quite. Skip-count by ${sprintProblem.a} and by ${sprintProblem.b} until both lists land on the very first matching number.`;
      }
    }

    setSprintFeedback({ ok, message });
    playSound(ok ? 'correct' : 'nudge');
    if (ok) {
      sprintCheckLockRef.current = true;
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
    (choice: 'prime' | 'composite') => {
      if (sprintCheckLockRef.current || sprintSolved || sprintProblem.kind !== 'prime-check') return;
      const fb = getPrimeClassificationFeedback(sprintProblem.target, choice);
      setSprintFeedback({ ok: fb.ok, message: fb.message });
      playSound(fb.ok ? 'correct' : 'nudge');
      if (fb.ok) {
        sprintCheckLockRef.current = true;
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

  const nextSprintProblem = useCallback(
    (nextTab?: G4Unit1Tab) => {
      sprintCheckLockRef.current = false;
      setSprintProblem(
        generateG4Unit1SprintProblem(nextTab ?? tab, Math.random, getG4Unit1SprintKey(sprintProblem))
      );
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
    },
    [tab, sprintProblem]
  );

  // On-screen keypad wiring
  useEffect(() => {
    if (mode === 'sprint' && !sprintSolved && sprintProblem.kind !== 'prime-check') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintSubmitNumeric();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    if (mode === 'guided' && tab === 'multiples' && !multSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleCheckMultGuided();
        else if (key === 'BACKSPACE') setMultInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setMultInput('');
        else if (key !== '.') setMultInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    if (mode === 'guided' && tab === 'factors') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleCheckFactorInput();
        else if (key === 'BACKSPACE') setFactorCheckInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setFactorCheckInput('');
        else if (key !== '.') setFactorCheckInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    keypadActionRef.current = null;
  }, [
    mode,
    tab,
    sprintSolved,
    sprintProblem.kind,
    multSolved,
    handleSprintSubmitNumeric,
    handleCheckMultGuided,
    handleCheckFactorInput,
  ]);

  // Read aloud speech text
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') {
      return sprintFeedback?.message ?? sprintProblem.prompt;
    }
    if (mode === 'demo') {
      return currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null;
    }
    if (mode === 'guided') {
      if (tab === 'factors') {
        if (factorCheckResult) return factorCheckResult.message;
        return allPairsFound
          ? `Awesome! You found all ${allFactorPairs.length} factor pairs of ${targetN}.`
          : `Build rectangles with area ${targetN} and save all ${allFactorPairs.length} factor pairs.`;
      }
      if (tab === 'prime') {
        return primeFeedback?.message ?? `Predict whether ${primeN} is prime or composite before revealing its rectangles.`;
      }
      return (
        multFeedback?.message ??
        (guidedMultKind === 'lcm' && baseB !== null
          ? `Find the least common multiple of ${baseA} and ${baseB}. Tap a square on the 100-chart or enter a number.`
          : `Tap or enter any multiple of ${baseA} on the 100-chart.`)
      );
    }
    if (tab === 'factors') {
      return `Explore factor rectangles for ${targetN}. Currently ${rectRows} times ${rectCols} equals ${currentArea}.`;
    }
    if (tab === 'prime') {
      return `${primeN} is ${primeIsPrime ? 'prime' : 'composite'} with ${primePairs.length} ${
        primePairs.length === 1 ? 'rectangle' : 'rectangles'
      }.`;
    }
    return baseB !== null
      ? `Multiples of ${baseA} and ${baseB} up to 100. First common multiple is ${lcmValue}.`
      : `Multiples of ${baseA} up to 100.`;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem,
    currentDemoStep,
    factorCheckResult,
    allPairsFound,
    allFactorPairs.length,
    targetN,
    primeFeedback,
    primeN,
    multFeedback,
    guidedMultKind,
    baseA,
    baseB,
    rectRows,
    rectCols,
    currentArea,
    primeIsPrime,
    primePairs.length,
    lcmValue,
  ]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  const prevTabRef = useRef(tab);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    resetDemo();
    setFactorCheckResult(null);
    setPrimeGuess(null);
    setPrimeFeedback(null);
    setMultFeedback(null);
    setMultSolved(false);
    setDemoCustomErr(null);
    if (nextMode === 'sprint') {
      nextSprintProblem(tab);
    }
  };

  const handleTabChange = (nextTab: G4Unit1Tab) => {
    playSound('click');
    prevTabRef.current = nextTab;
    setTab(nextTab);
    resetDemo();
    setPrimeGuess(null);
    setPrimeFeedback(null);
    setMultFeedback(null);
    setMultSolved(false);
    setDemoCustomErr(null);
    if (mode === 'sprint') {
      nextSprintProblem(nextTab);
    }
  };

  const demoShowA =
    mode === 'demo' && tab === 'multiples' ? Boolean(currentDemoStep?.focusMultipleA) : true;
  const demoShowB =
    mode === 'demo' && tab === 'multiples' ? Boolean(currentDemoStep?.focusMultipleB) : baseB !== null;
  const demoShowCommon =
    mode === 'demo' && tab === 'multiples' ? Boolean(currentDemoStep?.focusCommon) : baseB !== null;

  useEffect(() => {
    if (prevTabRef.current === tab) return;
    prevTabRef.current = tab;
    resetDemo();
    setPrimeGuess(null);
    setPrimeFeedback(null);
    setMultFeedback(null);
    setMultSolved(false);
    setDemoCustomErr(null);
    if (mode === 'sprint') {
      nextSprintProblem(tab);
    }
  }, [tab, mode, resetDemo, nextSprintProblem]);

  const storySpec: WordProblemSpec = useMemo(() => {
    if (mode === 'sprint') {
      if (sprintProblem.kind === 'factor-pair') {
        return { kind: 'g4-factors-multiples', sub: 'factors', target: sprintProblem.target };
      }
      if (sprintProblem.kind === 'prime-check') {
        return { kind: 'g4-factors-multiples', sub: 'prime', value: sprintProblem.target };
      }
      if (sprintProblem.kind === 'multiple-check') {
        return { kind: 'g4-factors-multiples', sub: 'multiples', a: sprintProblem.base };
      }
      return {
        kind: 'g4-factors-multiples',
        sub: 'multiples',
        a: sprintProblem.a,
        b: sprintProblem.b,
      };
    }
    if (tab === 'factors') {
      return { kind: 'g4-factors-multiples', sub: 'factors', target: targetN };
    }
    if (tab === 'prime') {
      return { kind: 'g4-factors-multiples', sub: 'prime', value: primeN };
    }
    return {
      kind: 'g4-factors-multiples',
      sub: 'multiples',
      a: baseA,
      b: baseB ?? (mode === 'demo' ? 6 : undefined),
    };
  }, [mode, tab, sprintProblem, targetN, primeN, baseA, baseB]);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <h1 className="sr-only">Grade 4 Unit 1: Factors, Primes &amp; Multiples Lab</h1>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-indigo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
          <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 4 · Unit 1 · 4.OA.B.4
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          Factors, Primes &amp; Multiples Lab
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
          title="How Factors, Primes & Multiples Work"
          steps={[
            {
              label: 'Factors Fit Inside',
              detail: 'A factor pair (rows × columns) makes a neat rectangle with zero leftovers. Factors are always ≤ the number.',
              roleClass: 'role-slate',
            },
            {
              label: 'Prime vs. Composite',
              detail: 'Prime numbers build only 1 rectangle (1 × p). Composite numbers build 2 or more rectangles.',
              roleClass: 'role-emerald',
            },
            {
              label: 'Multiples Skip-Count Up',
              detail: 'Multiples grow by skip-counting (4, 8, 12, 16…). Common multiples land in both skip-counts.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="Don't mix up factors and multiples — and remember not every odd number is prime! For example, 9 = 3 × 3 and 15 = 3 × 5 are odd AND composite, while 2 is the only even prime."
        />
        <StoryContextCard className="mb-3" problem={buildWordProblem(storySpec)} />
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Factors, primes, and multiples tabs"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-indigo-200/80 bg-[var(--surface-strip)] p-1 @min-[640px]:flex @min-[640px]:flex-wrap @min-[640px]:gap-1.5"
        >
          {(
            [
              { id: 'factors', label: 'Factor Rectangles', short: 'Factors' },
              { id: 'prime', label: 'Prime vs. Composite', short: 'Primes' },
              { id: 'multiples', label: 'Multiples 100-Chart', short: 'Multiples' },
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
                className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-extrabold transition @min-[640px]:px-4 @min-[640px]:text-sm ${
                  active
                    ? 'bg-indigo-700 text-white shadow-sm'
                    : 'text-[var(--ink-muted)] hover:bg-white hover:text-indigo-900'
                }`}
              >
                <span className="@min-[640px]:hidden">{item.short}</span>
                <span className="hidden @min-[640px]:inline">{item.label}</span>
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
                nextSprintProblem(tab);
              }}
            />

            <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 @min-[640px]:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="role-indigo rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                  {sprintProblem.kind === 'factor-pair'
                    ? 'Missing Factor'
                    : sprintProblem.kind === 'prime-check'
                      ? 'Prime or Composite?'
                      : sprintProblem.kind === 'multiple-check'
                        ? 'Skip-Count Multiple'
                        : 'Least Common Multiple'}
                </span>
                <SpeakButton text={sprintProblem.prompt} />
              </div>

              <h2 className="tabular-nums mb-4 text-xl font-black text-[var(--ink)] @min-[640px]:text-2xl">
                {sprintProblem.prompt}
              </h2>

              {sprintProblem.kind === 'prime-check' ? (
                <div className="mb-4 grid grid-cols-2 gap-3 @min-[640px]:max-w-md">
                  <button
                    type="button"
                    disabled={sprintSolved}
                    onClick={() => handleSprintChoice('prime')}
                    className="role-emerald min-h-[54px] rounded-2xl border-2 px-4 py-3 text-base font-black shadow-xs transition hover:brightness-95 disabled:opacity-60"
                  >
                    Prime
                  </button>
                  <button
                    type="button"
                    disabled={sprintSolved}
                    onClick={() => handleSprintChoice('composite')}
                    className="role-indigo min-h-[54px] rounded-2xl border-2 px-4 py-3 text-base font-black shadow-xs transition hover:brightness-95 disabled:opacity-60"
                  >
                    Composite
                  </button>
                </div>
              ) : (
                <div className="mb-4 flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={sprintInput}
                    disabled={sprintSolved}
                    onChange={(e) => setSprintInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSprintSubmitNumeric();
                    }}
                    aria-label="Enter your answer"
                    placeholder="Type answer..."
                    className="tabular-nums h-12 w-36 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                  />
                  <button
                    type="button"
                    disabled={sprintSolved || !sprintInput.trim()}
                    onClick={handleSprintSubmitNumeric}
                    className="min-h-[48px] rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-indigo-800 disabled:opacity-45"
                  >
                    Check Answer
                  </button>
                </div>
              )}

              {sprintFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`animate-step-pop mb-4 flex items-start justify-between gap-2.5 rounded-2xl border-2 p-3.5 text-sm font-bold ${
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

              {sprintSolved && sprintProblem.kind === 'prime-check' && (
                <div className="mb-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    Visual Proof for {sprintProblem.target}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {getFactorPairs(sprintProblem.target).map((pair) => (
                      <div key={pairKey(pair)} className="rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-2 text-center">
                        <MiniFactorRectSvg
                          rows={pair[0]}
                          cols={pair[1]}
                          tone={isPrime(sprintProblem.target) ? 'emerald' : 'indigo'}
                          maxWidth={96}
                          maxHeight={56}
                        />
                        <div className="tabular-nums mt-1 text-xs font-extrabold text-[var(--ink)]">
                          {pair[0]} × {pair[1]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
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
          </div>
        ) : mode === 'demo' ? (
          /* DEMO MODE */
          <div className="space-y-4">
            {/* Demo Presets & Custom Loader */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {tab === 'factors' &&
                  FACTOR_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        switchTargetN(n);
                      }}
                      className={`tabular-nums inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        targetN === n
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                {tab === 'prime' &&
                  PRIME_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        switchPrimeN(n);
                      }}
                      className={`tabular-nums inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        primeN === n
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                {tab === 'multiples' &&
                  MULTIPLE_PAIR_PRESETS.map(([a, b]) => (
                    <button
                      key={`${a}-${b}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        switchMultiplesBases(a, b);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        baseA === a && baseB === b
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {a} &amp; {b}
                    </button>
                  ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-1.5">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Custom:
                </span>
                {tab === 'factors' && (
                  <label className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--ink-muted)]">
                    <span>N (2–36):</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={demoTargetDraft}
                      onChange={(e) => {
                        setDemoTargetDraft(e.target.value);
                        setDemoCustomErr(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyDemoCustom();
                      }}
                      aria-label="Custom target number N (2 to 36)"
                      placeholder="2–36"
                      className="tabular-nums h-11 w-16 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black text-[var(--ink)]"
                    />
                  </label>
                )}
                {tab === 'prime' && (
                  <label className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--ink-muted)]">
                    <span>P (2–40):</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={demoPrimeDraft}
                      onChange={(e) => {
                        setDemoPrimeDraft(e.target.value);
                        setDemoCustomErr(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyDemoCustom();
                      }}
                      aria-label="Custom number P (2 to 40)"
                      placeholder="2–40"
                      className="tabular-nums h-11 w-16 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black text-[var(--ink)]"
                    />
                  </label>
                )}
                {tab === 'multiples' && (
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--ink-muted)]">
                    <span>A &amp; B (2–12):</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={demoBaseADraft}
                      onChange={(e) => {
                        setDemoBaseADraft(e.target.value);
                        setDemoCustomErr(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyDemoCustom();
                      }}
                      aria-label="Custom first base A (2 to 12)"
                      placeholder="A"
                      className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black text-[var(--ink)]"
                    />
                    <span className="font-black text-[var(--ink-soft)]">&amp;</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={demoBaseBDraft}
                      onChange={(e) => {
                        setDemoBaseBDraft(e.target.value);
                        setDemoCustomErr(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyDemoCustom();
                      }}
                      aria-label="Custom second base B (2 to 12)"
                      placeholder="B"
                      className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black text-[var(--ink)]"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleApplyDemoCustom}
                  className="min-h-[44px] rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-indigo-800"
                >
                  Load
                </button>
              </div>
            </div>

            {demoCustomErr && (
              <div
                role="status"
                aria-live="polite"
                className="role-rose rounded-xl border-2 px-3 py-2 text-xs font-bold"
              >
                {demoCustomErr}
              </div>
            )}

            {/* Narration Banner */}
            <div className="role-indigo rounded-2xl border-2 p-3.5 @min-[640px]:p-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="tabular-nums text-xs font-black uppercase tracking-wide text-indigo-800">
                  Step {currentDemoStep.stepNumber} of {demoSteps.length} · {currentDemoStep.title}
                </div>
                <SpeakButton text={`${currentDemoStep.title}. ${currentDemoStep.narration}`} />
              </div>
              <p className="text-sm font-bold leading-snug text-indigo-950 @min-[640px]:text-base">
                {currentDemoStep.narration}
              </p>
            </div>

            {/* Demo Visual Stage */}
            {tab === 'multiples' ? (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3 @min-[640px]:p-4">
                <div className="mb-3 flex flex-wrap items-center gap-3 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="role-amber h-3.5 w-3.5 rounded border" aria-hidden="true" />
                    Multiples of {baseA}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="role-indigo h-3.5 w-3.5 rounded border" aria-hidden="true" />
                    Multiples of {baseB ?? 6}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="role-emerald h-3.5 w-3.5 rounded border-2 ring-2 ring-emerald-500/40" aria-hidden="true" />
                    Common Multiples
                  </span>
                </div>
                <div className="grid grid-cols-10 gap-1 @min-[640px]:gap-1.5">
                  {HUNDRED_CELLS.map((num) => {
                    const isA = demoShowA && multiplesASet.has(num);
                    const bVal = baseB ?? 6;
                    const isB = demoShowB && num % bVal === 0;
                    const isCommon = demoShowCommon && isA && isB;
                    const cls = isCommon
                      ? 'role-emerald border-2 font-black ring-2 ring-emerald-500/50'
                      : isA && isB
                        ? 'role-indigo border-2 font-black'
                        : isA
                          ? 'role-amber border font-extrabold'
                          : isB
                            ? 'role-indigo border font-extrabold'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)]';
                    return (
                      <div
                        key={num}
                        className={`tabular-nums flex aspect-square items-center justify-center rounded-lg border text-[11px] @min-[640px]:text-xs ${cls}`}
                      >
                        {num}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="tabular-nums text-sm font-black text-[var(--ink)]">
                    Target Number: {tab === 'factors' ? targetN : primeN}
                  </div>
                  {currentDemoStep.highlightPrime && (
                    <span
                      className={`rounded-full border-2 px-3 py-1 text-xs font-black uppercase tracking-wide ${
                        isPrime(tab === 'factors' ? targetN : primeN) ? 'role-emerald' : 'role-indigo'
                      }`}
                    >
                      {isPrime(tab === 'factors' ? targetN : primeN)
                        ? 'Prime (Only 1 Rectangle)'
                        : 'Composite (2+ Rectangles)'}
                    </span>
                  )}
                </div>

                {currentDemoStep.focusPair ? (
                  <div className="mb-4">
                    <InteractiveTileRectSvg
                      rows={currentDemoStep.focusPair[0]}
                      cols={currentDemoStep.focusPair[1]}
                      target={tab === 'factors' ? targetN : primeN}
                    />
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-3">
                  {(currentDemoStep.revealedPairs ?? []).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-warm)] px-4 py-3 text-xs font-bold text-[var(--ink-soft)]">
                      Press Next Step to test row sizes and reveal factor rectangles!
                    </div>
                  ) : (
                    (currentDemoStep.revealedPairs ?? []).map((pair) => {
                      const n = tab === 'factors' ? targetN : primeN;
                      const isFocus =
                        currentDemoStep.focusPair &&
                        pairKey(currentDemoStep.focusPair) === pairKey(pair);
                      return (
                        <div
                          key={pairKey(pair)}
                          className={`animate-step-pop rounded-2xl border-2 p-2.5 text-center ${
                            isFocus
                              ? isPrime(n)
                                ? 'role-emerald'
                                : 'role-indigo'
                              : 'border-[var(--border-warm)] bg-[var(--surface-strip)]/60'
                          }`}
                        >
                          <MiniFactorRectSvg
                            rows={pair[0]}
                            cols={pair[1]}
                            tone={isPrime(n) ? 'emerald' : 'indigo'}
                          />
                          <div className="tabular-nums mt-1.5 text-xs font-black text-[var(--ink)]">
                            {pair[0]} × {pair[1]} = {n}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Demo Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={stepDemoPrev}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink)] disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoSteps.length - 1}
                  onClick={stepDemoNext}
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
                    resetDemo();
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
                      className={`min-h-[44px] min-w-[44px] rounded-lg px-2.5 py-1 text-xs font-extrabold capitalize transition ${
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
                <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] @min-[640px]:inline">
                  Keys: ← →
                </span>
              </div>
            </div>
          </div>
        ) : tab === 'factors' ? (
          /* TAB 1: FACTOR RECTANGLES (EXPLORE & GUIDED) */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Target Area N:
                </span>
                {FACTOR_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      switchTargetN(n);
                    }}
                    className={`tabular-nums inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      targetN === n
                        ? 'border-indigo-700 bg-indigo-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease target number"
                  onClick={() => switchTargetN(targetN - 1)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white text-base font-black text-[var(--ink)]"
                >
                  −
                </button>
                <span className="role-slate tabular-nums inline-flex min-h-[44px] min-w-[52px] items-center justify-center rounded-xl border px-2 text-base font-black">
                  {targetN}
                </span>
                <button
                  type="button"
                  aria-label="Increase target number"
                  onClick={() => switchTargetN(targetN + 1)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white text-base font-black text-[var(--ink)]"
                >
                  +
                </button>
                {mode === 'guided' && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (guidedFactorIdx + 1) % GUIDED_FACTOR_TARGETS.length;
                      setGuidedFactorIdx(nextIdx);
                      switchTargetN(GUIDED_FACTOR_TARGETS[nextIdx]);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                  >
                    <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                    New Target
                  </button>
                )}
              </div>
            </div>

            {mode === 'guided' && (
              <div className="role-indigo flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-sm font-bold">
                <span>
                  Goal: Build rectangles with area <span className="tabular-nums font-black">{targetN}</span> and save all{' '}
                  <span className="tabular-nums font-black">{allFactorPairs.length}</span> factor pairs!
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={allPairsFound}
                    onClick={handleShowFactorHint}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    Show Step
                  </button>
                  <SpeakButton text={`Build rectangles with area ${targetN} and save all ${allFactorPairs.length} factor pairs.`} />
                </div>
              </div>
            )}

            <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
              {/* Left: Interactive Tile Rectangle Builder */}
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 @min-[640px]:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-[var(--ink)] @min-[640px]:text-base">
                    Tile Rectangle Builder
                  </h2>
                  <div
                    role="status"
                    aria-live="polite"
                    className={`tabular-nums rounded-full border-2 px-3 py-1 text-xs font-black @min-[640px]:text-sm ${
                      isRectMatch ? 'role-emerald' : currentArea < targetN ? 'role-amber' : 'role-rose'
                    }`}
                  >
                    {rectRows} × {rectCols} = {currentArea}{' '}
                    {isRectMatch ? '✓' : currentArea < targetN ? `(Need ${targetN - currentArea} more)` : `(${currentArea - targetN} too many)`}
                  </div>
                </div>

                <InteractiveTileRectSvg rows={rectRows} cols={rectCols} target={targetN} />

                <div className="mt-3 grid gap-3 @min-[640px]:grid-cols-2">
                  <label className="block rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-2.5">
                    <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[var(--ink)]">
                      <span>Rows</span>
                      <span className="tabular-nums text-indigo-800">{rectRows}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Fewer rows"
                        onClick={() => setRectRows((r) => Math.max(1, r - 1))}
                        className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-white font-black"
                      >
                        −
                      </button>
                      <input
                        type="range"
                        min={1}
                        max={activeMaxDim}
                        value={rectRows}
                        aria-label="Rectangle rows"
                        onChange={(e) => setRectRows(Number.parseInt(e.target.value, 10))}
                        className="w-full accent-indigo-700"
                      />
                      <button
                        type="button"
                        aria-label="More rows"
                        onClick={() => setRectRows((r) => Math.min(activeMaxDim, r + 1))}
                        className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-white font-black"
                      >
                        +
                      </button>
                    </div>
                  </label>

                  <label className="block rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-2.5">
                    <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[var(--ink)]">
                      <span>Columns</span>
                      <span className="tabular-nums text-indigo-800">{rectCols}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Fewer columns"
                        onClick={() => setRectCols((c) => Math.max(1, c - 1))}
                        className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-white font-black"
                      >
                        −
                      </button>
                      <input
                        type="range"
                        min={1}
                        max={activeMaxDim}
                        value={rectCols}
                        aria-label="Rectangle columns"
                        onChange={(e) => setRectCols(Number.parseInt(e.target.value, 10))}
                        className="w-full accent-indigo-700"
                      />
                      <button
                        type="button"
                        aria-label="More columns"
                        onClick={() => setRectCols((c) => Math.min(activeMaxDim, c + 1))}
                        className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-white font-black"
                      >
                        +
                      </button>
                    </div>
                  </label>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!isRectMatch || isAlreadySaved}
                    onClick={() => handleSavePair()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-black text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-45"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {isAlreadySaved
                      ? `Saved ${currentCanonPair[0]} × ${currentCanonPair[1]}`
                      : 'Save Factor Pair'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const prevR = rectRows;
                      setRectRows(rectCols);
                      setRectCols(prevR);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]"
                  >
                    Rotate Rectangle
                  </button>
                </div>
              </div>

              {/* Right: Discovered Factor Pairs Gallery & Diagnostic Checker */}
              <div className="flex min-w-0 flex-col gap-3">
                <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 @min-[640px]:p-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-[var(--ink)]">
                      Discovered Factor Pairs
                    </h3>
                    <span
                      className={`tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-black ${
                        allPairsFound ? 'role-emerald' : 'role-slate'
                      }`}
                    >
                      {savedPairs.length} of {allFactorPairs.length} factor pairs found
                    </span>
                  </div>

                  {savedPairs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)]/50 p-4 text-center text-xs font-bold text-[var(--ink-soft)]">
                      Match <span className="tabular-nums font-black">{targetN}</span> tiles in the builder and click{' '}
                      <span className="font-black text-[var(--ink)]">Save Factor Pair</span>!
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 @min-[640px]:grid-cols-3 @min-[900px]:grid-cols-2">
                      {savedPairs.map((pair) => (
                        <div
                          key={pairKey(pair)}
                          className="animate-step-pop rounded-xl border-2 border-emerald-300 bg-emerald-50/60 p-2 text-center"
                        >
                          <MiniFactorRectSvg rows={pair[0]} cols={pair[1]} tone="emerald" maxWidth={100} maxHeight={54} />
                          <div className="tabular-nums mt-1 text-xs font-black text-emerald-950">
                            {pair[0]} × {pair[1]} = {targetN}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {allPairsFound && (
                    <div className="role-emerald animate-step-pop mt-3 flex items-start gap-2 rounded-xl border-2 p-2.5 text-xs font-bold">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        All factor pairs found! Factors of {targetN}:{' '}
                        <span className="tabular-nums font-black">{allFactors.join(', ')}</span> ({isPrime(targetN) ? 'Prime' : 'Composite'}).
                      </div>
                    </div>
                  )}
                </div>

                {/* Diagnostic Factor Checker */}
                <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    <Hash className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                    Test a Candidate Factor of {targetN}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={factorCheckInput}
                      onChange={(e) => setFactorCheckInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCheckFactorInput();
                      }}
                      placeholder={`Try a # for ${targetN}`}
                      aria-label={`Test a candidate factor of ${targetN}`}
                      className="tabular-nums h-11 w-32 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/50 px-3 text-sm font-black text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      disabled={!factorCheckInput.trim()}
                      onClick={handleCheckFactorInput}
                      className="min-h-[44px] rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-black text-white disabled:opacity-45"
                    >
                      Check Factor
                    </button>
                  </div>
                  {factorCheckResult && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`mt-2.5 flex items-start justify-between gap-2 rounded-xl border p-2.5 text-xs font-bold leading-snug ${
                        factorCheckResult.ok ? 'role-emerald' : 'role-rose'
                      }`}
                    >
                      <span>{factorCheckResult.message}</span>
                      <SpeakButton text={factorCheckResult.message} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : tab === 'prime' ? (
          /* TAB 2: PRIME VS. COMPOSITE (EXPLORE & GUIDED) */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Tricky Presets:
                </span>
                {PRIME_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      switchPrimeN(n);
                    }}
                    className={`tabular-nums inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      primeN === n
                        ? 'border-indigo-700 bg-indigo-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease number"
                  onClick={() => switchPrimeN(primeN - 1)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white text-base font-black"
                >
                  −
                </button>
                <span className="role-slate tabular-nums inline-flex min-h-[44px] min-w-[52px] items-center justify-center rounded-xl border px-2 text-base font-black">
                  {primeN}
                </span>
                <button
                  type="button"
                  aria-label="Increase number"
                  onClick={() => switchPrimeN(primeN + 1)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white text-base font-black"
                >
                  +
                </button>
                {mode === 'guided' && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (guidedPrimeIdx + 1) % GUIDED_PRIME_POOL.length;
                      setGuidedPrimeIdx(nextIdx);
                      switchPrimeN(GUIDED_PRIME_POOL[nextIdx]);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                  >
                    <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                    Next #
                  </button>
                )}
              </div>
            </div>

            {mode === 'guided' && (
              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-black text-[var(--ink)] @min-[640px]:text-lg">
                    Predict FIRST: Is <span className="tabular-nums text-indigo-800">{primeN}</span> prime or composite?
                  </h2>
                  <SpeakButton text={`Predict whether ${primeN} is prime or composite before revealing its rectangles.`} />
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => handlePrimePredict('prime')}
                    className={`role-emerald min-h-[48px] rounded-2xl border-2 px-6 py-2.5 text-sm font-black transition hover:brightness-95 ${
                      primeGuess === 'prime' ? 'ring-2 ring-emerald-600' : ''
                    }`}
                  >
                    Prime (Only 1 Rectangle)
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrimePredict('composite')}
                    className={`role-indigo min-h-[48px] rounded-2xl border-2 px-6 py-2.5 text-sm font-black transition hover:brightness-95 ${
                      primeGuess === 'composite' ? 'ring-2 ring-indigo-600' : ''
                    }`}
                  >
                    Composite (2+ Rectangles)
                  </button>
                </div>

                {primeFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-3 flex items-start justify-between gap-2 rounded-2xl border-2 p-3 text-sm font-bold ${
                      primeFeedback.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <span>{primeFeedback.message}</span>
                    <SpeakButton text={primeFeedback.message} />
                  </div>
                )}
              </div>
            )}

            {/* Proof Gallery (shown immediately in Explore; revealed after guess in Guided) */}
            {mode === 'explore' || primeGuess !== null ? (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-[var(--ink)]">
                      All Factor Rectangles for <span className="tabular-nums">{primeN}</span>
                    </h3>
                    <p className="text-xs font-bold text-[var(--ink-soft)]">
                      Factors: <span className="tabular-nums text-[var(--ink)]">{primeFactors.join(', ')}</span>
                    </p>
                  </div>
                  <span
                    className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-black @min-[640px]:text-sm ${
                      primeIsPrime ? 'role-emerald' : 'role-indigo'
                    }`}
                  >
                    {primeIsPrime
                      ? `Only 1 rectangle (1 × ${primeN}) → Prime`
                      : `${primePairs.length} rectangles → Composite`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 @min-[640px]:grid-cols-3 @min-[768px]:grid-cols-4">
                  {primePairs.map((pair) => (
                    <div
                      key={pairKey(pair)}
                      className={`animate-step-pop rounded-2xl border-2 p-3 text-center ${
                        primeIsPrime ? 'role-emerald' : 'role-indigo'
                      }`}
                    >
                      <MiniFactorRectSvg
                        rows={pair[0]}
                        cols={pair[1]}
                        tone={primeIsPrime ? 'emerald' : 'indigo'}
                        maxWidth={130}
                        maxHeight={76}
                      />
                      <div className="tabular-nums mt-2 text-sm font-black">
                        {pair[0]} × {pair[1]} = {primeN}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-indigo-300 bg-[var(--surface-strip)]/60 p-6 text-center text-sm font-bold text-[var(--ink-muted)]">
                Choose <span className="font-black text-emerald-800">Prime</span> or{' '}
                <span className="font-black text-indigo-800">Composite</span> above to reveal the rectangle proof for{' '}
                <span className="tabular-nums font-black">{primeN}</span>!
              </div>
            )}
          </div>
        ) : (
          /* TAB 3: MULTIPLES 100-CHART (EXPLORE & GUIDED) */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-black text-amber-900">
                  <span>Base A:</span>
                  <select
                    aria-label="Select Base A"
                    value={baseA}
                    onChange={(e) => switchMultiplesBases(Number.parseInt(e.target.value, 10), baseB)}
                    className="role-amber tabular-nums min-h-[44px] rounded-xl border-2 px-3 text-sm font-black"
                  >
                    {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2 text-xs font-black text-indigo-900">
                  <span>Base B:</span>
                  <select
                    aria-label="Select Base B"
                    value={baseB === null ? 'none' : String(baseB)}
                    onChange={(e) =>
                      switchMultiplesBases(
                        baseA,
                        e.target.value === 'none' ? null : Number.parseInt(e.target.value, 10)
                      )
                    }
                    className="role-indigo tabular-nums min-h-[44px] rounded-xl border-2 px-3 text-sm font-black"
                  >
                    <option value="none">None</option>
                    {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {MULTIPLE_PAIR_PRESETS.map(([a, b]) => (
                  <button
                    key={`${a}-${b}`}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      switchMultiplesBases(a, b);
                    }}
                    className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                      baseA === a && baseB === b
                        ? 'border-indigo-700 bg-indigo-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                    }`}
                  >
                    {a} &amp; {b}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'guided' && (
              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-3.5 @min-[640px]:p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={guidedMultKind === 'lcm'}
                      onClick={() => {
                        setGuidedMultKind('lcm');
                        setMultFeedback(null);
                        setMultSolved(false);
                        setMultInput('');
                        if (baseB === null) switchMultiplesBases(baseA, baseA === 4 ? 6 : 4);
                      }}
                      className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold ${
                        guidedMultKind === 'lcm' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-[var(--ink-muted)] border-[var(--border-warm)]'
                      }`}
                    >
                      Find LCM
                    </button>
                    <button
                      type="button"
                      aria-pressed={guidedMultKind === 'multiple'}
                      onClick={() => {
                        setGuidedMultKind('multiple');
                        setMultFeedback(null);
                        setMultSolved(false);
                        setMultInput('');
                      }}
                      className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold ${
                        guidedMultKind === 'multiple' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-[var(--ink-muted)] border-[var(--border-warm)]'
                      }`}
                    >
                      Find a Multiple
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (guidedMultIdx + 1) % GUIDED_MULT_PAIRS.length;
                      setGuidedMultIdx(nextIdx);
                      const [na, nb] = GUIDED_MULT_PAIRS[nextIdx];
                      switchMultiplesBases(na, nb);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                  >
                    <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                    New Pair
                  </button>
                </div>

                <p className="mb-2.5 text-sm font-bold text-[var(--ink)]">
                  {guidedMultKind === 'lcm' && baseB !== null
                    ? lcmValue > 100
                      ? `Type the LEAST common multiple (LCM) of ${baseA} and ${baseB} (past 100):`
                      : `Tap the 100-chart or type the LEAST common multiple (LCM) of ${baseA} and ${baseB}:`
                    : `Tap the 100-chart or type a multiple of ${baseA}:`}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={multInput}
                    onChange={(e) => setMultInput(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCheckMultGuided();
                    }}
                    placeholder="Enter number..."
                    aria-label="Enter multiple answer"
                    className="tabular-nums h-11 w-32 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-base font-black text-[var(--ink)]"
                  />
                  <button
                    type="button"
                    disabled={!multInput.trim()}
                    onClick={() => handleCheckMultGuided()}
                    className="min-h-[44px] rounded-xl bg-indigo-700 px-4 py-2 text-sm font-black text-white disabled:opacity-45"
                  >
                    Check
                  </button>
                </div>

                {multFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-3 flex items-start justify-between gap-2 rounded-xl border-2 p-2.5 text-xs font-bold @min-[640px]:text-sm ${
                      multFeedback.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <span>{multFeedback.message}</span>
                    <SpeakButton text={multFeedback.message} />
                  </div>
                )}
              </div>
            )}

            {/* Live Legend */}
            <div className="grid gap-2 @min-[640px]:grid-cols-3">
              <div className="role-amber rounded-xl border p-2.5 text-xs font-bold">
                <div className="uppercase tracking-wide">Multiples of {baseA}</div>
                <div className="tabular-nums mt-0.5 text-base font-black">{multiplesA.length} squares</div>
              </div>
              {baseB !== null && (
                <div className="role-indigo rounded-xl border p-2.5 text-xs font-bold">
                  <div className="uppercase tracking-wide">Multiples of {baseB}</div>
                  <div className="tabular-nums mt-0.5 text-base font-black">{multiplesB.length} squares</div>
                </div>
              )}
              {baseB !== null && (
                <div className="role-emerald rounded-xl border p-2.5 text-xs font-bold">
                  <div className="uppercase tracking-wide">Common Multiples (LCM = {mode === 'guided' && !multSolved ? '?' : lcmValue})</div>
                  <div className="tabular-nums mt-0.5 text-sm font-black">
                    {mode === 'guided' && !multSolved
                      ? 'Solve above to reveal!'
                      : commonMultiples.length > 0
                        ? `${commonMultiples.slice(0, 4).join(', ')}${commonMultiples.length > 4 ? '…' : ''}`
                        : 'None ≤ 100'}
                  </div>
                </div>
              )}
            </div>

            {/* 1-100 Grid (zero inline styles) */}
            <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-2.5 @min-[640px]:p-4">
              <div className="grid grid-cols-10 gap-1 @min-[640px]:gap-1.5">
                {HUNDRED_CELLS.map((num) => {
                  const hideHighlights = mode === 'guided' && !multSolved;
                  const isA = !hideHighlights && multiplesASet.has(num);
                  const isB = !hideHighlights && baseB !== null && multiplesBSet.has(num);
                  const isCommon = isA && isB;

                  const cellClass = isCommon
                    ? 'role-emerald border-2 font-black ring-2 ring-emerald-500/50'
                    : isA
                      ? 'role-amber border font-extrabold'
                      : isB
                        ? 'role-indigo border font-extrabold'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-300 hover:bg-indigo-50/40';

                  if (mode === 'guided') {
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          if (multSolved) return;
                          setMultInput(String(num));
                          handleCheckMultGuided(num);
                        }}
                        aria-label={`Select ${num}`}
                        className={`tabular-nums flex aspect-square min-h-[28px] items-center justify-center rounded-lg border text-[11px] transition @min-[640px]:text-sm ${cellClass}`}
                      >
                        {num}
                      </button>
                    );
                  }

                  return (
                    <div
                      key={num}
                      className={`tabular-nums flex aspect-square min-h-[28px] items-center justify-center rounded-lg border text-[11px] @min-[640px]:text-sm ${cellClass}`}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
