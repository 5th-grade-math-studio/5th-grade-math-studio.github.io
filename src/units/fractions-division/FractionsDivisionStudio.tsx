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
import { toMixedNumber, type Fraction } from '../../math/fractions.ts';
import {
  buildFairShareSteps,
  buildWholeFracSteps,
  FAIR_SHARE_PRESETS,
  generateFairShareProblem,
  generateWholeFracProblem,
  getFairShareStepFeedback,
  getWholeFracStepFeedback,
  solveFairShare,
  solveWholeTimesFraction,
  validateFairShare,
  validateWholeFrac,
  WHOLE_FRAC_PRESETS,
  type FairShareStep,
  type WholeFracStep,
} from '../../math/fractionsDivision.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { EqualShareBarsSvg } from './components/EqualShareBarsSvg.tsx';
import { FractionShareHelper } from './components/FractionShareHelper.tsx';
import { buildFractionsDivisionWorksheet } from './worksheet.ts';

type SubTab = 'fair-share' | 'whole-frac';

const DENOM_NAMES: Record<number, string> = {
  2: 'halves',
  3: 'thirds',
  4: 'fourths',
  5: 'fifths',
  6: 'sixths',
  7: 'sevenths',
  8: 'eighths',
};

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Wholes / Dividend', swatchClass: 'role-slate' },
  { label: '1 Share / Product', swatchClass: 'role-emerald' },
  { label: 'Group Copies', swatchClass: 'role-amber' },
];

interface FractionsDivisionStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): SubTab {
  return raw === 'whole-frac' ? 'whole-frac' : 'fair-share';
}

function parseInitialFairShare(params: Record<string, string>): { a: number; b: number } {
  const check = validateFairShare(params.a ?? '', params.b ?? '');
  if (check.valid && check.a !== undefined && check.b !== undefined) {
    return { a: check.a, b: check.b };
  }
  return { a: 3, b: 4 };
}

function parseInitialWholeFrac(params: Record<string, string>): { w: number; n: number; d: number } {
  const check = validateWholeFrac(params.w ?? '', params.n ?? '', params.d ?? '');
  if (check.valid && check.w !== undefined && check.n !== undefined && check.d !== undefined) {
    return { w: check.w, n: check.n, d: check.d };
  }
  return { w: 3, n: 2, d: 5 };
}

export function FractionsDivisionStudio({ params, updateParams }: FractionsDivisionStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(
    buildFractionsDivisionWorksheet
  );

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const [tab, setTab] = useState<SubTab>(() => parseTab(params.tab));
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Fair share state (synced to URL hash)
  const initialFairShare = useMemo(() => parseInitialFairShare(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [a, setA] = useState(initialFairShare.a);
  const [b, setB] = useState(initialFairShare.b);
  const [draftA, setDraftA] = useState(String(initialFairShare.a));
  const [draftB, setDraftB] = useState(String(initialFairShare.b));
  const aRef = useRef(a);
  const bRef = useRef(b);
  aRef.current = a;
  bRef.current = b;

  // Whole × Fraction state (synced to URL hash)
  const initialWholeFrac = useMemo(() => parseInitialWholeFrac(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [wfW, setWfW] = useState(initialWholeFrac.w);
  const [wfN, setWfN] = useState(initialWholeFrac.n);
  const [wfD, setWfD] = useState(initialWholeFrac.d);
  const [draftWfW, setDraftWfW] = useState(String(initialWholeFrac.w));
  const [draftWfN, setDraftWfN] = useState(String(initialWholeFrac.n));
  const [draftWfD, setDraftWfD] = useState(String(initialWholeFrac.d));
  const wfWRef = useRef(wfW);
  const wfNRef = useRef(wfN);
  const wfDRef = useRef(wfD);
  wfWRef.current = wfW;
  wfNRef.current = wfN;
  wfDRef.current = wfD;

  const [customError, setCustomError] = useState<string | null>(null);

  // Explore visual reveal state
  const [showSlices, setShowSlices] = useState(true);
  const [highlightOne, setHighlightOne] = useState(true);
  const [revealedBars, setRevealedBars] = useState<boolean[]>(() => Array(initialFairShare.a).fill(true));
  const [revealedGroups, setRevealedGroups] = useState<boolean[]>(() => Array(initialWholeFrac.w).fill(true));
  const [exploreShowWholeAnswer, setExploreShowWholeAnswer] = useState(true);

  // Sidekick helper & spotlight state
  const [showHelper, setShowHelper] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  );
  const [spotlightIndex, setSpotlightIndex] = useState<number | null>(null);
  const [sprintPeek, setSprintPeek] = useState(false);

  const fsSol = useMemo(() => solveFairShare(a, b), [a, b]);
  const wfSol = useMemo(() => solveWholeTimesFraction(wfW, wfN, wfD), [wfW, wfN, wfD]);

  const fairShareSteps = useMemo(() => buildFairShareSteps(fsSol), [fsSol]);
  const wholeFracSteps = useMemo(() => buildWholeFracSteps(wfSol), [wfSol]);

  // Demo state
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<DemoSpeed>('normal');

  // Guided / Sprint step state
  const [guidedStepIdx, setGuidedStepIdx] = useState(0);
  const [stepInput, setStepInput] = useState('');
  const [simpWholeIn, setSimpWholeIn] = useState('');
  const [simpNumIn, setSimpNumIn] = useState('');
  const [simpDenIn, setSimpDenIn] = useState('');
  const [activeSimplifyField, setActiveSimplifyField] = useState<'whole' | 'num' | 'den'>('whole');
  const [gFeedback, setGFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);

  const stepInputRef = useRef<HTMLInputElement | null>(null);
  const simpWholeRef = useRef<HTMLInputElement | null>(null);
  const simpNumRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (in-memory stats only)
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintStepIdx, setSprintStepIdx] = useState(0);

  const clearStepInputs = useCallback(() => {
    setStepInput('');
    setSimpWholeIn('');
    setSimpNumIn('');
    setSimpDenIn('');
    setActiveSimplifyField('whole');
  }, []);

  const resetProgressForTabChange = useCallback(() => {
    clearStepInputs();
    setGFeedback(null);
    setGuidedStepIdx(0);
    setSprintStepIdx(0);
    setDemoPlaying(false);
    setDemoStep(0);
    setSpotlightIndex(null);
    setCustomError(null);
  }, [clearStepInputs]);

  // Mount-once initialization check: ensure active problem params are reflected in URL hash if missing
  const didInitSyncRef = useRef(false);
  useEffect(() => {
    if (didInitSyncRef.current) return;
    didInitSyncRef.current = true;
    if (tabRef.current === 'fair-share') {
      const check = validateFairShare(params.a ?? '', params.b ?? '');
      if (!check.valid || check.a !== aRef.current || check.b !== bRef.current || params.w || params.n || params.d) {
        updateParams({
          a: String(aRef.current),
          b: String(bRef.current),
          w: undefined,
          n: undefined,
          d: undefined,
        });
      }
    } else {
      const check = validateWholeFrac(params.w ?? '', params.n ?? '', params.d ?? '');
      if (
        !check.valid ||
        check.w !== wfWRef.current ||
        check.n !== wfNRef.current ||
        check.d !== wfDRef.current ||
        params.a ||
        params.b
      ) {
        updateParams({
          w: String(wfWRef.current),
          n: String(wfNRef.current),
          d: String(wfDRef.current),
          a: undefined,
          b: undefined,
        });
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync params.tab cleanly without calling updateParams or playSound
  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    tabRef.current = nextTab;
    setTab(nextTab);
    resetProgressForTabChange();
  }, [params.tab, resetProgressForTabChange]);

  // Sync external hash changes (mode + normalized problem params) without calling updateParams or playSound
  useEffect(() => {
    const incomingMode = parseMode(params.mode);
    if (incomingMode !== modeRef.current) {
      modeRef.current = incomingMode;
      setMode(incomingMode);
      setDemoPlaying(false);
      setDemoStep(0);
      setSpotlightIndex(null);
      setGFeedback(null);
      clearStepInputs();
      if (incomingMode === 'guided') setGuidedStepIdx(0);
      if (incomingMode === 'sprint') setSprintStepIdx(0);
    }

    const activeTab = parseTab(params.tab);
    if (activeTab === 'fair-share') {
      const fsCheck = validateFairShare(params.a ?? '', params.b ?? '');
      if (
        fsCheck.valid &&
        fsCheck.a !== undefined &&
        fsCheck.b !== undefined &&
        (fsCheck.a !== aRef.current || fsCheck.b !== bRef.current)
      ) {
        aRef.current = fsCheck.a;
        bRef.current = fsCheck.b;
        setA(fsCheck.a);
        setB(fsCheck.b);
        setDraftA(String(fsCheck.a));
        setDraftB(String(fsCheck.b));
        setRevealedBars(Array(fsCheck.a).fill(true));
        setShowSlices(true);
        setHighlightOne(true);
        resetProgressForTabChange();
      }
    } else {
      const wfCheck = validateWholeFrac(params.w ?? '', params.n ?? '', params.d ?? '');
      if (
        wfCheck.valid &&
        wfCheck.w !== undefined &&
        wfCheck.n !== undefined &&
        wfCheck.d !== undefined &&
        (wfCheck.w !== wfWRef.current || wfCheck.n !== wfNRef.current || wfCheck.d !== wfDRef.current)
      ) {
        wfWRef.current = wfCheck.w;
        wfNRef.current = wfCheck.n;
        wfDRef.current = wfCheck.d;
        setWfW(wfCheck.w);
        setWfN(wfCheck.n);
        setWfD(wfCheck.d);
        setDraftWfW(String(wfCheck.w));
        setDraftWfN(String(wfCheck.n));
        setDraftWfD(String(wfCheck.d));
        setRevealedGroups(Array(wfCheck.w).fill(true));
        setExploreShowWholeAnswer(true);
        resetProgressForTabChange();
      }
    }
  }, [params.mode, params.tab, params.a, params.b, params.w, params.n, params.d, clearStepInputs, resetProgressForTabChange]);

  // StrictMode-safe Demo Auto-Play timer using DEMO_SPEED_MS
  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= 2) {
      setDemoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = Math.min(2, demoStep + 1);
      setDemoStep(next);
      playSound(next >= 2 ? 'complete' : 'step');
    }, DEMO_SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(timer);
  }, [mode, demoPlaying, demoStep, demoSpeed, playSound]);

  // Demo keyboard shortcuts (← / →)
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        const next = Math.min(2, demoStep + 1);
        if (next !== demoStep) {
          setDemoStep(next);
          playSound(next >= 2 ? 'complete' : 'step');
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

  const applyFairShareProblem = useCallback(
    (nextA: number, nextB: number) => {
      aRef.current = nextA;
      bRef.current = nextB;
      setA(nextA);
      setB(nextB);
      setDraftA(String(nextA));
      setDraftB(String(nextB));
      setRevealedBars(Array(nextA).fill(true));
      setShowSlices(true);
      setHighlightOne(true);
      resetProgressForTabChange();
      updateParams({
        a: String(nextA),
        b: String(nextB),
        w: undefined,
        n: undefined,
        d: undefined,
      });
    },
    [resetProgressForTabChange, updateParams]
  );

  const applyWholeFracProblem = useCallback(
    (nextW: number, nextN: number, nextD: number) => {
      wfWRef.current = nextW;
      wfNRef.current = nextN;
      wfDRef.current = nextD;
      setWfW(nextW);
      setWfN(nextN);
      setWfD(nextD);
      setDraftWfW(String(nextW));
      setDraftWfN(String(nextN));
      setDraftWfD(String(nextD));
      setRevealedGroups(Array(nextW).fill(true));
      setExploreShowWholeAnswer(true);
      resetProgressForTabChange();
      updateParams({
        w: String(nextW),
        n: String(nextN),
        d: String(nextD),
        a: undefined,
        b: undefined,
      });
    },
    [resetProgressForTabChange, updateParams]
  );

  const handleLoadCustom = () => {
    if (tab === 'fair-share') {
      const check = validateFairShare(draftA, draftB);
      if (!check.valid || check.a === undefined || check.b === undefined) {
        playSound('nudge');
        setCustomError(check.error ?? 'Check your numbers.');
        return;
      }
      playSound('step');
      applyFairShareProblem(check.a, check.b);
    } else {
      const check = validateWholeFrac(draftWfW, draftWfN, draftWfD);
      if (!check.valid || check.w === undefined || check.n === undefined || check.d === undefined) {
        playSound('nudge');
        setCustomError(check.error ?? 'Check your numbers.');
        return;
      }
      playSound('step');
      applyWholeFracProblem(check.w, check.n, check.d);
    }
  };

  // Active step computation for Guided and Sprint
  const activeSteps = tab === 'fair-share' ? fairShareSteps : wholeFracSteps;
  const guidedComplete = guidedStepIdx >= activeSteps.length;
  const activeGuidedStep: FairShareStep | WholeFracStep | null = !guidedComplete
    ? activeSteps[guidedStepIdx]
    : null;

  const sprintComplete = sprintStepIdx >= activeSteps.length;
  const activeSprintStep: FairShareStep | WholeFracStep | null = !sprintComplete
    ? activeSteps[sprintStepIdx]
    : null;

  const activeStep = mode === 'sprint' ? activeSprintStep : activeGuidedStep;
  const isStepComplete = mode === 'sprint' ? sprintComplete : guidedComplete;

  const isWholeSimplify =
    activeStep?.phase === 'simplify' &&
    (tab === 'fair-share' ? fsSol.isWhole : wfSol.simplified.den === 1);
  const isMixedSimplify =
    activeStep?.phase === 'simplify' &&
    !isWholeSimplify &&
    (tab === 'fair-share' ? fsSol.isGreaterThanOne : wfSol.rawProduct.num >= wfSol.rawProduct.den);
  const isProperSimplify = activeStep?.phase === 'simplify' && !isWholeSimplify && !isMixedSimplify;

  const evaluateStepAnswer = useCallback(
    (step: FairShareStep | WholeFracStep): boolean => {
      if (step.phase === 'bars' || step.phase === 'slice' || step.phase === 'pieces' || step.phase === 'denominator') {
        if (!stepInput.trim()) return false;
        const val = Number.parseInt(stepInput.trim(), 10);
        return Number.isInteger(val) && val === step.expectedValue;
      }

      // simplify phase
      const targetFrac: Fraction = tab === 'fair-share' ? fsSol.simplified : wfSol.simplified;
      if (isWholeSimplify) {
        if (!stepInput.trim()) return false;
        const val = Number.parseInt(stepInput.trim(), 10);
        return Number.isInteger(val) && val === targetFrac.num;
      }

      if (isMixedSimplify) {
        if (!simpWholeIn.trim() || !simpNumIn.trim() || !simpDenIn.trim()) return false;
        const uw = Number.parseInt(simpWholeIn.trim(), 10);
        const un = Number.parseInt(simpNumIn.trim(), 10);
        const ud = Number.parseInt(simpDenIn.trim(), 10);
        const expectedMixed = toMixedNumber(targetFrac);
        return (
          Number.isInteger(uw) &&
          Number.isInteger(un) &&
          Number.isInteger(ud) &&
          uw === expectedMixed.whole &&
          un === expectedMixed.num &&
          ud === expectedMixed.den
        );
      }

      // proper fraction simplify
      if (!simpNumIn.trim() || !simpDenIn.trim()) return false;
      const un = Number.parseInt(simpNumIn.trim(), 10);
      const ud = Number.parseInt(simpDenIn.trim(), 10);
      return Number.isInteger(un) && Number.isInteger(ud) && un === targetFrac.num && ud === targetFrac.den;
    },
    [stepInput, simpWholeIn, simpNumIn, simpDenIn, tab, fsSol.simplified, wfSol.simplified, isWholeSimplify, isMixedSimplify]
  );

  const buildDiagnosticForStep = useCallback(
    (step: FairShareStep | WholeFracStep): string => {
      const parsedSingle = stepInput.trim() ? Number.parseInt(stepInput.trim(), 10) : null;
      const parsedWhole = simpWholeIn.trim() ? Number.parseInt(simpWholeIn.trim(), 10) : null;
      const parsedNum = simpNumIn.trim() ? Number.parseInt(simpNumIn.trim(), 10) : null;
      const parsedDen = simpDenIn.trim() ? Number.parseInt(simpDenIn.trim(), 10) : null;

      if (tab === 'fair-share') {
        const fsStep = step as FairShareStep;
        return getFairShareStepFeedback(
          fsSol,
          fsStep,
          fsStep.phase === 'simplify' ? (isWholeSimplify ? parsedSingle : parsedWhole) : null,
          fsStep.phase === 'bars' ? parsedSingle : fsStep.phase === 'simplify' ? parsedNum : null,
          fsStep.phase === 'slice' ? parsedSingle : fsStep.phase === 'simplify' ? parsedDen : null
        );
      }

      const wfStep = step as WholeFracStep;
      return getWholeFracStepFeedback(
        wfSol,
        wfStep,
        wfStep.phase === 'simplify' ? (isWholeSimplify ? parsedSingle : parsedWhole) : null,
        wfStep.phase === 'pieces' ? parsedSingle : wfStep.phase === 'simplify' ? parsedNum : null,
        wfStep.phase === 'denominator' ? parsedSingle : wfStep.phase === 'simplify' ? parsedDen : null
      );
    },
    [stepInput, simpWholeIn, simpNumIn, simpDenIn, tab, fsSol, wfSol, isWholeSimplify]
  );

  const handleCheck = useCallback(
    (isSprint = false) => {
      const currentIdx = isSprint ? sprintStepIdx : guidedStepIdx;
      const step = activeSteps[currentIdx];
      if (!step) return;

      // Require non-empty inputs before grading
      if (
        (step.phase !== 'simplify' || isWholeSimplify) &&
        !stepInput.trim()
      ) {
        playSound('nudge');
        setGFeedback({ kind: 'err', text: 'Type a number or tap a row in the helper first!' });
        return;
      }
      if (isMixedSimplify && (!simpWholeIn.trim() || !simpNumIn.trim() || !simpDenIn.trim())) {
        playSound('nudge');
        setGFeedback({ kind: 'err', text: 'Fill in the whole number, numerator, and denominator boxes!' });
        return;
      }
      if (isProperSimplify && (!simpNumIn.trim() || !simpDenIn.trim())) {
        playSound('nudge');
        setGFeedback({ kind: 'err', text: 'Fill in both the numerator and denominator boxes!' });
        return;
      }

      const ok = evaluateStepAnswer(step);
      const nextIdx = currentIdx + 1;
      const finished = nextIdx >= activeSteps.length;

      if (ok) {
        playSound(finished ? 'complete' : 'correct');
        clearStepInputs();
        setSpotlightIndex(null);

        if (isSprint) {
          setSprintStepIdx(nextIdx);
          setSprintStats((prev) => ({
            score: prev.score + (finished ? 25 : 15),
            streak: finished ? prev.streak + 1 : prev.streak,
            attempts: prev.attempts + 1,
            correct: prev.correct + 1,
            solved: finished ? prev.solved + 1 : prev.solved,
          }));
        } else {
          setGuidedStepIdx(nextIdx);
        }

        const successText = finished
          ? tab === 'fair-share'
            ? fsSol.narration
            : wfSol.narration
          : step.narration;
        setGFeedback({ kind: 'ok', text: successText });
      } else {
        playSound('nudge');
        if (isSprint) {
          setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
        }
        setGFeedback({
          kind: 'err',
          text: buildDiagnosticForStep(step),
        });
      }
    },
    [
      sprintStepIdx,
      guidedStepIdx,
      activeSteps,
      isWholeSimplify,
      isMixedSimplify,
      isProperSimplify,
      stepInput,
      simpWholeIn,
      simpNumIn,
      simpDenIn,
      evaluateStepAnswer,
      playSound,
      clearStepInputs,
      tab,
      fsSol,
      wfSol,
      buildDiagnosticForStep,
    ]
  );

  const handleGuidedShowStep = () => {
    if (!activeGuidedStep) return;
    const nextIdx = Math.min(activeSteps.length, guidedStepIdx + 1);
    const finished = nextIdx >= activeSteps.length;
    playSound(finished ? 'complete' : 'step');
    setGuidedStepIdx(nextIdx);
    clearStepInputs();
    setSpotlightIndex(null);
    setGFeedback({
      kind: 'info',
      text: finished
        ? `${activeGuidedStep.narration} ${tab === 'fair-share' ? fsSol.narration : wfSol.narration}`
        : activeGuidedStep.narration,
    });
  };

  const nextProblem = (targetTab: SubTab = tab) => {
    playSound('click');
    if (targetTab === 'fair-share') {
      const next = generateFairShareProblem(`${a}/${b}`);
      applyFairShareProblem(next.a, next.b);
    } else {
      const next = generateWholeFracProblem(`${wfW}x${wfN}/${wfD}`);
      applyWholeFracProblem(next.w, next.n, next.d);
    }
  };

  // Wire global On-Screen Keypad to active Guided / Sprint input
  useEffect(() => {
    if ((mode !== 'guided' && mode !== 'sprint') || isStepComplete || !activeStep) {
      registerKeypadHandler(null);
      return;
    }

    const isSprint = mode === 'sprint';
    const singleBox = activeStep.phase !== 'simplify' || isWholeSimplify;

    registerKeypadHandler((key: KeypadKey) => {
      if (key === 'ENTER') {
        handleCheck(isSprint);
        return;
      }
      if (singleBox) {
        if (key === 'BACKSPACE') setStepInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setStepInput('');
        else if (key !== '.') setStepInput((v) => (v.length < 3 ? v + key : v));
        return;
      }

      const targetField =
        isProperSimplify && activeSimplifyField === 'whole' ? 'num' : activeSimplifyField;
      if (key === 'BACKSPACE') {
        if (targetField === 'whole') setSimpWholeIn((v) => v.slice(0, -1));
        else if (targetField === 'num') setSimpNumIn((v) => v.slice(0, -1));
        else setSimpDenIn((v) => v.slice(0, -1));
      } else if (key === 'CLEAR') {
        if (targetField === 'whole') setSimpWholeIn('');
        else if (targetField === 'num') setSimpNumIn('');
        else setSimpDenIn('');
      } else if (key !== '.') {
        if (targetField === 'whole') setSimpWholeIn((v) => (v.length < 2 ? v + key : v));
        else if (targetField === 'num') setSimpNumIn((v) => (v.length < 3 ? v + key : v));
        else setSimpDenIn((v) => (v.length < 3 ? v + key : v));
      }
    });

    return () => registerKeypadHandler(null);
  }, [
    mode,
    isStepComplete,
    activeStep,
    isWholeSimplify,
    isProperSimplify,
    activeSimplifyField,
    handleCheck,
    registerKeypadHandler,
  ]);

  // Explore click-to-reveal handlers
  const handleToggleExploreBar = (idx: number) => {
    playSound('click');
    setRevealedBars((prev) => prev.map((v, i) => (i === idx ? !v : v)));
    setSpotlightIndex((prev) => (prev === idx ? null : idx));
  };

  const handleToggleExploreGroup = (groupIdx: number) => {
    playSound('click');
    setRevealedGroups((prev) => {
      const next = prev.map((v, i) => (i === groupIdx ? !v : v));
      setExploreShowWholeAnswer(next.every(Boolean));
      return next;
    });
    setSpotlightIndex((prev) => (prev === groupIdx ? null : groupIdx));
  };

  const handleRevealAllExplore = (visible: boolean) => {
    playSound(visible ? 'step' : 'click');
    setSpotlightIndex(null);
    if (tab === 'fair-share') {
      setRevealedBars(Array(a).fill(visible));
      setShowSlices(visible);
      setHighlightOne(visible);
    } else {
      setRevealedGroups(Array(wfW).fill(visible));
      setExploreShowWholeAnswer(visible);
    }
  };

  const handleHelperSelect = (idx: number, fillValue: number) => {
    playSound('click');
    if (mode === 'guided' && activeGuidedStep) {
      if (activeGuidedStep.phase !== 'simplify') {
        setStepInput(String(fillValue));
        setGFeedback({
          kind: 'info',
          text: `Selected ${fillValue} from the helper. Press Check!`,
        });
        window.setTimeout(() => stepInputRef.current?.focus(), 20);
        return;
      }
    }
    // Explore, Demo, or Guided simplify step: spotlight bar/group on SVG
    setSpotlightIndex((prev) => (prev === idx ? null : idx));
  };

  // Speech / narration strings
  const demoNarration =
    mode === 'demo'
      ? tab === 'fair-share'
        ? demoStep === 0
          ? `Start with ${a} whole sandwich${a === 1 ? '' : 'es'} to share equally among ${b} people.`
          : demoStep === 1
            ? `Slice each sandwich into ${b} equal pieces (so each piece is 1/${b}).`
            : fsSol.narration
        : demoStep === 0
          ? `Start with ${wfW} equal ${wfW === 1 ? 'group' : 'groups'} of ${wfN}/${wfD}. Click Next to multiply.`
          : demoStep === 1
            ? `Multiply whole × numerator (${wfW} × ${wfN} = ${wfW * wfN}) and keep the denominator ${wfD}.`
            : wfSol.narration
      : null;

  const guidedPrompt =
    mode === 'guided' || mode === 'sprint'
      ? activeStep
        ? `${activeStep.promptTitle}. ${activeStep.promptTip}`
        : tab === 'fair-share'
          ? `Complete! ${fsSol.narration}`
          : `Complete! ${wfSol.narration}`
      : null;

  const exploreSummary =
    mode === 'explore'
      ? tab === 'fair-share'
        ? revealedBars.every(Boolean) && showSlices && highlightOne
          ? fsSol.narration
          : `Teacher Sandbox: ${a} sandwich${a === 1 ? '' : 'es'} shared among ${b} people. Tap any bar or Reveal All to model fair shares.`
        : revealedGroups.every(Boolean) && exploreShowWholeAnswer
          ? wfSol.narration
          : `Teacher Sandbox: ${wfW} ${wfW === 1 ? 'copy' : 'copies'} of ${wfN}/${wfD}. Tap any copy chip or Reveal All to build the product.`
      : null;

  const activeFeedbackText =
    mode === 'guided' || mode === 'sprint' ? (gFeedback?.text ?? null) : null;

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

  // Guided / Sprint SVG configuration (non-spoiling for future steps!)
  const getGuidedOrSprintSvgProps = () => {
    const idx = mode === 'sprint' ? sprintStepIdx : guidedStepIdx;
    const done = mode === 'sprint' ? sprintComplete : guidedComplete;

    if (tab === 'fair-share') {
      if (done) {
        return { showSlices: true, highlightPerson: true };
      }
      if (idx === 0) {
        return {
          showSlices: false,
          highlightPerson: false,
          captionOverride: `${a} whole bar${a === 1 ? '' : 's'} — how many wholes go on top?`,
        };
      }
      if (idx === 1) {
        return {
          showSlices: true,
          highlightPerson: false,
          captionOverride: 'Count how many equal slices each bar is cut into',
        };
      }
      return {
        showSlices: true,
        highlightPerson: true,
        captionOverride: `1 person gets ${a}/${b} — rewrite in simplest or mixed form`,
      };
    }

    // whole-frac
    if (done) {
      return { visibleGroups: wfW, revealAnswer: true };
    }
    if (idx === 0) {
      return {
        visibleGroups: wfW,
        revealAnswer: false,
        captionOverride: `${wfW} ${wfW === 1 ? 'copy' : 'copies'} of ${wfN}/${wfD} — count all shaded ${
          wfW * wfN === 1 ? 'piece' : 'pieces'
        }`,
      };
    }
    if (idx === 1) {
      return {
        visibleGroups: wfW,
        revealAnswer: false,
        captionOverride: `${wfW * wfN} shaded ${
          wfW * wfN === 1 ? 'piece' : 'pieces'
        } — what stays on the bottom?`,
      };
    }
    return {
      visibleGroups: wfW,
      revealAnswer: false,
      captionOverride: `${wfW * wfN}/${wfD} shaded — write in simplest or mixed form`,
    };
  };

  const renderCustomLoaderBar = (prefixLabel: string) => (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
        {prefixLabel}:
      </span>
      {tab === 'fair-share' ? (
        <>
          <input
            type="text"
            inputMode="numeric"
            value={draftA}
            onChange={(e) => setDraftA(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
            aria-label="Sandwiches (1 to 8)"
            className="tabular-nums h-[38px] w-14 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-extrabold focus-visible:ring-3 focus-visible:ring-teal-700/45"
          />
          <span className="font-black text-[var(--ink-muted)]">÷</span>
          <input
            type="text"
            inputMode="numeric"
            value={draftB}
            onChange={(e) => setDraftB(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
            aria-label="People sharing (2 to 8)"
            className="tabular-nums h-[38px] w-14 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-extrabold focus-visible:ring-3 focus-visible:ring-teal-700/45"
          />
        </>
      ) : (
        <>
          <input
            type="text"
            inputMode="numeric"
            value={draftWfW}
            onChange={(e) => setDraftWfW(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
            aria-label="Whole number (1 to 6)"
            className="tabular-nums h-[38px] w-12 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-extrabold focus-visible:ring-3 focus-visible:ring-teal-700/45"
          />
          <span className="font-black text-[var(--ink-muted)]">×</span>
          <input
            type="text"
            inputMode="numeric"
            value={draftWfN}
            onChange={(e) => setDraftWfN(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
            aria-label="Fraction numerator"
            className="tabular-nums h-[38px] w-12 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-extrabold focus-visible:ring-3 focus-visible:ring-teal-700/45"
          />
          <span className="font-black text-[var(--ink-muted)]">/</span>
          <input
            type="text"
            inputMode="numeric"
            value={draftWfD}
            onChange={(e) => setDraftWfD(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
            aria-label="Fraction denominator (2 to 8)"
            className="tabular-nums h-[38px] w-12 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-extrabold focus-visible:ring-3 focus-visible:ring-teal-700/45"
          />
        </>
      )}
      <button
        type="button"
        onClick={handleLoadCustom}
        className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
      >
        Load
      </button>
    </div>
  );

  const renderStepInputControls = (isSprint: boolean) => {
    if (!activeStep) return null;
    const singleBox = activeStep.phase !== 'simplify' || isWholeSimplify;

    return (
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {singleBox ? (
          <input
            ref={stepInputRef}
            type="text"
            inputMode="numeric"
            value={stepInput}
            onChange={(e) => setStepInput(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handleCheck(isSprint)}
            placeholder="?"
            aria-label={activeStep.promptTitle}
            className="tabular-nums h-11 w-20 rounded-xl border-2 border-teal-700 bg-white text-center text-lg font-black text-[var(--ink)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
          />
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border border-teal-200 bg-white px-3 py-2">
            {isMixedSimplify && (
              <input
                ref={simpWholeRef}
                type="text"
                inputMode="numeric"
                value={simpWholeIn}
                onFocus={() => setActiveSimplifyField('whole')}
                onChange={(e) => setSimpWholeIn(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && handleCheck(isSprint)}
                placeholder="W"
                aria-label="Whole number part"
                className={`tabular-nums h-11 w-14 rounded-xl border-2 bg-white text-center text-lg font-black focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  activeSimplifyField === 'whole' ? 'border-teal-700 ring-2 ring-teal-600/20' : 'border-teal-600/60'
                }`}
              />
            )}
            <div className="flex flex-col items-center">
              <input
                ref={simpNumRef}
                type="text"
                inputMode="numeric"
                value={simpNumIn}
                onFocus={() => setActiveSimplifyField('num')}
                onChange={(e) => setSimpNumIn(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && handleCheck(isSprint)}
                placeholder="top"
                aria-label="Simplified numerator"
                className={`tabular-nums h-11 w-16 rounded-xl border-2 bg-white text-center text-lg font-black focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  activeSimplifyField === 'num' ? 'border-teal-700 ring-2 ring-teal-600/20' : 'border-teal-600/60'
                }`}
              />
              <div className="my-1 h-[3px] w-16 rounded-full bg-slate-800" />
              <input
                type="text"
                inputMode="numeric"
                value={simpDenIn}
                onFocus={() => setActiveSimplifyField('den')}
                onChange={(e) => setSimpDenIn(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && handleCheck(isSprint)}
                placeholder="bot"
                aria-label="Simplified denominator"
                className={`tabular-nums h-11 w-16 rounded-xl border-2 bg-white text-center text-lg font-black focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                  activeSimplifyField === 'den' ? 'border-teal-700 ring-2 ring-teal-600/20' : 'border-teal-600/60'
                }`}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => handleCheck(isSprint)}
          className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
        >
          Check
        </button>

        {!isSprint ? (
          <button
            type="button"
            onClick={handleGuidedShowStep}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
            Show Step
          </button>
        ) : (
          <button
            type="button"
            onClick={() => nextProblem()}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900 focus-visible:ring-3 focus-visible:ring-teal-700/45"
          >
            New Problem
          </button>
        )}
      </div>
    );
  };

  // Build equation status chip for Explore / Guided
  const renderExploreEquationSummary = () => {
    if (tab === 'fair-share') {
      const allBars = revealedBars.every(Boolean);
      const resultLabel =
        allBars && showSlices && highlightOne
          ? `${a}/${b}${fsSol.mixedLabel !== `${a}/${b}` ? ` = ${fsSol.mixedLabel}` : ''}`
          : allBars && showSlices
            ? `${a}/${b}`
            : '?';
      return (
        <div className="flex flex-wrap items-center gap-1.5 text-base font-black sm:text-lg">
          <span className="role-slate tabular-nums rounded-lg border px-2.5 py-0.5">{a}</span>
          <span className="text-[var(--ink-soft)]">÷</span>
          <span className="role-amber tabular-nums rounded-lg border px-2.5 py-0.5">{b}</span>
          <span className="text-[var(--ink-soft)]">=</span>
          <span className="role-emerald tabular-nums rounded-lg border px-2.5 py-0.5">{resultLabel}</span>
        </div>
      );
    }

    const allGroups = revealedGroups.every(Boolean);
    const resultLabel =
      allGroups && exploreShowWholeAnswer
        ? `${wfW * wfN}/${wfD}${wfSol.mixedLabel !== `${wfW * wfN}/${wfD}` ? ` = ${wfSol.mixedLabel}` : ''}`
        : '?';
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-base font-black sm:text-lg">
        <span className="role-amber tabular-nums rounded-lg border px-2.5 py-0.5">{wfW}</span>
        <span className="text-[var(--ink-soft)]">×</span>
        <span className="role-slate tabular-nums rounded-lg border px-2.5 py-0.5">
          {wfN}/{wfD}
        </span>
        <span className="text-[var(--ink-soft)]">=</span>
        <span className="role-emerald tabular-nums rounded-lg border px-2.5 py-0.5">{resultLabel}</span>
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          modeRef.current = m;
          setMode(m);
          setDemoPlaying(false);
          setDemoStep(0);
          setGFeedback(null);
          setGuidedStepIdx(0);
          setSprintStepIdx(0);
          setSpotlightIndex(null);
          clearStepInputs();
          if (tab === 'fair-share') {
            updateParams({
              mode: m,
              tab: 'fair-share',
              a: String(a),
              b: String(b),
              w: undefined,
              n: undefined,
              d: undefined,
            });
          } else {
            updateParams({
              mode: m,
              tab: 'whole-frac',
              w: String(wfW),
              n: String(wfN),
              d: String(wfD),
              a: undefined,
              b: undefined,
            });
          }
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
          {(
            [
              { id: 'fair-share', label: 'Fair Share (a ÷ b = a/b)' },
              { id: 'whole-frac', label: 'Whole × Fraction' },
            ] as Array<{ id: SubTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              onClick={() => {
                playSound('click');
                tabRef.current = item.id;
                setTab(item.id);
                resetProgressForTabChange();
                if (item.id === 'fair-share') {
                  updateParams({
                    tab: 'fair-share',
                    a: String(a),
                    b: String(b),
                    w: undefined,
                    n: undefined,
                    d: undefined,
                  });
                } else {
                  updateParams({
                    tab: 'whole-frac',
                    w: String(wfW),
                    n: String(wfN),
                    d: String(wfD),
                    a: undefined,
                    b: undefined,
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
          {tab === 'fair-share' ? (
            <QuickTipCard
              title="Fractions as Quotients"
              steps={[
                { label: 'Spot the Division', detail: 'a ÷ b always becomes the fraction a/b (top ÷ bottom).', roleClass: 'role-slate' },
                { label: 'Slice Equally', detail: 'Cut every whole bar into b equal pieces so 1 person gets a pieces.', roleClass: 'role-amber' },
                { label: 'Simplify or Regroup', detail: 'Write improper fractions as mixed numbers when numerator > denominator.', roleClass: 'role-emerald' },
              ]}
              commonMistake="Don't flip the fraction! The number being shared (dividend) always goes on TOP."
            />
          ) : (
            <QuickTipCard
              title="Whole × Fraction"
              steps={[
                { label: 'Picture Equal Groups', detail: 'w × n/d means w equal copies of n/d placed together.', roleClass: 'role-slate' },
                { label: 'Multiply the Numerator', detail: 'Multiply whole × numerator (w × n) to count the total shaded pieces.', roleClass: 'role-amber' },
                { label: 'Keep the Denominator', detail: 'Piece size (d) stays the same! Simplify or regroup into mixed numbers.', roleClass: 'role-emerald' },
              ]}
              commonMistake="Don't multiply the denominator by the whole number! Only multiply the numerator (how many pieces), not the piece size."
            />
          )}
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              tab === 'fair-share'
                ? { kind: 'fractions-division', sub: 'fair-share', a, b }
                : { kind: 'fractions-division', sub: 'whole-frac', w: wfW, n: wfN, d: wfD }
            )}
          />
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets */}
        {mode !== 'sprint' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
            {tab === 'fair-share'
              ? FAIR_SHARE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      applyFairShareProblem(p.a, p.b);
                    }}
                    className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                      a === p.a && b === p.b
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-[var(--border-warm)] bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))
              : WHOLE_FRAC_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      applyWholeFracProblem(p.w, p.n, p.d);
                    }}
                    className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                      wfW === p.w && wfN === p.n && wfD === p.d
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-[var(--border-warm)] bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
          </div>
        )}

        {/* ==================== MODE 1: SANDBOX / EXPLORE ==================== */}
        {mode === 'explore' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {renderCustomLoaderBar('Problem')}

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleRevealAllExplore(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Reveal All
                </button>
                <button
                  type="button"
                  onClick={() => handleRevealAllExplore(false)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide All
                </button>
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
                  Share Helper
                </button>
              </div>
            </div>

            {customError && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {customError}
              </div>
            )}

            {tab === 'fair-share' ? (
              <>
                <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold">
                      <span>Sandwiches (a)</span>
                      <span className="tabular-nums text-teal-800">{a}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      value={a}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        applyFairShareProblem(v, b);
                      }}
                      aria-label="Sandwiches (a)"
                      className="w-full accent-teal-700"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold">
                      <span>People sharing (b)</span>
                      <span className="tabular-nums text-amber-800">{b}</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={8}
                      value={b}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        applyFairShareProblem(a, v);
                      }}
                      aria-label="People sharing (b)"
                      className="w-full accent-amber-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 py-2.5">
                  {renderExploreEquationSummary()}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={showSlices}
                      onClick={() => {
                        playSound('click');
                        setShowSlices((v) => !v);
                      }}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                        showSlices ? 'border-amber-400 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                      }`}
                    >
                      Slice into {DENOM_NAMES[b] ?? `${b}ths`}
                    </button>
                    <button
                      type="button"
                      aria-pressed={highlightOne}
                      onClick={() => {
                        playSound('click');
                        setHighlightOne((v) => !v);
                      }}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                        highlightOne ? 'border-emerald-400 bg-emerald-100 text-emerald-950' : 'border-[var(--border-warm)] bg-white'
                      }`}
                    >
                      Highlight 1 Person
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold">
                      <span>Whole (w)</span>
                      <span className="tabular-nums text-teal-800">{wfW}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      value={wfW}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        applyWholeFracProblem(v, wfN, wfD);
                      }}
                      aria-label="Whole number (w)"
                      className="w-full accent-teal-700"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold">
                      <span>Numerator</span>
                      <span className="tabular-nums text-amber-800">{wfN}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={Math.max(1, wfD - 1)}
                      value={wfN}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        applyWholeFracProblem(wfW, v, wfD);
                      }}
                      aria-label="Fraction numerator"
                      className="w-full accent-amber-500"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold">
                      <span>Denominator</span>
                      <span className="tabular-nums text-indigo-800">{wfD}</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={8}
                      value={wfD}
                      onChange={(e) => {
                        const d = Number(e.target.value);
                        const nextN = wfN >= d ? d - 1 : wfN;
                        applyWholeFracProblem(wfW, nextN, d);
                      }}
                      aria-label="Fraction denominator"
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 py-2.5">
                  {renderExploreEquationSummary()}
                  <span className="text-xs font-semibold text-[var(--ink-muted)]">
                    <strong>Teacher Sandbox:</strong> Tap any copy chip or piece to reveal or hide it.
                  </span>
                </div>
              </>
            )}

            <div className={`grid gap-4 ${showHelper ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0 space-y-3">
                {tab === 'fair-share' ? (
                  <EqualShareBarsSvg
                    fairShare={fsSol}
                    showSlices={showSlices}
                    highlightPerson={highlightOne}
                    revealedBars={revealedBars}
                    onToggleBar={handleToggleExploreBar}
                    spotlightIndex={spotlightIndex}
                  />
                ) : (
                  <EqualShareBarsSvg
                    wholeFrac={wfSol}
                    revealedGroups={revealedGroups}
                    onToggleGroup={handleToggleExploreGroup}
                    revealAnswer={exploreShowWholeAnswer && revealedGroups.every(Boolean)}
                    spotlightIndex={spotlightIndex}
                  />
                )}

                <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950">
                  <span>{exploreSummary}</span>
                  <SpeakButton text={exploreSummary} />
                </div>
              </div>

              {showHelper && (
                <FractionShareHelper
                  tab={tab}
                  fairShare={fsSol}
                  wholeFrac={wfSol}
                  mode="demo"
                  spotlightIndex={spotlightIndex}
                  onSelectRow={handleHelperSelect}
                  onHide={() => setShowHelper(false)}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== MODE 2: STEP-THROUGH DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {renderCustomLoaderBar('Problem')}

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
                Share Helper
              </button>
            </div>

            {customError && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {customError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    setDemoPlaying(false);
                    const prev = Math.max(0, demoStep - 1);
                    if (prev !== demoStep) {
                      setDemoStep(prev);
                      playSound('click');
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= 2}
                  onClick={() => {
                    setDemoPlaying(false);
                    const next = Math.min(2, demoStep + 1);
                    if (next !== demoStep) {
                      setDemoStep(next);
                      playSound(next >= 2 ? 'complete' : 'step');
                    }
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
                    if (demoStep >= 2) {
                      setDemoStep(0);
                      setDemoPlaying(true);
                    } else {
                      setDemoPlaying((p) => !p);
                    }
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
                  aria-label="Reset demo steps"
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as DemoSpeed[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={demoSpeed === s}
                      onClick={() => setDemoSpeed(s)}
                      className={`min-h-[44px] rounded-md px-2.5 py-0.5 capitalize focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                        demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / 2
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            <div className={`grid gap-4 ${showHelper ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0">
                {tab === 'fair-share' ? (
                  <EqualShareBarsSvg
                    fairShare={fsSol}
                    showSlices={demoStep >= 1}
                    highlightPerson={demoStep >= 2}
                    spotlightIndex={spotlightIndex}
                  />
                ) : (
                  <EqualShareBarsSvg
                    wholeFrac={wfSol}
                    visibleGroups={demoStep === 0 ? 1 : wfW}
                    revealAnswer={demoStep >= 2}
                    spotlightIndex={spotlightIndex}
                  />
                )}
              </div>

              {showHelper && (
                <FractionShareHelper
                  tab={tab}
                  fairShare={fsSol}
                  wholeFrac={wfSol}
                  mode="demo"
                  spotlightIndex={spotlightIndex}
                  onSelectRow={handleHelperSelect}
                  onHide={() => setShowHelper(false)}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== MODE 3 & 4: GUIDED & SPRINT ==================== */}
        {(mode === 'guided' || mode === 'sprint') && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {mode === 'guided' ? (
                renderCustomLoaderBar('Problem')
              ) : (
                <div className="text-xs font-extrabold uppercase tracking-wide text-teal-800">
                  Multi-Step Sprint Challenge
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {mode === 'guided' ? (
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
                    Share Helper
                  </button>
                ) : (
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
                    Share Peek
                  </button>
                )}
              </div>
            </div>

            {customError && mode === 'guided' && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {customError}
              </div>
            )}

            {/* Problem Headline + Step Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 py-2.5">
              <div className="tabular-nums text-xl font-black text-[var(--ink)] sm:text-2xl">
                {tab === 'fair-share' ? `${a} ÷ ${b}` : `${wfW} × ${wfN}/${wfD}`}
                {' = '}
                <span className="role-emerald rounded-lg border px-2 py-0.5 text-lg">
                  {isStepComplete
                    ? tab === 'fair-share'
                      ? fsSol.mixedLabel
                      : wfSol.mixedLabel
                    : '?'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                {activeSteps.map((s, idx) => {
                  const curIdx = mode === 'sprint' ? sprintStepIdx : guidedStepIdx;
                  const isCurrent = !isStepComplete && curIdx === idx;
                  const isDone = curIdx > idx;
                  return (
                    <span
                      key={s.phase}
                      className={`rounded-full border px-2.5 py-1 transition ${
                        isCurrent
                          ? 'border-teal-600 bg-teal-100 text-teal-950 shadow-xs'
                          : isDone
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)]'
                      }`}
                    >
                      {idx + 1}.{' '}
                      {s.phase === 'bars'
                        ? 'Top (Wholes)'
                        : s.phase === 'slice'
                          ? 'Bottom (Slices)'
                          : s.phase === 'pieces'
                            ? 'Total Pieces'
                            : s.phase === 'denominator'
                              ? 'Denominator'
                              : 'Simplify / Mixed'}
                    </span>
                  );
                })}
              </div>
            </div>

            {(() => {
              const showRightHelper = mode === 'guided' ? showHelper : sprintPeek;
              const svgProps = getGuidedOrSprintSvgProps();

              return (
                <div className={`grid gap-4 ${showRightHelper ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
                  <div className="min-w-0 space-y-3">
                    {tab === 'fair-share' ? (
                      <EqualShareBarsSvg
                        fairShare={fsSol}
                        showSlices={svgProps.showSlices}
                        highlightPerson={svgProps.highlightPerson}
                        spotlightIndex={spotlightIndex}
                        captionOverride={svgProps.captionOverride}
                      />
                    ) : (
                      <EqualShareBarsSvg
                        wholeFrac={wfSol}
                        visibleGroups={svgProps.visibleGroups}
                        revealAnswer={svgProps.revealAnswer}
                        spotlightIndex={spotlightIndex}
                        captionOverride={svgProps.captionOverride}
                      />
                    )}

                    {/* Active Step Prompt Bar */}
                    {!isStepComplete && activeStep ? (
                      <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
                        <div className="text-center">
                          <div className="flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-800">
                            <span>{activeStep.promptTitle}</span>
                            <SpeakButton text={guidedPrompt} />
                          </div>
                          <div className="mt-1 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                            {activeStep.promptTip}
                          </div>
                        </div>

                        {renderStepInputControls(mode === 'sprint')}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                            Complete!
                          </div>
                          <div className="mt-1 text-sm font-bold text-emerald-950">
                            {tab === 'fair-share' ? fsSol.narration : wfSol.narration}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => nextProblem()}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                        >
                          <Dices className="h-4 w-4" />
                          Next Problem →
                        </button>
                      </div>
                    )}

                    {gFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                          gFeedback.kind === 'ok'
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                            : gFeedback.kind === 'info'
                              ? 'border-amber-300 bg-amber-50 text-amber-950'
                              : 'border-rose-300 bg-rose-50 text-rose-900'
                        }`}
                      >
                        <span>
                          {gFeedback.kind === 'ok' && <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" />}
                          {gFeedback.text}
                        </span>
                        <SpeakButton text={gFeedback.text} />
                      </div>
                    )}
                  </div>

                  {showRightHelper && (
                    <FractionShareHelper
                      tab={tab}
                      fairShare={fsSol}
                      wholeFrac={wfSol}
                      mode={mode === 'sprint' ? 'peek' : 'guided'}
                      activeStepPhase={activeStep?.phase ?? null}
                      spotlightIndex={spotlightIndex}
                      onSelectRow={mode === 'guided' ? handleHelperSelect : undefined}
                      onHide={() => (mode === 'sprint' ? setSprintPeek(false) : setShowHelper(false))}
                    />
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
