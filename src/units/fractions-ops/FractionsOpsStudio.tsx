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
import type { Fraction } from '../../math/fractions.ts';
import {
  AREA_FRAC_PRESETS,
  buildAreaOpsSteps,
  buildScalingSteps,
  buildUnitDivSteps,
  checkAreaStepAnswer,
  checkUnitDivStepAnswer,
  generateRandomAreaFraction,
  generateRandomScaling,
  generateRandomUnitDiv,
  getAreaStepFeedback,
  getScalingStepFeedback,
  getUnitDivStepFeedback,
  SCALING_PRESETS,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
  UNIT_DIV_PRESETS,
  validateAreaFractions,
  validateScalingInput,
  validateUnitDivInput,
} from '../../math/fractionsOps.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { FractionAreaGridSvg, type AreaGridPart } from './components/FractionAreaGridSvg.tsx';
import { FractionOpsHelper } from './components/FractionOpsHelper.tsx';
import { ScalingNumberLineSvg, type ScalingSvgPart } from './components/ScalingNumberLineSvg.tsx';
import { UnitFractionDivSvg, type UnitDivSvgPart } from './components/UnitFractionDivSvg.tsx';
import { buildFractionsOpsWorksheet } from './worksheet.ts';

type SubTab = 'area' | 'scaling' | 'unit-div';

function parseTab(raw?: string): SubTab {
  if (raw === 'scaling' || raw === 'unit-div' || raw === 'area') return raw;
  return 'area';
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Factor A', swatchClass: 'role-indigo' },
  { label: 'Factor B', swatchClass: 'role-amber' },
  { label: 'Overlap / Result', swatchClass: 'role-emerald' },
  { label: 'Shrink (<1)', swatchClass: 'role-rose' },
];

interface FractionsOpsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseInitialArea(params: Record<string, string>): { a: Fraction; b: Fraction } {
  const check = validateAreaFractions(params.an ?? '', params.ad ?? '', params.bn ?? '', params.bd ?? '');
  if (check.valid && check.a && check.b) {
    return { a: check.a, b: check.b };
  }
  return { a: AREA_FRAC_PRESETS[0].a, b: AREA_FRAC_PRESETS[0].b };
}

function parseInitialScaling(params: Record<string, string>): { startValue: string; factor: Fraction } {
  const check = validateScalingInput(params.sv ?? '', params.fn ?? '', params.fd ?? '');
  if (check.valid && check.startValue && check.factor) {
    return { startValue: check.startValue, factor: check.factor };
  }
  return { startValue: SCALING_PRESETS[0].startValue, factor: SCALING_PRESETS[0].factor };
}

function parseInitialUnitDiv(params: Record<string, string>): {
  kind: 'whole-by-unit' | 'unit-by-whole';
  whole: number;
  unitDen: number;
} {
  const check = validateUnitDivInput(params.dk ?? '', params.dw ?? '', params.dd ?? '');
  if (check.valid && check.kind && check.whole && check.unitDen) {
    return { kind: check.kind, whole: check.whole, unitDen: check.unitDen };
  }
  return {
    kind: UNIT_DIV_PRESETS[0].kind,
    whole: UNIT_DIV_PRESETS[0].whole,
    unitDen: UNIT_DIV_PRESETS[0].unitDen,
  };
}

function buildTabParamsPatch(
  targetTab: SubTab,
  area: { a: Fraction; b: Fraction },
  scaling: { startValue: string; factor: Fraction },
  unitDiv: { kind: 'whole-by-unit' | 'unit-by-whole'; whole: number; unitDen: number }
): Record<string, string | undefined> {
  if (targetTab === 'area') {
    return {
      tab: 'area',
      an: String(area.a.num),
      ad: String(area.a.den),
      bn: String(area.b.num),
      bd: String(area.b.den),
      sv: undefined,
      fn: undefined,
      fd: undefined,
      dk: undefined,
      dw: undefined,
      dd: undefined,
    };
  }
  if (targetTab === 'scaling') {
    return {
      tab: 'scaling',
      sv: scaling.startValue,
      fn: String(scaling.factor.num),
      fd: String(scaling.factor.den),
      an: undefined,
      ad: undefined,
      bn: undefined,
      bd: undefined,
      dk: undefined,
      dw: undefined,
      dd: undefined,
    };
  }
  return {
    tab: 'unit-div',
    dk: unitDiv.kind,
    dw: String(unitDiv.whole),
    dd: String(unitDiv.unitDen),
    an: undefined,
    ad: undefined,
    bn: undefined,
    bd: undefined,
    sv: undefined,
    fn: undefined,
    fd: undefined,
  };
}

export function FractionsOpsStudio({ params, updateParams }: FractionsOpsStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } =
    useWorksheetPrint(buildFractionsOpsWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<SubTab>(() => parseTab(params.tab));
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Active problem state per tab
  const initialArea = useMemo(() => parseInitialArea(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [areaA, setAreaA] = useState<Fraction>(initialArea.a);
  const [areaB, setAreaB] = useState<Fraction>(initialArea.b);
  const areaRef = useRef({ a: areaA, b: areaB });
  areaRef.current = { a: areaA, b: areaB };
  const areaSol = useMemo(() => solveAreaFractionMultiply(areaA, areaB), [areaA, areaB]);

  const initialScale = useMemo(() => parseInitialScaling(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [scaleStart, setScaleStart] = useState(initialScale.startValue);
  const [scaleFactor, setScaleFactor] = useState<Fraction>(initialScale.factor);
  const scaleRef = useRef({ startValue: scaleStart, factor: scaleFactor });
  scaleRef.current = { startValue: scaleStart, factor: scaleFactor };
  const scaleSol = useMemo(() => solveScaling(scaleStart, scaleFactor), [scaleStart, scaleFactor]);

  const initialDiv = useMemo(() => parseInitialUnitDiv(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [divKind, setDivKind] = useState<'whole-by-unit' | 'unit-by-whole'>(initialDiv.kind);
  const [divWhole, setDivWhole] = useState(initialDiv.whole);
  const [divUnitDen, setDivUnitDen] = useState(initialDiv.unitDen);
  const divRef = useRef({ kind: divKind, whole: divWhole, unitDen: divUnitDen });
  divRef.current = { kind: divKind, whole: divWhole, unitDen: divUnitDen };
  const divSol = useMemo(
    () => solveUnitFractionDivision(divKind, divWhole, divUnitDen),
    [divKind, divWhole, divUnitDen]
  );

  // Custom draft inputs per tab
  const [draftAn, setDraftAn] = useState(String(initialArea.a.num));
  const [draftAd, setDraftAd] = useState(String(initialArea.a.den));
  const [draftBn, setDraftBn] = useState(String(initialArea.b.num));
  const [draftBd, setDraftBd] = useState(String(initialArea.b.den));

  const [draftSv, setDraftSv] = useState(initialScale.startValue);
  const [draftFn, setDraftFn] = useState(String(initialScale.factor.num));
  const [draftFd, setDraftFd] = useState(String(initialScale.factor.den));

  const [draftDw, setDraftDw] = useState(String(initialDiv.whole));
  const [draftDd, setDraftDd] = useState(String(initialDiv.unitDen));
  const [customError, setCustomError] = useState<string | null>(null);

  // Sidekick Helper visibility & spotlights
  const [showHelper, setShowHelper] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  );
  const [sprintPeek, setSprintPeek] = useState(false);
  const [spotlightKey, setSpotlightKey] = useState<string | null>(null);

  // Explore click-to-reveal flags
  const [exploreAreaCols, setExploreAreaCols] = useState(true);
  const [exploreAreaRows, setExploreAreaRows] = useState(true);
  const [exploreAreaOverlap, setExploreAreaOverlap] = useState(true);
  const [exploreScaleCompare, setExploreScaleCompare] = useState(true);
  const [exploreScaleResult, setExploreScaleResult] = useState(true);
  const [exploreDivSlices, setExploreDivSlices] = useState(true);
  const [exploreDivAnswer, setExploreDivAnswer] = useState(true);

  // Demo step (0..demoMax)
  const demoMax = tab === 'area' ? 3 : 2;
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<DemoSpeed>('normal');

  // Multi-step Guided & Sprint state
  const areaSteps = useMemo(() => buildAreaOpsSteps(areaSol), [areaSol]);
  const scaleSteps = useMemo(() => buildScalingSteps(scaleSol), [scaleSol]);
  const divSteps = useMemo(() => buildUnitDivSteps(divSol), [divSol]);
  const activeStepsCount =
    tab === 'area' ? areaSteps.length : tab === 'scaling' ? scaleSteps.length : divSteps.length;

  const [stepIdx, setStepIdx] = useState(0);
  const [ansInput, setAnsInput] = useState('');
  const [guidedChoice, setGuidedChoice] = useState<'less' | 'equal' | 'greater' | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const stepInputRef = useRef<HTMLInputElement | null>(null);

  const resetInteractionState = useCallback(() => {
    setDemoPlaying(false);
    setDemoStep(0);
    setStepIdx(0);
    setAnsInput('');
    setGuidedChoice(null);
    setFeedback(null);
    setSolved(false);
    setSpotlightKey(null);
    setCustomError(null);
  }, []);

  // Mount-once URL initialization so Copy Link immediately includes active mode, tab, and problem params
  const didInitSyncRef = useRef(false);
  useEffect(() => {
    if (didInitSyncRef.current) return;
    didInitSyncRef.current = true;
    const expected = buildTabParamsPatch(tab, areaRef.current, scaleRef.current, divRef.current);
    const needsSync =
      params.mode !== mode ||
      params.tab !== tab ||
      Object.entries(expected).some(([k, v]) => params[k] !== v);
    if (needsSync) {
      updateParams({ mode, ...expected });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync params.tab cleanly without calling updateParams or playSound
  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStep(0);
    setStepIdx(0);
    setAnsInput('');
    setGuidedChoice(null);
    setFeedback(null);
    setSolved(false);
    setSpotlightKey(null);
    setCustomError(null);
  }, [params.tab]);

  // Sync external hash changes (Back/Forward/paste link) with normalized comparison, never calling updateParams
  useEffect(() => {
    const nextMode = parseMode(params.mode);
    if (nextMode !== modeRef.current) {
      setMode(nextMode);
      setDemoPlaying(false);
      setDemoStep(0);
      setStepIdx(0);
      setAnsInput('');
      setGuidedChoice(null);
      setFeedback(null);
      setSolved(false);
    }

    const incomingTab = parseTab(params.tab);
    if (incomingTab === 'area') {
      const check = validateAreaFractions(params.an ?? '', params.ad ?? '', params.bn ?? '', params.bd ?? '');
      if (
        check.valid &&
        check.a &&
        check.b &&
        (check.a.num !== areaRef.current.a.num ||
          check.a.den !== areaRef.current.a.den ||
          check.b.num !== areaRef.current.b.num ||
          check.b.den !== areaRef.current.b.den)
      ) {
        setAreaA(check.a);
        setAreaB(check.b);
        setDraftAn(String(check.a.num));
        setDraftAd(String(check.a.den));
        setDraftBn(String(check.b.num));
        setDraftBd(String(check.b.den));
        resetInteractionState();
      }
    } else if (incomingTab === 'scaling') {
      const check = validateScalingInput(params.sv ?? '', params.fn ?? '', params.fd ?? '');
      if (
        check.valid &&
        check.startValue &&
        check.factor &&
        (check.startValue !== scaleRef.current.startValue ||
          check.factor.num !== scaleRef.current.factor.num ||
          check.factor.den !== scaleRef.current.factor.den)
      ) {
        setScaleStart(check.startValue);
        setScaleFactor(check.factor);
        setDraftSv(check.startValue);
        setDraftFn(String(check.factor.num));
        setDraftFd(String(check.factor.den));
        resetInteractionState();
      }
    } else {
      const check = validateUnitDivInput(params.dk ?? '', params.dw ?? '', params.dd ?? '');
      if (
        check.valid &&
        check.kind &&
        check.whole &&
        check.unitDen &&
        (check.kind !== divRef.current.kind ||
          check.whole !== divRef.current.whole ||
          check.unitDen !== divRef.current.unitDen)
      ) {
        setDivKind(check.kind);
        setDivWhole(check.whole);
        setDivUnitDen(check.unitDen);
        setDraftDw(String(check.whole));
        setDraftDd(String(check.unitDen));
        resetInteractionState();
      }
    }
  }, [
    params.mode,
    params.tab,
    params.an,
    params.ad,
    params.bn,
    params.bd,
    params.sv,
    params.fn,
    params.fd,
    params.dk,
    params.dw,
    params.dd,
    resetInteractionState,
  ]);

  // StrictMode-safe Demo Auto-Play timer
  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= demoMax) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      const next = Math.min(demoMax, demoStep + 1);
      setDemoStep(next);
      playSound(next === demoMax ? 'complete' : 'step');
    }, DEMO_SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, demoMax, demoSpeed, playSound]);

  // Demo keyboard arrows
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        const next = Math.min(demoMax, demoStep + 1);
        if (next !== demoStep) {
          setDemoStep(next);
          playSound(next === demoMax ? 'complete' : 'step');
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
  }, [mode, demoMax, demoStep, playSound]);

  const applyAreaProblem = useCallback(
    (nextA: Fraction, nextB: Fraction) => {
      setAreaA(nextA);
      setAreaB(nextB);
      setDraftAn(String(nextA.num));
      setDraftAd(String(nextA.den));
      setDraftBn(String(nextB.num));
      setDraftBd(String(nextB.den));
      resetInteractionState();
      updateParams(buildTabParamsPatch('area', { a: nextA, b: nextB }, scaleRef.current, divRef.current));
    },
    [resetInteractionState, updateParams]
  );

  const applyScalingProblem = useCallback(
    (nextStart: string, nextFactor: Fraction) => {
      setScaleStart(nextStart);
      setScaleFactor(nextFactor);
      setDraftSv(nextStart);
      setDraftFn(String(nextFactor.num));
      setDraftFd(String(nextFactor.den));
      resetInteractionState();
      updateParams(
        buildTabParamsPatch('scaling', areaRef.current, { startValue: nextStart, factor: nextFactor }, divRef.current)
      );
    },
    [resetInteractionState, updateParams]
  );

  const applyUnitDivProblem = useCallback(
    (nextKind: 'whole-by-unit' | 'unit-by-whole', nextWhole: number, nextUnitDen: number) => {
      setDivKind(nextKind);
      setDivWhole(nextWhole);
      setDivUnitDen(nextUnitDen);
      setDraftDw(String(nextWhole));
      setDraftDd(String(nextUnitDen));
      resetInteractionState();
      updateParams(
        buildTabParamsPatch(
          'unit-div',
          areaRef.current,
          scaleRef.current,
          { kind: nextKind, whole: nextWhole, unitDen: nextUnitDen }
        )
      );
    },
    [resetInteractionState, updateParams]
  );

  const handleLoadCustom = () => {
    if (tab === 'area') {
      const check = validateAreaFractions(draftAn, draftAd, draftBn, draftBd);
      if (!check.valid || !check.a || !check.b) {
        playSound('nudge');
        setCustomError(check.error ?? 'Check your fractions.');
        return;
      }
      playSound('step');
      applyAreaProblem(check.a, check.b);
      return;
    }
    if (tab === 'scaling') {
      const check = validateScalingInput(draftSv, draftFn, draftFd);
      if (!check.valid || !check.startValue || !check.factor) {
        playSound('nudge');
        setCustomError(check.error ?? 'Check your scaling values.');
        return;
      }
      playSound('step');
      applyScalingProblem(check.startValue, check.factor);
      return;
    }
    const check = validateUnitDivInput(divKind, draftDw, draftDd);
    if (!check.valid || !check.kind || !check.whole || !check.unitDen) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your division numbers.');
      return;
    }
    playSound('step');
    applyUnitDivProblem(check.kind, check.whole, check.unitDen);
  };

  const nextPreset = useCallback(() => {
    playSound('click');
    if (tab === 'area') {
      const next = generateRandomAreaFraction();
      applyAreaProblem(next.a, next.b);
      return;
    }
    if (tab === 'scaling') {
      const next = generateRandomScaling();
      applyScalingProblem(next.startValue, next.factor);
      return;
    }
    const next = generateRandomUnitDiv();
    applyUnitDivProblem(next.kind, next.whole, next.unitDen);
  }, [tab, playSound, applyAreaProblem, applyScalingProblem, applyUnitDivProblem]);

  // Step advancement & outcome recording for Guided & Sprint
  const completeOrAdvanceStep = useCallback(
    (ok: boolean, message: string) => {
      if (!ok) {
        playSound('nudge');
        setFeedback({ kind: 'err', text: message });
        if (mode === 'sprint') {
          setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
        }
        return;
      }

      const isFinalStep = stepIdx + 1 >= activeStepsCount;
      playSound(isFinalStep ? 'complete' : 'correct');
      setFeedback({ kind: 'ok', text: message });
      setAnsInput('');
      setGuidedChoice(null);

      if (isFinalStep) {
        setStepIdx(activeStepsCount);
        setSolved(true);
        if (mode === 'sprint') {
          setSprintStats((p) => ({
            score: p.score + 25,
            streak: p.streak + 1,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
            solved: p.solved + 1,
          }));
        }
      } else {
        setStepIdx((p) => p + 1);
        if (mode === 'sprint') {
          setSprintStats((p) => ({
            ...p,
            score: p.score + 10,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
          }));
        }
        window.setTimeout(() => stepInputRef.current?.focus(), 40);
      }
    },
    [mode, stepIdx, activeStepsCount, playSound]
  );

  const activeAreaStep = tab === 'area' && stepIdx < areaSteps.length ? areaSteps[stepIdx] : null;
  const activeScaleStep = tab === 'scaling' && stepIdx < scaleSteps.length ? scaleSteps[stepIdx] : null;
  const activeDivStep = tab === 'unit-div' && stepIdx < divSteps.length ? divSteps[stepIdx] : null;

  const handleCheckText = useCallback(() => {
    if (solved) return;
    if (tab === 'area' && activeAreaStep) {
      const ok = checkAreaStepAnswer(areaSol, activeAreaStep, ansInput);
      completeOrAdvanceStep(ok, getAreaStepFeedback(areaSol, activeAreaStep, ansInput));
    } else if (tab === 'unit-div' && activeDivStep) {
      const ok = checkUnitDivStepAnswer(divSol, activeDivStep, ansInput);
      completeOrAdvanceStep(ok, getUnitDivStepFeedback(divSol, activeDivStep, ansInput));
    }
  }, [solved, tab, activeAreaStep, activeDivStep, areaSol, divSol, ansInput, completeOrAdvanceStep]);

  const handleCheckScalingChoice = useCallback(
    (choiceArg?: 'less' | 'equal' | 'greater') => {
      if (solved || tab !== 'scaling' || !activeScaleStep) return;
      const choice = choiceArg ?? guidedChoice;
      if (!choice) {
        playSound('nudge');
        setFeedback({ kind: 'err', text: 'Select an option (or tap a rule in Scaling Helper) first.' });
        return;
      }
      const ok = choice === activeScaleStep.expectedRelation;
      completeOrAdvanceStep(ok, getScalingStepFeedback(scaleSol, activeScaleStep, choice));
    },
    [solved, tab, activeScaleStep, guidedChoice, scaleSol, completeOrAdvanceStep, playSound]
  );

  const handleGuidedShowStep = () => {
    if (solved || mode !== 'guided') return;
    const step = tab === 'area' ? activeAreaStep : tab === 'scaling' ? activeScaleStep : activeDivStep;
    if (!step) return;
    const isFinal = stepIdx + 1 >= activeStepsCount;
    playSound(isFinal ? 'complete' : 'step');
    setFeedback({ kind: 'info', text: step.narration });
    setAnsInput('');
    setGuidedChoice(null);
    if (isFinal) {
      setStepIdx(activeStepsCount);
      setSolved(true);
    } else {
      setStepIdx((p) => p + 1);
    }
  };

  // Sidekick Helper interaction handler
  const handleHelperSelect = (key: string, value: string) => {
    if (mode === 'sprint') return;
    playSound('click');

    if (mode === 'explore' || mode === 'demo') {
      if (tab === 'scaling') {
        setSpotlightKey((prev) => (prev === value ? null : value));
      } else {
        setSpotlightKey((prev) => (prev === key ? null : key));
      }
      return;
    }

    // Guided mode: populate active step input or choice without spoiling future steps
    if (tab === 'area' && activeAreaStep) {
      if (
        (activeAreaStep.phase === 'overlapNum' && key === 'overlap') ||
        (activeAreaStep.phase === 'wholeDen' && key === 'whole')
      ) {
        setAnsInput(value);
        setFeedback({ kind: 'info', text: `Filled ${value} from Area Helper. Press Check!` });
        stepInputRef.current?.focus();
      } else {
        setSpotlightKey((prev) => (prev === key ? null : key));
      }
      return;
    }

    if (tab === 'scaling' && activeScaleStep && key === 'scale') {
      const choice = value as 'less' | 'equal' | 'greater';
      setGuidedChoice(choice);
      const label =
        activeScaleStep.phase === 'compareOne'
          ? choice === 'less'
            ? '< 1'
            : choice === 'equal'
              ? '= 1'
              : '> 1'
          : choice === 'less'
            ? 'Less than'
            : choice === 'equal'
              ? 'Equal to'
              : 'Greater than';
      setFeedback({ kind: 'info', text: `Selected "${label}" from Scaling Helper. Press Check!` });
      return;
    }

    if (tab === 'unit-div' && activeDivStep) {
      if (
        (activeDivStep.phase === 'sliceCount' && key === 'sliceCount') ||
        (activeDivStep.phase === 'answer' && key.startsWith('row-'))
      ) {
        setAnsInput(value);
        setFeedback({ kind: 'info', text: `Filled ${value} from Division Helper. Press Check!` });
        stepInputRef.current?.focus();
      } else {
        setSpotlightKey((prev) => (prev === key ? null : key));
      }
    }
  };

  // Global On-Screen Keypad binding
  useEffect(() => {
    if ((mode === 'guided' || mode === 'sprint') && !solved && tab !== 'scaling') {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleCheckText();
        else if (key === 'BACKSPACE') setAnsInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setAnsInput('');
        else if (key !== '.') setAnsInput((v) => (v.length < 7 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, solved, tab, handleCheckText, registerKeypadHandler]);

  // Explore Reveal All / Hide All
  const setAllExploreVisible = (visible: boolean) => {
    playSound(visible ? 'step' : 'click');
    if (tab === 'area') {
      setExploreAreaCols(visible);
      setExploreAreaRows(visible);
      setExploreAreaOverlap(visible);
    } else if (tab === 'scaling') {
      setExploreScaleCompare(visible);
      setExploreScaleResult(visible);
    } else {
      setExploreDivSlices(visible);
      setExploreDivAnswer(visible);
    }
  };

  const toggleAreaExplorePart = (part: AreaGridPart) => {
    playSound('click');
    if (part === 'cols') setExploreAreaCols((v) => !v);
    else if (part === 'rows') setExploreAreaRows((v) => !v);
    else setExploreAreaOverlap((v) => !v);
  };

  const toggleScalingExplorePart = (part: ScalingSvgPart) => {
    playSound('click');
    if (part === 'compare') setExploreScaleCompare((v) => !v);
    else setExploreScaleResult((v) => !v);
  };

  const toggleUnitDivExplorePart = (part: UnitDivSvgPart) => {
    playSound('click');
    if (part === 'slices') setExploreDivSlices((v) => !v);
    else setExploreDivAnswer((v) => !v);
  };

  // Compute SVG spotlight props
  const areaSvgSpotlight: AreaGridPart | 'whole' | null =
    spotlightKey === 'cols' || spotlightKey === 'rows' || spotlightKey === 'overlap' || spotlightKey === 'whole'
      ? spotlightKey
      : null;

  const scalingSvgSpotlight: ScalingSvgPart | null =
    spotlightKey === 'less' || spotlightKey === 'equal' || spotlightKey === 'greater'
      ? mode === 'explore' && !exploreScaleResult
        ? 'compare'
        : 'result'
      : null;

  const unitDivSpotlightRow: number | null =
    spotlightKey && spotlightKey.startsWith('row-')
      ? Number.parseInt(spotlightKey.slice(4), 10) || null
      : null;

  const totalWholes = areaSol.aWhole * areaSol.bWhole;
  const demoNarration =
    mode === 'demo'
      ? tab === 'area'
        ? demoStep === 0
          ? `Start with ${totalWholes} whole square${totalWholes === 1 ? '' : 's'} for ${areaSol.aLabel} × ${areaSol.bLabel}. Click Next to shade the columns.`
          : demoStep === 1
            ? `Shade ${areaSol.aLabel} across the columns.`
            : demoStep === 2
              ? `Shade ${areaSol.bLabel} across the rows.`
              : areaSol.narration
        : tab === 'scaling'
          ? demoStep === 0
            ? `Start at ${scaleSol.startValue} and scale by ${scaleSol.factorLabel}. Click Next to compare ${scaleSol.factorLabel} to 1.`
            : demoStep === 1
              ? `Compare numerator (${scaleSol.factor.num}) and denominator (${scaleSol.factor.den}): ${scaleSol.factorLabel} is ${
                  scaleSol.relation === 'less'
                    ? 'LESS than'
                    : scaleSol.relation === 'greater'
                      ? 'GREATER than'
                      : 'EQUAL to'
                } 1. Click Next to plot the result.`
              : scaleSol.explanation
          : demoStep === 0
            ? divSol.kind === 'whole-by-unit'
              ? `Start with ${divSol.whole} uncut whole bars for ${divSol.whole} ÷ 1/${divSol.unitDen}. Click Next to slice each whole.`
              : `Start with 1 whole showing 1/${divSol.unitDen} shaded amber for 1/${divSol.unitDen} ÷ ${divSol.whole}. Click Next to slice it.`
            : demoStep === 1
              ? divSol.kind === 'whole-by-unit'
                ? `Slice each whole bar into ${divSol.unitDen} equal pieces of size 1/${divSol.unitDen}. Click Next to count them all.`
                : `Slice that 1/${divSol.unitDen} amber piece into ${divSol.whole} equal smaller slices. Click Next to highlight one green slice.`
              : divSol.narration
      : null;

  const guidedPrompt =
    mode === 'guided' || mode === 'sprint'
      ? tab === 'area'
        ? activeAreaStep?.promptTitle ?? `Multiply ${areaSol.aLabel} × ${areaSol.bLabel}`
        : tab === 'scaling'
          ? activeScaleStep?.promptTitle ?? `Compare ${scaleSol.startValue} × ${scaleSol.factorLabel} to ${scaleSol.startValue}`
          : activeDivStep?.promptTitle ??
            (divSol.kind === 'whole-by-unit'
              ? `Divide ${divSol.whole} ÷ 1/${divSol.unitDen}`
              : `Divide 1/${divSol.unitDen} ÷ ${divSol.whole}`)
      : null;

  const exploreSummary =
    mode === 'explore'
      ? tab === 'area'
        ? areaSol.narration
        : tab === 'scaling'
          ? scaleSol.explanation
          : divSol.narration
      : null;

  const activeFeedbackText =
    mode === 'guided' || mode === 'sprint' ? (feedback?.text ?? null) : null;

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

  // SVG caption overrides for Area Guided/Sprint so unreached steps never spoil squaresPerWhole or mixedLabel
  const areaCaptionOverride =
    mode === 'guided' || mode === 'sprint'
      ? solved
        ? undefined
        : stepIdx === 0
          ? 'Step 1: Count overlapping squares (columns × rows)'
          : stepIdx === 1
            ? `Overlap: ${areaSol.overlapSquares}/? — count equal parts in 1 whole`
            : `Overlap: ${areaSol.overlapSquares}/${areaSol.squaresPerWhole} = ?`
      : undefined;

  const helperVisible = mode === 'sprint' ? sprintPeek : showHelper;
  const helperMode: 'demo' | 'guided' | 'peek' =
    mode === 'sprint' ? 'peek' : mode === 'guided' ? 'guided' : 'demo';

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          resetInteractionState();
          updateParams({ mode: m, ...buildTabParamsPatch(tab, areaRef.current, scaleRef.current, divRef.current) });
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {/* Sub-topic tabs */}
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5">
          {(
            [
              { id: 'area', label: 'Area Multiply', short: 'Area ×' },
              { id: 'scaling', label: 'Scaling (< = >)', short: 'Scaling' },
              { id: 'unit-div', label: 'Unit Fraction ÷', short: 'Unit ÷' },
            ] as Array<{ id: SubTab; label: string; short: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              onClick={() => {
                playSound('click');
                setTab(item.id);
                resetInteractionState();
                updateParams(buildTabParamsPatch(item.id, areaRef.current, scaleRef.current, divRef.current));
              }}
              className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-extrabold focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:px-3 sm:text-sm ${
                tab === item.id
                  ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Multiply, Scale & Unit-Fraction Divide"
            steps={[
              {
                label: 'Area Overlap',
                detail: 'Shade columns for A and rows for B — overlap ÷ squares in 1 whole gives A × B.',
                roleClass: 'role-indigo',
              },
              {
                label: 'Scaling Check',
                detail: 'Factor < 1 shrinks, = 1 stays equal, and > 1 grows the start value.',
                roleClass: 'role-amber',
              },
              {
                label: 'Watch Division Order',
                detail: 'Whole ÷ 1/d makes a big whole number; 1/d ÷ whole makes a tiny fraction.',
                roleClass: 'role-emerald',
              },
            ]}
            commonMistake="When multiplying fractions, multiply top × top and bottom × bottom — do NOT add!"
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              tab === 'area'
                ? { kind: 'fractions-ops', sub: 'area', aLabel: areaSol.aLabel, bLabel: areaSol.bLabel }
                : tab === 'scaling'
                  ? {
                      kind: 'fractions-ops',
                      sub: 'scaling',
                      startValue: scaleSol.startValue,
                      factorLabel: scaleSol.factorLabel,
                    }
                  : {
                      kind: 'fractions-ops',
                      sub: 'unit-div',
                      divKind: divSol.kind,
                      whole: divSol.whole,
                      unitDen: divSol.unitDen,
                    }
            )}
          />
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

        {/* Presets + Toolbar */}
        {mode !== 'sprint' ? (
          <div className="mb-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">
                  Presets:
                </span>
                {tab === 'area' &&
                  AREA_FRAC_PRESETS.map((p) => {
                    const active =
                      areaA.num === p.a.num &&
                      areaA.den === p.a.den &&
                      areaB.num === p.b.num &&
                      areaB.den === p.b.den;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyAreaProblem(p.a, p.b);
                        }}
                        className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                          active
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                {tab === 'scaling' &&
                  SCALING_PRESETS.map((p) => {
                    const active =
                      scaleStart === p.startValue &&
                      scaleFactor.num === p.factor.num &&
                      scaleFactor.den === p.factor.den;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyScalingProblem(p.startValue, p.factor);
                        }}
                        className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                          active
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                {tab === 'unit-div' &&
                  UNIT_DIV_PRESETS.map((p) => {
                    const active =
                      divKind === p.kind && divWhole === p.whole && divUnitDen === p.unitDen;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyUnitDivProblem(p.kind, p.whole, p.unitDen);
                        }}
                        className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                          active
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {mode === 'explore' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAllExploreVisible(true)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Reveal All
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllExploreVisible(false)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Hide All
                    </button>
                  </>
                )}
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
                  Ops Helper
                </button>
              </div>
            </div>

            {/* Custom problem loader bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2">
              {tab === 'area' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">
                    Custom:
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftAn}
                    onChange={(e) => setDraftAn(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                    aria-label="Factor A numerator"
                    className="tabular-nums h-[38px] w-11 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold"
                  />
                  <span className="font-black text-[var(--ink-soft)]">/</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftAd}
                    onChange={(e) => setDraftAd(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                    aria-label="Factor A denominator"
                    className="tabular-nums h-[38px] w-11 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold"
                  />
                  <span className="px-0.5 font-black text-[var(--ink-muted)]">×</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftBn}
                    onChange={(e) => setDraftBn(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                    aria-label="Factor B numerator"
                    className="tabular-nums h-[38px] w-11 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold"
                  />
                  <span className="font-black text-[var(--ink-soft)]">/</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftBd}
                    onChange={(e) => setDraftBd(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                    aria-label="Factor B denominator"
                    className="tabular-nums h-[38px] w-11 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold"
                  />
                </div>
              )}

              {tab === 'scaling' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">
                    Custom:
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={draftSv}
                    onChange={(e) => setDraftSv(e.target.value.replace(/[^\d.]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                    aria-label="Scaling start value"
                    className="tabular-nums h-[38px] w-16 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold"
                  />
                  <span className="px-0.5 font-black text-[var(--ink-muted)]">×</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftFn}
                    onChange={(e) => setDraftFn(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                    aria-label="Scaling factor numerator"
                    className="tabular-nums h-[38px] w-11 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold"
                  />
                  <span className="font-black text-[var(--ink-soft)]">/</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftFd}
                    onChange={(e) => setDraftFd(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                    aria-label="Scaling factor denominator"
                    className="tabular-nums h-[38px] w-11 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold"
                  />
                </div>
              )}

              {tab === 'unit-div' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      aria-pressed={divKind === 'whole-by-unit'}
                      onClick={() => {
                        playSound('click');
                        applyUnitDivProblem('whole-by-unit', divWhole, divUnitDen);
                      }}
                      className={`min-h-[44px] rounded-lg px-2.5 ${
                        divKind === 'whole-by-unit' ? 'bg-slate-800 text-white' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      Whole ÷ 1/d
                    </button>
                    <button
                      type="button"
                      aria-pressed={divKind === 'unit-by-whole'}
                      onClick={() => {
                        playSound('click');
                        applyUnitDivProblem('unit-by-whole', divWhole, divUnitDen);
                      }}
                      className={`min-h-[44px] rounded-lg px-2.5 ${
                        divKind === 'unit-by-whole' ? 'bg-slate-800 text-white' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      1/d ÷ Whole
                    </button>
                  </div>
                  <label className="tabular-nums flex items-center gap-1 text-xs font-bold text-[var(--ink-muted)]">
                    Whole:
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftDw}
                      onChange={(e) => setDraftDw(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                      aria-label="Whole number (2 to 6)"
                      className="tabular-nums h-[38px] w-11 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold text-[var(--ink)]"
                    />
                  </label>
                  <label className="tabular-nums flex items-center gap-1 text-xs font-bold text-[var(--ink-muted)]">
                    d:
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftDd}
                      onChange={(e) => setDraftDd(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadCustom()}
                      aria-label="Unit denominator (2 to 6)"
                      className="tabular-nums h-[38px] w-11 rounded-lg border border-[var(--border-warm)] bg-white text-center text-xs font-extrabold text-[var(--ink)]"
                    />
                  </label>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleLoadCustom}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  Load
                </button>
                <button
                  type="button"
                  onClick={nextPreset}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-strip)] focus-visible:ring-3 focus-visible:ring-teal-700/45"
                >
                  <Dices className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  Random
                </button>
                {mode === 'guided' && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      resetInteractionState();
                    }}
                    className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-50"
                  >
                    Restart
                  </button>
                )}
              </div>
            </div>

            {customError && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
              >
                {customError}
              </div>
            )}
          </div>
        ) : (
          <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              aria-pressed={sprintPeek}
              onClick={() => setSprintPeek((v) => !v)}
              className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 ${
                sprintPeek
                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
              }`}
            >
              Helper Peek
            </button>
            <button
              type="button"
              onClick={nextPreset}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900 focus-visible:ring-3 focus-visible:ring-teal-700/45"
            >
              New Problem
            </button>
          </div>
        )}

        {/* Demo controls */}
        {mode === 'demo' && (
          <div className="mb-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    setDemoPlaying(false);
                    const prev = Math.max(0, demoStep - 1);
                    setDemoStep(prev);
                    playSound('click');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoMax}
                  onClick={() => {
                    setDemoPlaying(false);
                    const next = Math.min(demoMax, demoStep + 1);
                    setDemoStep(next);
                    playSound(next === demoMax ? 'complete' : 'step');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={demoPlaying}
                  onClick={() => {
                    if (demoStep >= demoMax) setDemoStep(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 text-xs font-bold ${
                    demoPlaying
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {demoPlaying ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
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
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as DemoSpeed[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={demoSpeed === s}
                      onClick={() => setDemoSpeed(s)}
                      className={`min-h-[44px] rounded-md px-2.5 py-1 capitalize ${
                        demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / {demoMax}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-bold text-teal-950 sm:text-sm">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>
          </div>
        )}

        <div className={`grid gap-4 ${helperVisible ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
          <div className="min-w-0 space-y-4">
            {/* TAB 1: AREA MULTIPLY */}
            {tab === 'area' && (
              <div className="space-y-4">
                <div className="tabular-nums flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
                  <span>
                    {areaSol.aLabel} × {areaSol.bLabel} ={' '}
                    <span className="text-emerald-700">
                      {(mode === 'explore' && exploreAreaOverlap) ||
                      (mode === 'demo' && demoStep >= 3) ||
                      solved
                        ? areaSol.mixedLabel
                        : '?'}
                    </span>
                  </span>
                  {(mode === 'guided' || mode === 'sprint') && <SpeakButton text={guidedPrompt} />}
                </div>

                <FractionAreaGridSvg
                  solution={areaSol}
                  showCols={
                    mode === 'explore' ? exploreAreaCols : mode !== 'demo' || demoStep >= 1
                  }
                  showRows={
                    mode === 'explore' ? exploreAreaRows : mode !== 'demo' || demoStep >= 2
                  }
                  showOverlap={
                    mode === 'explore'
                      ? exploreAreaOverlap
                      : mode === 'demo'
                        ? demoStep >= 3
                        : solved || stepIdx >= 2
                  }
                  captionOverride={areaCaptionOverride}
                  spotlightPart={areaSvgSpotlight}
                  onTogglePart={mode === 'explore' ? toggleAreaExplorePart : undefined}
                />

                {mode === 'explore' && (
                  <div className="space-y-2.5">
                    <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-extrabold">
                          <span>Columns (Factor A)</span>
                          <span className="tabular-nums text-indigo-800">
                            {areaA.num}/{areaA.den}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="range"
                            min={1}
                            max={5}
                            value={Math.min(5, areaA.num)}
                            onChange={(e) =>
                              applyAreaProblem({ ...areaA, num: Number(e.target.value) }, areaB)
                            }
                            aria-label="Factor A numerator slider"
                            className="w-full accent-indigo-600"
                          />
                          <input
                            type="range"
                            min={2}
                            max={5}
                            value={Math.min(5, areaA.den)}
                            onChange={(e) =>
                              applyAreaProblem({ ...areaA, den: Number(e.target.value) }, areaB)
                            }
                            aria-label="Factor A denominator slider"
                            className="w-full accent-slate-600"
                          />
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-extrabold">
                          <span>Rows (Factor B)</span>
                          <span className="tabular-nums text-amber-800">
                            {areaB.num}/{areaB.den}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="range"
                            min={1}
                            max={5}
                            value={Math.min(5, areaB.num)}
                            onChange={(e) =>
                              applyAreaProblem(areaA, { ...areaB, num: Number(e.target.value) })
                            }
                            aria-label="Factor B numerator slider"
                            className="w-full accent-amber-500"
                          />
                          <input
                            type="range"
                            min={2}
                            max={5}
                            value={Math.min(5, areaB.den)}
                            onChange={(e) =>
                              applyAreaProblem(areaA, { ...areaB, den: Number(e.target.value) })
                            }
                            aria-label="Factor B denominator slider"
                            className="w-full accent-slate-600"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                      <span>
                        {exploreAreaCols && exploreAreaRows && exploreAreaOverlap
                          ? areaSol.narration
                          : 'Teacher Sandbox: Tap columns, rows, or overlap on the grid (or use Reveal All) to walk through each layer.'}
                      </span>
                      <SpeakButton text={areaSol.narration} />
                    </div>
                  </div>
                )}

                {(mode === 'guided' || mode === 'sprint') && !solved && activeAreaStep && (
                  <div className="space-y-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-[var(--ink)] sm:text-sm">
                          {activeAreaStep.promptTitle}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                          {activeAreaStep.promptTip}
                        </div>
                      </div>
                      <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--ink-soft)]">
                        Step {stepIdx + 1} / {areaSteps.length}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <input
                        ref={stepInputRef}
                        type="text"
                        inputMode={activeAreaStep.phase === 'simplify' ? 'text' : 'numeric'}
                        value={ansInput}
                        onChange={(e) => setAnsInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleCheckText()}
                        placeholder={
                          activeAreaStep.phase === 'simplify' ? 'e.g. 1/2' : '?'
                        }
                        aria-label={activeAreaStep.promptTitle}
                        className="tabular-nums h-11 w-28 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black focus-visible:ring-3 focus-visible:ring-teal-700/45"
                      />
                      {activeAreaStep.phase === 'simplify' && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setAnsInput((v) => (v.length < 7 && !v.includes('/') ? v + '/' : v));
                          }}
                          aria-label="Insert fraction slash"
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-lg font-black text-[var(--ink)] hover:bg-teal-50"
                        >
                          /
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCheckText}
                        className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                      >
                        Check
                      </button>
                      {mode === 'guided' && (
                        <button
                          type="button"
                          onClick={handleGuidedShowStep}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                        >
                          <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          Show Step
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SCALING */}
            {tab === 'scaling' && (
              <div className="space-y-4">
                <div className="tabular-nums flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
                  <span>
                    Compare <span className="text-teal-800">{scaleSol.startValue} × {scaleSol.factorLabel}</span> to{' '}
                    <span className="text-slate-700">{scaleSol.startValue}</span>
                  </span>
                  {(mode === 'guided' || mode === 'sprint') && <SpeakButton text={guidedPrompt} />}
                </div>

                <ScalingNumberLineSvg
                  solution={scaleSol}
                  showComparison={
                    mode === 'explore'
                      ? exploreScaleCompare
                      : mode === 'demo'
                        ? demoStep >= 1
                        : stepIdx >= 1 && !solved
                  }
                  revealResult={
                    mode === 'explore'
                      ? exploreScaleResult
                      : mode === 'demo'
                        ? demoStep >= 2
                        : solved
                  }
                  spotlightPart={scalingSvgSpotlight}
                  onTogglePart={mode === 'explore' ? toggleScalingExplorePart : undefined}
                />

                {mode === 'explore' && (
                  <div className="space-y-2.5">
                    <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-extrabold">
                          <span>Scaling Numerator</span>
                          <span className="tabular-nums">{scaleFactor.num}</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={8}
                          value={Math.min(8, scaleFactor.num)}
                          onChange={(e) =>
                            applyScalingProblem(scaleStart, { ...scaleFactor, num: Number(e.target.value) })
                          }
                          aria-label="Scaling numerator slider"
                          className="w-full accent-amber-500"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-extrabold">
                          <span>Scaling Denominator</span>
                          <span className="tabular-nums">{scaleFactor.den}</span>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={6}
                          value={Math.min(6, scaleFactor.den)}
                          onChange={(e) =>
                            applyScalingProblem(scaleStart, { ...scaleFactor, den: Number(e.target.value) })
                          }
                          aria-label="Scaling denominator slider"
                          className="w-full accent-indigo-600"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                      <span>
                        {exploreScaleResult
                          ? scaleSol.explanation
                          : 'Teacher Sandbox: Tap the comparison badge or result marker on the number line to reveal each step.'}
                      </span>
                      <SpeakButton text={scaleSol.explanation} />
                    </div>
                  </div>
                )}

                {(mode === 'guided' || mode === 'sprint') && !solved && activeScaleStep && (
                  <div className="space-y-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-[var(--ink)] sm:text-sm">
                          {activeScaleStep.promptTitle}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                          {activeScaleStep.promptTip}
                        </div>
                      </div>
                      <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--ink-soft)]">
                        Step {stepIdx + 1} / {scaleSteps.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:mx-auto sm:max-w-md">
                      {(
                        activeScaleStep.phase === 'compareOne'
                          ? ([
                              { id: 'less', label: '< 1' },
                              { id: 'equal', label: '= 1' },
                              { id: 'greater', label: '> 1' },
                            ] as const)
                          : ([
                              { id: 'less', label: 'Less than' },
                              { id: 'equal', label: 'Equal to' },
                              { id: 'greater', label: 'Greater than' },
                            ] as const)
                      ).map((opt) => {
                        const selected = mode === 'guided' && guidedChoice === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={mode === 'guided' ? selected : undefined}
                            onClick={() => {
                              if (mode === 'sprint') {
                                handleCheckScalingChoice(opt.id);
                              } else {
                                playSound('click');
                                setGuidedChoice(opt.id);
                              }
                            }}
                            className={`min-h-[48px] rounded-2xl border-2 px-2 text-xs font-extrabold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 sm:text-sm ${
                              selected
                                ? 'border-teal-700 bg-teal-700 text-white'
                                : 'border-teal-600 bg-white text-teal-900 hover:bg-teal-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {mode === 'guided' && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCheckScalingChoice()}
                          className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                        >
                          Check
                        </button>
                        <button
                          type="button"
                          onClick={handleGuidedShowStep}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                        >
                          <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          Show Step
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: UNIT FRACTION DIVISION */}
            {tab === 'unit-div' && (
              <div className="space-y-4">
                <div className="tabular-nums flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
                  <span>
                    {divSol.kind === 'whole-by-unit'
                      ? `${divSol.whole} ÷ 1/${divSol.unitDen} = `
                      : `1/${divSol.unitDen} ÷ ${divSol.whole} = `}
                    <span className="text-emerald-700">
                      {(mode === 'explore' && exploreDivAnswer) ||
                      (mode === 'demo' && demoStep >= 2) ||
                      solved
                        ? divSol.answerLabel
                        : '?'}
                    </span>
                  </span>
                  {(mode === 'guided' || mode === 'sprint') && <SpeakButton text={guidedPrompt} />}
                </div>

                <UnitFractionDivSvg
                  solution={divSol}
                  showSlices={
                    mode === 'explore'
                      ? exploreDivSlices
                      : mode === 'demo'
                        ? demoStep >= 1
                        : solved || stepIdx >= 1
                  }
                  revealAnswer={
                    mode === 'explore'
                      ? exploreDivAnswer
                      : mode === 'demo'
                        ? demoStep >= 2
                        : solved
                  }
                  spotlightRow={unitDivSpotlightRow}
                  onTogglePart={mode === 'explore' ? toggleUnitDivExplorePart : undefined}
                />

                {mode === 'explore' && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                      <div className="flex w-full flex-col gap-2 text-xs font-extrabold sm:flex-row sm:flex-1 sm:items-center sm:gap-4">
                        <label className="tabular-nums flex flex-1 items-center gap-2">
                          Whole: {divWhole}{' '}
                          <input
                            type="range"
                            min={2}
                            max={6}
                            value={divWhole}
                            onChange={(e) =>
                              applyUnitDivProblem(divKind, Number(e.target.value), divUnitDen)
                            }
                            className="w-full accent-teal-700"
                          />
                        </label>
                        <label className="tabular-nums flex flex-1 items-center gap-2">
                          d: {divUnitDen}{' '}
                          <input
                            type="range"
                            min={2}
                            max={6}
                            value={divUnitDen}
                            onChange={(e) =>
                              applyUnitDivProblem(divKind, divWhole, Number(e.target.value))
                            }
                            className="w-full accent-indigo-600"
                          />
                        </label>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                      <span>
                        {exploreDivSlices && exploreDivAnswer
                          ? divSol.narration
                          : 'Teacher Sandbox: Tap the bars to slice or tap the bottom summary banner to reveal the quotient.'}
                      </span>
                      <SpeakButton text={divSol.narration} />
                    </div>
                  </div>
                )}

                {(mode === 'guided' || mode === 'sprint') && !solved && activeDivStep && (
                  <div className="space-y-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-[var(--ink)] sm:text-sm">
                          {activeDivStep.promptTitle}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                          {activeDivStep.promptTip}
                        </div>
                      </div>
                      <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--ink-soft)]">
                        Step {stepIdx + 1} / {divSteps.length}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <input
                        ref={stepInputRef}
                        type="text"
                        inputMode={
                          activeDivStep.phase === 'answer' && divSol.kind === 'unit-by-whole'
                            ? 'text'
                            : 'numeric'
                        }
                        value={ansInput}
                        onChange={(e) => setAnsInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleCheckText()}
                        placeholder={
                          activeDivStep.phase === 'sliceCount' || divSol.kind === 'whole-by-unit'
                            ? 'Whole #'
                            : '1/x'
                        }
                        aria-label={activeDivStep.promptTitle}
                        className="tabular-nums h-11 w-28 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black focus-visible:ring-3 focus-visible:ring-teal-700/45"
                      />
                      {activeDivStep.phase === 'answer' && divSol.kind === 'unit-by-whole' && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setAnsInput((v) => (v.length < 7 && !v.includes('/') ? v + '/' : v));
                          }}
                          aria-label="Insert fraction slash"
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-lg font-black text-[var(--ink)] hover:bg-teal-50"
                        >
                          /
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCheckText}
                        className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                      >
                        Check
                      </button>
                      {mode === 'guided' && (
                        <button
                          type="button"
                          onClick={handleGuidedShowStep}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                        >
                          <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          Show Step
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Feedback + Next */}
            {(mode === 'guided' || mode === 'sprint') && feedback && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                  feedback.kind === 'ok'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : feedback.kind === 'info'
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <span>
                  {feedback.kind === 'ok' && (
                    <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" aria-hidden="true" />
                  )}
                  {feedback.text}
                </span>
                <div className="flex items-center gap-2">
                  <SpeakButton text={feedback.text} />
                  {solved && (
                    <button
                      type="button"
                      onClick={nextPreset}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    >
                      <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                      Next Problem →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {helperVisible && (
            <FractionOpsHelper
              tab={tab}
              areaSol={areaSol}
              scaleSol={scaleSol}
              divSol={divSol}
              mode={helperMode}
              activeAreaPhase={activeAreaStep?.phase ?? null}
              activeScalePhase={activeScaleStep?.phase ?? null}
              activeDivPhase={activeDivStep?.phase ?? null}
              spotlightKey={spotlightKey}
              onSelectValue={handleHelperSelect}
              onHide={() => (mode === 'sprint' ? setSprintPeek(false) : setShowHelper(false))}
            />
          )}
        </div>
      </section>
      {printOverlay}
    </main>
  );
}
