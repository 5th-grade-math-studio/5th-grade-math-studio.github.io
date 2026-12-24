import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Ruler,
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
import {
  buildComparisonDemoSteps,
  buildConversionDemoSteps,
  checkConversionGuess,
  checkMultiplicativeComparisonGuess,
  COMPARISON_PRESETS,
  convertUnitsExact,
  CUSTOMARY_CONVERSIONS,
  generateComparisonProblem,
  generateConversionProblem,
  generateG4Unit5SprintProblem,
  getConversionSpec,
  getG4Unit5SprintKey,
  METRIC_CONVERSIONS,
  type G4Unit5SprintProblem,
  type G4Unit5Tab,
  type MultiplicativeComparisonProblem,
  type UnitConversionId,
} from '../../math/g4ComparisonMeasurement.ts';
import { ConversionEquivalenceView } from './components/ConversionEquivalenceView.tsx';
import { TapeDiagramSvg } from './components/TapeDiagramSvg.tsx';
import { buildG4ComparisonMeasurementWorksheet } from './worksheet.ts';

interface ComparisonMeasurementStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Base (1×)', swatchClass: 'role-slate' },
  { label: 'Factor / Rule', swatchClass: 'role-amber' },
  { label: 'Product / Match', swatchClass: 'role-emerald' },
  { label: 'Additive Trap', swatchClass: 'role-rose' },
  { label: 'Equal Groups', swatchClass: 'role-indigo' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2600,
  normal: 1700,
  fast: 950,
};

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G4Unit5Tab {
  if (raw === 'times-as-many' || raw === 'metric' || raw === 'customary') return raw;
  return 'times-as-many';
}

function parseClampedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

function defaultConvForTab(tab: G4Unit5Tab, rawConvId?: string): UnitConversionId {
  const spec = getConversionSpec(rawConvId);
  if (tab === 'metric') {
    return spec.category === 'metric' ? spec.id : 'm-cm';
  }
  if (tab === 'customary') {
    return spec.category === 'customary' ? spec.id : 'ft-in';
  }
  return spec.id;
}

function minorQuickOptions(factor: number): number[] {
  if (factor === 1000) return [0, 50, 250, 500, 750];
  if (factor === 100) return [0, 5, 25, 35, 75];
  if (factor === 60) return [0, 10, 15, 30, 45];
  if (factor === 16) return [0, 4, 8, 12];
  if (factor === 12) return [0, 3, 6, 9];
  if (factor === 10) return [0, 3, 5, 8];
  if (factor === 4) return [0, 1, 2, 3];
  if (factor === 3) return [0, 1, 2];
  return [0, 1];
}

export function ComparisonMeasurementStudio({
  params,
  updateParams,
}: ComparisonMeasurementStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG4ComparisonMeasurementWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G4Unit5Tab>(() => parseTab(params.tab));

  // Tab 1 (Times As Many) shared parameters
  const [baseVal, setBaseVal] = useState<number>(() => parseClampedInt(params.base, 6, 2, 25));
  const [timesVal, setTimesVal] = useState<number>(() => parseClampedInt(params.times, 4, 2, 12));
  const [showAdditiveGhost, setShowAdditiveGhost] = useState<boolean>(true);

  // Tabs 2 & 3 (Metric / Customary) shared parameters
  const [convId, setConvId] = useState<UnitConversionId>(() =>
    defaultConvForTab(parseTab(params.tab), params.convId)
  );
  const [majorAmt, setMajorAmt] = useState<number>(() => parseClampedInt(params.amt, 4, 1, 25));
  const [minorAmt, setMinorAmt] = useState<number>(() => parseClampedInt(params.min, 0, 0, 999));

  // Demo state
  const [demoStep, setDemoStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');
  const [demoBaseDraft, setDemoBaseDraft] = useState<string>(() => String(baseVal));
  const [demoTimesDraft, setDemoTimesDraft] = useState<string>(() => String(timesVal));
  const [demoMajorDraft, setDemoMajorDraft] = useState<string>(() => String(majorAmt));
  const [demoMinorDraft, setDemoMinorDraft] = useState<string>(() => String(minorAmt));
  const [demoCustomErr, setDemoCustomErr] = useState<string | null>(null);

  // Guided Tab 1 state
  const [guidedCmpProblem, setGuidedCmpProblem] = useState<MultiplicativeComparisonProblem>(() =>
    generateComparisonProblem()
  );
  const [guidedCmpInput, setGuidedCmpInput] = useState('');
  const [guidedCmpFeedback, setGuidedCmpFeedback] = useState<{
    ok: boolean;
    kind?: string;
    message: string;
  } | null>(null);
  const [guidedCmpStepShown, setGuidedCmpStepShown] = useState(false);
  const [guidedCmpSolved, setGuidedCmpSolved] = useState(false);

  // Guided Tabs 2 & 3 state
  const [guidedConvProblem, setGuidedConvProblem] = useState<
    Extract<G4Unit5SprintProblem, { kind: 'conversion' }>
  >(() =>
    generateConversionProblem(parseTab(params.tab) === 'customary' ? 'customary' : 'metric')
  );
  const [guidedConvInput, setGuidedConvInput] = useState('');
  const [guidedConvFeedback, setGuidedConvFeedback] = useState<{
    ok: boolean;
    kind?: string;
    message: string;
  } | null>(null);
  const [guidedConvStepShown, setGuidedConvStepShown] = useState(false);
  const [guidedConvSolved, setGuidedConvSolved] = useState(false);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G4Unit5SprintProblem>(() =>
    generateG4Unit5SprintProblem(parseTab(params.tab))
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{
    ok: boolean;
    kind?: string;
    message: string;
  } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const [sprintRuleShown, setSprintRuleShown] = useState(false);

  // Derived data
  const activeConvSpec = useMemo(() => getConversionSpec(convId), [convId]);
  const safeMinor = useMemo(
    () => Math.max(0, Math.min(activeConvSpec.factor - 1, minorAmt)),
    [activeConvSpec.factor, minorAmt]
  );
  const convSolution = useMemo(
    () => convertUnitsExact(convId, majorAmt, safeMinor),
    [convId, majorAmt, safeMinor]
  );

  const cmpDemoSteps = useMemo(
    () => buildComparisonDemoSteps(baseVal, timesVal),
    [baseVal, timesVal]
  );
  const convDemoSteps = useMemo(
    () => buildConversionDemoSteps(convId, majorAmt, safeMinor),
    [convId, majorAmt, safeMinor]
  );
  const currentDemoSteps = tab === 'times-as-many' ? cmpDemoSteps : convDemoSteps;
  const currentDemoStepIdx = Math.min(demoStep, currentDemoSteps.length - 1);

  const switchComparisonParams = useCallback(
    (nextBase: number, nextTimes: number) => {
      const clampedB = Math.max(2, Math.min(25, nextBase));
      const clampedT = Math.max(2, Math.min(12, nextTimes));
      setBaseVal(clampedB);
      setTimesVal(clampedT);
      setDemoBaseDraft(String(clampedB));
      setDemoTimesDraft(String(clampedT));
      setDemoCustomErr(null);
      setDemoStep(0);
      setAutoPlay(false);
      updateParams({ base: String(clampedB), times: String(clampedT) });
    },
    [updateParams]
  );

  const switchConversionParams = useCallback(
    (nextConvId: UnitConversionId, nextMajor: number, nextMinor: number) => {
      const spec = getConversionSpec(nextConvId);
      const clampedMajor = Math.max(1, Math.min(25, nextMajor));
      const clampedMinor = Math.max(0, Math.min(spec.factor - 1, nextMinor));
      setConvId(spec.id);
      setMajorAmt(clampedMajor);
      setMinorAmt(clampedMinor);
      setDemoMajorDraft(String(clampedMajor));
      setDemoMinorDraft(String(clampedMinor));
      setDemoCustomErr(null);
      setDemoStep(0);
      setAutoPlay(false);
      updateParams({
        convId: spec.id,
        amt: String(clampedMajor),
        min: clampedMinor > 0 ? String(clampedMinor) : undefined,
      });
    },
    [updateParams]
  );

  const handleApplyDemoCustom = useCallback(() => {
    if (tab === 'times-as-many') {
      const bTrim = demoBaseDraft.trim();
      const tTrim = demoTimesDraft.trim();
      if (!/^\d+$/.test(bTrim) || !/^\d+$/.test(tTrim)) {
        playSound('nudge');
        setDemoCustomErr('Enter whole numbers: Base 2–25 and Times 2–12.');
        return;
      }
      const b = Number.parseInt(bTrim, 10);
      const t = Number.parseInt(tTrim, 10);
      if (b < 2 || b > 25 || t < 2 || t > 12) {
        playSound('nudge');
        setDemoCustomErr('Keep Base between 2 and 25, and Times between 2 and 12.');
        return;
      }
      playSound('click');
      switchComparisonParams(b, t);
      return;
    }

    const majTrim = demoMajorDraft.trim();
    const minTrim = demoMinorDraft.trim() || '0';
    if (!/^\d+$/.test(majTrim) || !/^\d+$/.test(minTrim)) {
      playSound('nudge');
      setDemoCustomErr(`Enter whole numbers: ${activeConvSpec.fromPlural} 1–25 and ${activeConvSpec.toPlural} 0–${activeConvSpec.factor - 1}.`);
      return;
    }
    const maj = Number.parseInt(majTrim, 10);
    const min = Number.parseInt(minTrim, 10);
    if (maj < 1 || maj > 25 || min < 0 || min >= activeConvSpec.factor) {
      playSound('nudge');
      setDemoCustomErr(`Keep ${activeConvSpec.fromPlural} between 1 and 25, and extra ${activeConvSpec.toPlural} between 0 and ${activeConvSpec.factor - 1}.`);
      return;
    }
    playSound('click');
    switchConversionParams(convId, maj, min);
  }, [
    tab,
    demoBaseDraft,
    demoTimesDraft,
    demoMajorDraft,
    demoMinorDraft,
    activeConvSpec.fromPlural,
    activeConvSpec.toPlural,
    activeConvSpec.factor,
    convId,
    playSound,
    switchComparisonParams,
    switchConversionParams,
  ]);

  const nextGuidedCmpProblem = useCallback(() => {
    setGuidedCmpProblem(generateComparisonProblem());
    setGuidedCmpInput('');
    setGuidedCmpFeedback(null);
    setGuidedCmpStepShown(false);
    setGuidedCmpSolved(false);
  }, []);

  const nextGuidedConvProblem = useCallback((category: 'metric' | 'customary') => {
    setGuidedConvProblem(generateConversionProblem(category));
    setGuidedConvInput('');
    setGuidedConvFeedback(null);
    setGuidedConvStepShown(false);
    setGuidedConvSolved(false);
  }, []);

  const nextSprintProblem = useCallback(
    (nextTab?: G4Unit5Tab) => {
      setSprintProblem(
        generateG4Unit5SprintProblem(nextTab ?? tab, Math.random, getG4Unit5SprintKey(sprintProblem))
      );
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
      setSprintRuleShown(false);
    },
    [tab, sprintProblem]
  );

  const handleCheckGuidedCmp = useCallback(() => {
    if (guidedCmpSolved) return;
    const raw = guidedCmpInput.trim();
    if (!raw) return;
    const guess = Number.parseInt(raw, 10);
    const fb = checkMultiplicativeComparisonGuess(
      guidedCmpProblem.base,
      guidedCmpProblem.times,
      guidedCmpProblem.unknown,
      guess
    );
    setGuidedCmpFeedback({ ok: fb.ok, kind: fb.kind, message: fb.message });
    playSound(fb.ok ? 'correct' : 'nudge');
    if (fb.ok) setGuidedCmpSolved(true);
  }, [guidedCmpSolved, guidedCmpInput, guidedCmpProblem, playSound]);

  const handleCheckGuidedConv = useCallback(() => {
    if (guidedConvSolved) return;
    const raw = guidedConvInput.trim();
    if (!raw) return;
    const guess = Number.parseInt(raw, 10);
    const fb = checkConversionGuess(
      guidedConvProblem.convId,
      guidedConvProblem.major,
      guidedConvProblem.minor,
      guess
    );
    setGuidedConvFeedback({ ok: fb.ok, kind: fb.kind, message: fb.message });
    playSound(fb.ok ? 'correct' : 'nudge');
    if (fb.ok) setGuidedConvSolved(true);
  }, [guidedConvSolved, guidedConvInput, guidedConvProblem, playSound]);

  const handleSprintSubmit = useCallback(() => {
    if (sprintSolved) return;
    const raw = sprintInput.trim();
    if (!raw) return;
    const guess = Number.parseInt(raw, 10);

    if (sprintProblem.kind === 'comparison') {
      const fb = checkMultiplicativeComparisonGuess(
        sprintProblem.base,
        sprintProblem.times,
        sprintProblem.unknown,
        guess
      );
      setSprintFeedback({ ok: fb.ok, kind: fb.kind, message: fb.message });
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
    } else {
      const fb = checkConversionGuess(
        sprintProblem.convId,
        sprintProblem.major,
        sprintProblem.minor,
        guess
      );
      setSprintFeedback({ ok: fb.ok, kind: fb.kind, message: fb.message });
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
    }
  }, [sprintSolved, sprintInput, sprintProblem, playSound]);

  // Demo Auto-Play timer (StrictMode-safe: playSound runs outside state updater)
  useEffect(() => {
    if (mode !== 'demo' || !autoPlay) return;
    if (demoStep >= currentDemoSteps.length - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = Math.min(demoStep + 1, currentDemoSteps.length - 1);
      setDemoStep(next);
      playSound(next >= currentDemoSteps.length - 1 ? 'complete' : 'step');
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, autoPlay, demoStep, currentDemoSteps.length, speed, playSound]);

  // Demo keyboard arrows
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep < currentDemoSteps.length - 1) {
          const next = demoStep + 1;
          setDemoStep(next);
          playSound(next >= currentDemoSteps.length - 1 ? 'complete' : 'step');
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
  }, [mode, demoStep, currentDemoSteps.length, playSound]);

  // On-screen keypad wiring
  useEffect(() => {
    if (mode === 'sprint' && !sprintSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintSubmit();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 6 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'guided' && tab === 'times-as-many' && !guidedCmpSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleCheckGuidedCmp();
        else if (key === 'BACKSPACE') setGuidedCmpInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedCmpInput('');
        else if (key !== '.') setGuidedCmpInput((v) => (v.length < 6 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'guided' && tab !== 'times-as-many' && !guidedConvSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleCheckGuidedConv();
        else if (key === 'BACKSPACE') setGuidedConvInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedConvInput('');
        else if (key !== '.') setGuidedConvInput((v) => (v.length < 6 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [
    mode,
    tab,
    sprintSolved,
    guidedCmpSolved,
    guidedConvSolved,
    handleSprintSubmit,
    handleCheckGuidedCmp,
    handleCheckGuidedConv,
    registerKeypadHandler,
  ]);

  // Speech text sync
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') {
      return sprintFeedback?.message ?? sprintProblem.prompt;
    }
    if (mode === 'demo') {
      const step = currentDemoSteps[currentDemoStepIdx];
      return step ? `${step.title}. ${step.narration}` : null;
    }
    if (mode === 'guided') {
      if (tab === 'times-as-many') {
        return guidedCmpFeedback?.message ?? guidedCmpProblem.storyPrompt;
      }
      return guidedConvFeedback?.message ?? guidedConvProblem.prompt;
    }
    if (tab === 'times-as-many') {
      return `${timesVal} times as many as ${baseVal} equals ${baseVal * timesVal}.`;
    }
    return convSolution.expressionLabel;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem,
    currentDemoSteps,
    currentDemoStepIdx,
    guidedCmpFeedback,
    guidedCmpProblem,
    guidedConvFeedback,
    guidedConvProblem,
    timesVal,
    baseVal,
    convSolution.expressionLabel,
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
    if (nextMode === 'sprint') {
      nextSprintProblem(tab);
    } else if (nextMode === 'guided' && tab !== 'times-as-many') {
      nextGuidedConvProblem(tab);
    }
    updateParams({ mode: nextMode });
  };

  const handleTabChange = (nextTab: G4Unit5Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);

    if (nextTab === 'metric' || nextTab === 'customary') {
      const alignedConv = defaultConvForTab(nextTab, convId);
      if (alignedConv !== convId) {
        const spec = getConversionSpec(alignedConv);
        setConvId(spec.id);
        setMajorAmt(spec.defaultAmount);
        setMinorAmt(0);
        updateParams({ tab: nextTab, convId: spec.id, amt: String(spec.defaultAmount), min: undefined });
      } else {
        updateParams({ tab: nextTab });
      }
      if (mode === 'guided') {
        nextGuidedConvProblem(nextTab);
      }
    } else {
      updateParams({ tab: nextTab });
    }

    if (mode === 'sprint') {
      nextSprintProblem(nextTab);
    }
  };

  const availableConversions = tab === 'metric' ? METRIC_CONVERSIONS : CUSTOMARY_CONVERSIONS;
  const activeDemoCmpStep = cmpDemoSteps[Math.min(demoStep, cmpDemoSteps.length - 1)];
  const activeDemoConvStep = convDemoSteps[Math.min(demoStep, convDemoSteps.length - 1)];

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const convIdRef = useRef(convId);
  convIdRef.current = convId;
  const paramConvIdRef = useRef(params.convId);
  paramConvIdRef.current = params.convId;
  const nextGuidedConvProblemRef = useRef(nextGuidedConvProblem);
  nextGuidedConvProblemRef.current = nextGuidedConvProblem;
  const nextSprintProblemRef = useRef(nextSprintProblem);
  nextSprintProblemRef.current = nextSprintProblem;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);

    if (nextTab === 'metric' || nextTab === 'customary') {
      const alignedConv = defaultConvForTab(nextTab, paramConvIdRef.current);
      if (alignedConv !== convIdRef.current) {
        const spec = getConversionSpec(alignedConv);
        setConvId(spec.id);
        setMajorAmt(spec.defaultAmount);
        setMinorAmt(0);
      }
      if (modeRef.current === 'guided') {
        nextGuidedConvProblemRef.current(nextTab);
      }
    }

    if (modeRef.current === 'sprint') {
      nextSprintProblemRef.current(nextTab);
    }
  }, [params.tab]);

  const storySpec: WordProblemSpec = useMemo(() => {
    if (mode === 'sprint') {
      if (sprintProblem.kind === 'comparison') {
        return {
          kind: 'g4-comparison-measurement',
          sub: 'times-as-many',
          base: sprintProblem.unknown === 'base' && !sprintSolved ? undefined : sprintProblem.base,
          times: sprintProblem.unknown === 'times' && !sprintSolved ? undefined : sprintProblem.times,
          total: sprintProblem.unknown === 'total' && !sprintSolved ? undefined : sprintProblem.total,
          unknown: sprintSolved ? undefined : sprintProblem.unknown,
        };
      }
      return {
        kind: 'g4-comparison-measurement',
        sub: 'conversion',
        major: sprintProblem.major,
        fromUnit: sprintProblem.spec.fromUnit,
        toUnit: sprintProblem.spec.toUnit,
        minor: sprintProblem.minor > 0 ? sprintProblem.minor : undefined,
      };
    }
    if (mode === 'guided') {
      if (tab === 'times-as-many') {
        return {
          kind: 'g4-comparison-measurement',
          sub: 'times-as-many',
          base: guidedCmpProblem.unknown === 'base' && !guidedCmpSolved ? undefined : guidedCmpProblem.base,
          times: guidedCmpProblem.unknown === 'times' && !guidedCmpSolved ? undefined : guidedCmpProblem.times,
          total: guidedCmpProblem.unknown === 'total' && !guidedCmpSolved ? undefined : guidedCmpProblem.total,
          unknown: guidedCmpSolved ? undefined : guidedCmpProblem.unknown,
        };
      }
      return {
        kind: 'g4-comparison-measurement',
        sub: 'conversion',
        major: guidedConvProblem.major,
        fromUnit: guidedConvProblem.spec.fromUnit,
        toUnit: guidedConvProblem.spec.toUnit,
        minor: guidedConvProblem.minor > 0 ? guidedConvProblem.minor : undefined,
      };
    }
    if (tab === 'times-as-many') {
      return {
        kind: 'g4-comparison-measurement',
        sub: 'times-as-many',
        base: baseVal,
        times: timesVal,
        unknown: 'total',
      };
    }
    return {
      kind: 'g4-comparison-measurement',
      sub: 'conversion',
      major: majorAmt,
      fromUnit: activeConvSpec.fromUnit,
      toUnit: activeConvSpec.toUnit,
      minor: safeMinor > 0 ? safeMinor : undefined,
    };
  }, [
    mode,
    tab,
    sprintProblem,
    sprintSolved,
    guidedCmpProblem,
    guidedCmpSolved,
    guidedConvProblem,
    baseVal,
    timesVal,
    majorAmt,
    activeConvSpec.fromUnit,
    activeConvSpec.toUnit,
    safeMinor,
  ]);

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-indigo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
          <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 4 · Unit 5 · 4.OA.A.1–2, 4.MD.A
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          Multiplicative Comparison &amp; Measurement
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
          title="How Multiplicative Comparison & Measurement Work"
          steps={[
            {
              label: 'Times As Many = Equal Groups',
              detail: '"4 times as many as 6" builds 4 equal bars of 6 (4 × 6 = 24), never 4 + 6.',
              roleClass: 'role-slate',
            },
            {
              label: 'Larger → Smaller = Multiply',
              detail: 'Converting a larger unit (m, lb, hr) into a smaller unit (cm, oz, min) makes MORE pieces, so multiply down the table.',
              roleClass: 'role-amber',
            },
            {
              label: 'Mixed Units: Convert First',
              detail: 'For 2 m 5 cm, convert 2 m = 200 cm first, then add 5 cm to get 205 cm.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Watch out for the additive trap ('4 times as many as 6' is 4 × 6 = 24, not 4 + 6 = 10) and never glue mixed units together (2 m 5 cm is 205 cm, not 25 cm)!"
        />
        <StoryContextCard className="mb-3" problem={buildWordProblem(storySpec)} />
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Multiplicative comparison and measurement tabs"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-indigo-200/80 bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5"
        >
          {(
            [
              { id: 'times-as-many', label: 'Times As Many (4.OA.A)', short: 'Times ×' },
              { id: 'metric', label: 'Metric Units (4.MD.A)', short: 'Metric' },
              { id: 'customary', label: 'Customary & Time (4.MD.A)', short: 'Customary' },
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
                nextSprintProblem(tab);
              }}
            />

            <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="role-indigo rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                  {sprintProblem.kind === 'comparison'
                    ? 'Times As Many'
                    : sprintProblem.tab === 'metric'
                      ? 'Metric Conversion'
                      : 'Customary & Time Conversion'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={sprintRuleShown}
                    onClick={() => {
                      playSound('click');
                      setSprintRuleShown((v) => !v);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    {sprintRuleShown ? 'Hide Step' : 'Show Step'}
                  </button>
                  <SpeakButton text={sprintProblem.prompt} />
                </div>
              </div>

              <h2 className="tabular-nums mb-4 text-lg font-black text-[var(--ink)] sm:text-2xl">
                {sprintProblem.prompt}
              </h2>

              {sprintRuleShown && (
                <div className="role-indigo animate-step-pop mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-bold sm:text-sm">
                  Step tip: <span className="tabular-nums font-black">{sprintProblem.stepHint}</span>
                </div>
              )}

              {sprintProblem.kind === 'comparison' && (
                <div className="mb-4">
                  <TapeDiagramSvg
                    base={sprintProblem.base}
                    times={sprintProblem.times}
                    unknown={sprintProblem.unknown}
                    revealed={sprintSolved}
                    showAdditiveGhost={sprintFeedback?.kind === 'additive-trap' || sprintSolved}
                    showTotal={sprintSolved || sprintProblem.unknown !== 'total'}
                  />
                </div>
              )}

              {sprintProblem.kind === 'conversion' && sprintSolved && (
                <div className="mb-4">
                  <ConversionEquivalenceView
                    spec={sprintProblem.spec}
                    major={sprintProblem.major}
                    minor={sprintProblem.minor}
                    hideTargetResult={false}
                    revealTable={true}
                    revealIntermediate={true}
                  />
                </div>
              )}

              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  value={sprintInput}
                  disabled={sprintSolved}
                  onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSprintSubmit();
                  }}
                  aria-label="Enter your answer"
                  placeholder="Type answer..."
                  className="tabular-nums h-12 w-36 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                />
                {sprintProblem.kind === 'conversion' && (
                  <span className="text-sm font-black text-[var(--ink-muted)]">
                    {sprintProblem.spec.toUnit}
                  </span>
                )}
                <button
                  type="button"
                  disabled={sprintSolved || !sprintInput.trim()}
                  onClick={handleSprintSubmit}
                  className="min-h-[48px] rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-indigo-800 disabled:opacity-45"
                >
                  Check Answer
                </button>
              </div>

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
            {/* Presets & Custom Demo Loader */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {tab === 'times-as-many'
                  ? COMPARISON_PRESETS.map((p) => (
                      <button
                        key={`${p.base}-${p.times}`}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          switchComparisonParams(p.base, p.times);
                        }}
                        className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                          baseVal === p.base && timesVal === p.times
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                        }`}
                      >
                        {p.times} × {p.base}
                      </button>
                    ))
                  : availableConversions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const sampleMinor = c.id === 'm-cm' ? 35 : c.id === 'ft-in' ? 4 : 0;
                          switchConversionParams(c.id, c.defaultAmount, sampleMinor);
                        }}
                        className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                          convId === c.id
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                        }`}
                      >
                        {c.fromUnit} → {c.toUnit}
                      </button>
                    ))}
              </div>

              {tab === 'times-as-many' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={demoTimesDraft}
                    onChange={(e) => setDemoTimesDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyDemoCustom();
                    }}
                    aria-label="Custom times multiplier (2 to 12)"
                    className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                  />
                  <span className="text-xs font-black text-[var(--ink-soft)]">×</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={demoBaseDraft}
                    onChange={(e) => setDemoBaseDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyDemoCustom();
                    }}
                    aria-label="Custom base amount (2 to 25)"
                    className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                  />
                  <button
                    type="button"
                    onClick={handleApplyDemoCustom}
                    className="min-h-[44px] rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-800"
                  >
                    Load
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={demoMajorDraft}
                    onChange={(e) => setDemoMajorDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyDemoCustom();
                    }}
                    aria-label={`Custom ${activeConvSpec.fromPlural} (1 to 25)`}
                    className="tabular-nums h-11 w-16 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                  />
                  <span className="text-xs font-black text-[var(--ink-soft)]">{activeConvSpec.fromUnit}</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={demoMinorDraft}
                    onChange={(e) => setDemoMinorDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyDemoCustom();
                    }}
                    aria-label={`Custom extra ${activeConvSpec.toPlural}`}
                    className="tabular-nums h-11 w-16 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                  />
                  <span className="text-xs font-black text-[var(--ink-soft)]">{activeConvSpec.toUnit}</span>
                  <button
                    type="button"
                    onClick={handleApplyDemoCustom}
                    className="min-h-[44px] rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-800"
                  >
                    Load
                  </button>
                </div>
              )}
            </div>

            {demoCustomErr && (
              <div role="status" aria-live="polite" className="role-rose rounded-xl border px-3 py-2 text-xs font-bold">
                {demoCustomErr}
              </div>
            )}

            {/* Narration Banner */}
            <div className="role-indigo rounded-2xl border-2 p-3.5 sm:p-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="tabular-nums text-xs font-black uppercase tracking-wide text-indigo-800">
                  Step {currentDemoSteps[currentDemoStepIdx].stepNumber} of {currentDemoSteps.length} ·{' '}
                  {currentDemoSteps[currentDemoStepIdx].title}
                </div>
                <SpeakButton
                  text={`${currentDemoSteps[currentDemoStepIdx].title}. ${currentDemoSteps[currentDemoStepIdx].narration}`}
                />
              </div>
              <p className="text-sm font-bold leading-snug text-indigo-950 sm:text-base">
                {currentDemoSteps[currentDemoStepIdx].narration}
              </p>
            </div>

            {/* Demo Visual Stage */}
            {tab === 'times-as-many' ? (
              <TapeDiagramSvg
                base={baseVal}
                times={timesVal}
                unknown="total"
                revealed={true}
                showGroups={activeDemoCmpStep.showGroups}
                showAdditiveGhost={activeDemoCmpStep.showAdditiveGhost}
                showTotal={activeDemoCmpStep.showTotal}
              />
            ) : (
              <ConversionEquivalenceView
                spec={activeConvSpec}
                major={majorAmt}
                minor={safeMinor}
                hideTargetResult={!activeDemoConvStep.revealTotal}
                revealTable={activeDemoConvStep.revealTable}
                revealIntermediate={activeDemoConvStep.revealMajorMultiply}
              />
            )}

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
                  disabled={demoStep >= currentDemoSteps.length - 1}
                  onClick={() => {
                    setAutoPlay(false);
                    if (demoStep < currentDemoSteps.length - 1) {
                      const next = demoStep + 1;
                      setDemoStep(next);
                      playSound(next >= currentDemoSteps.length - 1 ? 'complete' : 'step');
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
                    if (demoStep >= currentDemoSteps.length - 1) setDemoStep(0);
                    setAutoPlay((v) => !v);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold ${
                    autoPlay
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-indigo-300 bg-white text-indigo-900'
                  }`}
                >
                  {autoPlay ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  )}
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
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 text-xs font-extrabold capitalize transition ${
                        speed === s
                          ? 'bg-indigo-700 text-white'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {currentDemoStepIdx + 1} / {currentDemoSteps.length}
                </span>
                <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">
                  Keys: ← →
                </span>
              </div>
            </div>
          </div>
        ) : tab === 'times-as-many' ? (
          /* TAB 1: TIMES AS MANY (EXPLORE & GUIDED) */
          mode === 'explore' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    Presets:
                  </span>
                  {COMPARISON_PRESETS.map((p) => (
                    <button
                      key={`${p.base}-${p.times}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        switchComparisonParams(p.base, p.times);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        baseVal === p.base && timesVal === p.times
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {p.times} × {p.base}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  aria-pressed={showAdditiveGhost}
                  onClick={() => {
                    playSound('click');
                    setShowAdditiveGhost((v) => !v);
                  }}
                  className={`min-h-[44px] rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold transition ${
                    showAdditiveGhost
                      ? 'role-rose'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {showAdditiveGhost ? 'Hide Additive Trap (a + k)' : 'Show Additive Trap (a + k)'}
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-[var(--ink)]">
                    <span>Base Amount (1×)</span>
                    <span className="role-slate tabular-nums rounded-lg border px-2 py-0.5 text-sm font-black">
                      {baseVal}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease base amount"
                      onClick={() => switchComparisonParams(baseVal - 1, timesVal)}
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] font-black"
                    >
                      −
                    </button>
                    <input
                      type="range"
                      min={2}
                      max={25}
                      value={baseVal}
                      aria-label="Base amount"
                      onChange={(e) =>
                        switchComparisonParams(Number.parseInt(e.target.value, 10), timesVal)
                      }
                      className="w-full accent-indigo-700"
                    />
                    <button
                      type="button"
                      aria-label="Increase base amount"
                      onClick={() => switchComparisonParams(baseVal + 1, timesVal)}
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] font-black"
                    >
                      +
                    </button>
                  </div>
                </label>

                <label className="block rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-[var(--ink)]">
                    <span>Times As Many (k×)</span>
                    <span className="role-indigo tabular-nums rounded-lg border px-2 py-0.5 text-sm font-black">
                      {timesVal}×
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease times multiplier"
                      onClick={() => switchComparisonParams(baseVal, timesVal - 1)}
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] font-black"
                    >
                      −
                    </button>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      value={timesVal}
                      aria-label="Times as many multiplier"
                      onChange={(e) =>
                        switchComparisonParams(baseVal, Number.parseInt(e.target.value, 10))
                      }
                      className="w-full accent-indigo-700"
                    />
                    <button
                      type="button"
                      aria-label="Increase times multiplier"
                      onClick={() => switchComparisonParams(baseVal, timesVal + 1)}
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] font-black"
                    >
                      +
                    </button>
                  </div>
                </label>
              </div>

              <TapeDiagramSvg
                base={baseVal}
                times={timesVal}
                unknown="total"
                revealed={true}
                showGroups={true}
                showAdditiveGhost={showAdditiveGhost}
                showTotal={true}
              />

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="role-emerald rounded-2xl border-2 p-3 text-center">
                  <div className="text-[11px] font-black uppercase tracking-wide">
                    Multiplicative Equation
                  </div>
                  <div className="tabular-nums mt-1 text-lg font-black">
                    {timesVal} × {baseVal} = {baseVal * timesVal}
                  </div>
                </div>
                <div className="role-indigo rounded-2xl border-2 p-3 text-center">
                  <div className="text-[11px] font-black uppercase tracking-wide">
                    Comparison Statement
                  </div>
                  <div className="tabular-nums mt-1 text-sm font-black">
                    {baseVal * timesVal} is {timesVal} times as many as {baseVal}
                  </div>
                </div>
                <div className="role-rose rounded-2xl border-2 p-3 text-center">
                  <div className="text-[11px] font-black uppercase tracking-wide">
                    Additive Trap (Wrong)
                  </div>
                  <div className="tabular-nums mt-1 text-sm font-black">
                    {baseVal} + {timesVal} = {baseVal + timesVal} (Add ≠ Times!)
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* TAB 1 GUIDED */
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="role-indigo rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                    {guidedCmpProblem.unknown === 'total'
                      ? 'Find the Total'
                      : guidedCmpProblem.unknown === 'times'
                        ? 'Find How Many Times'
                        : 'Find the Base (1×)'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={guidedCmpSolved || guidedCmpStepShown}
                      onClick={() => {
                        playSound('click');
                        setGuidedCmpStepShown(true);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      Show Step
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        nextGuidedCmpProblem();
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                    >
                      <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                      New Problem
                    </button>
                    <SpeakButton text={guidedCmpProblem.storyPrompt} />
                  </div>
                </div>

                <h2 className="tabular-nums mb-4 text-lg font-black text-[var(--ink)] sm:text-xl">
                  {guidedCmpProblem.storyPrompt}
                </h2>

                {guidedCmpStepShown && (
                  <div className="role-indigo animate-step-pop mb-4 rounded-xl border px-3.5 py-2.5 text-sm font-bold">
                    Step tip: Write the multiplicative equation{' '}
                    <span className="tabular-nums font-black">{guidedCmpProblem.equationHint}</span>
                  </div>
                )}

                <div className="mb-4">
                  <TapeDiagramSvg
                    base={guidedCmpProblem.base}
                    times={guidedCmpProblem.times}
                    unknown={guidedCmpProblem.unknown}
                    revealed={guidedCmpSolved}
                    showGroups={true}
                    showAdditiveGhost={
                      guidedCmpFeedback?.kind === 'additive-trap' || guidedCmpSolved
                    }
                    showTotal={guidedCmpSolved || guidedCmpProblem.unknown !== 'total'}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={guidedCmpInput}
                    disabled={guidedCmpSolved}
                    onChange={(e) => setGuidedCmpInput(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCheckGuidedCmp();
                    }}
                    aria-label="Enter comparison answer"
                    placeholder="Enter answer..."
                    className="tabular-nums h-12 w-36 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                  />
                  <button
                    type="button"
                    disabled={guidedCmpSolved || !guidedCmpInput.trim()}
                    onClick={handleCheckGuidedCmp}
                    className="min-h-[48px] rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-indigo-800 disabled:opacity-45"
                  >
                    Check Answer
                  </button>
                </div>

                {guidedCmpFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-4 flex items-start justify-between gap-2.5 rounded-2xl border-2 p-3.5 text-sm font-bold ${
                      guidedCmpFeedback.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{guidedCmpFeedback.message}</span>
                    </div>
                    <SpeakButton text={guidedCmpFeedback.message} />
                  </div>
                )}
              </div>
            </div>
          )
        ) : /* TABS 2 & 3: METRIC & CUSTOMARY (EXPLORE & GUIDED) */
        mode === 'explore' ? (
          <div className="space-y-4">
            {/* Unit pair selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Units:
                </span>
                {availableConversions.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={convId === c.id}
                    onClick={() => {
                      playSound('click');
                      switchConversionParams(c.id, c.defaultAmount, 0);
                    }}
                    className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      convId === c.id
                        ? 'border-indigo-700 bg-indigo-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                    }`}
                  >
                    {c.fromUnit} → {c.toUnit} (×{c.factor})
                  </button>
                ))}
              </div>
            </div>

            {/* Major & Mixed-Unit controls */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-[var(--ink)]">
                  <span>Larger Unit ({activeConvSpec.fromPlural})</span>
                  <span className="role-slate tabular-nums rounded-lg border px-2.5 py-0.5 text-sm font-black">
                    {majorAmt} {activeConvSpec.fromUnit}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease ${activeConvSpec.fromPlural}`}
                    onClick={() => switchConversionParams(convId, majorAmt - 1, safeMinor)}
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] font-black"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={15}
                    value={Math.min(15, majorAmt)}
                    aria-label={`${activeConvSpec.fromPlural} amount`}
                    onChange={(e) =>
                      switchConversionParams(
                        convId,
                        Number.parseInt(e.target.value, 10),
                        safeMinor
                      )
                    }
                    className="w-full accent-indigo-700"
                  />
                  <button
                    type="button"
                    aria-label={`Increase ${activeConvSpec.fromPlural}`}
                    onClick={() => switchConversionParams(convId, majorAmt + 1, safeMinor)}
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] font-black"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-[var(--ink)]">
                  <span>Mixed-Unit Extra ({activeConvSpec.toPlural})</span>
                  <span className="role-indigo tabular-nums rounded-lg border px-2.5 py-0.5 text-sm font-black">
                    +{safeMinor} {activeConvSpec.toUnit}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {minorQuickOptions(activeConvSpec.factor).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={safeMinor === opt}
                      onClick={() => {
                        playSound('click');
                        switchConversionParams(convId, majorAmt, opt);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                        safeMinor === opt
                          ? 'border-indigo-700 bg-indigo-700 text-white'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)]/60 text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {opt === 0 ? 'Pure (0)' : `+${opt} ${activeConvSpec.toUnit}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <ConversionEquivalenceView
              spec={activeConvSpec}
              major={majorAmt}
              minor={safeMinor}
              hideTargetResult={false}
              revealTable={true}
              revealIntermediate={true}
            />
          </div>
        ) : (
          /* TABS 2 & 3 GUIDED */
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="role-indigo rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                  {guidedConvProblem.minor > 0 ? 'Mixed-Unit Conversion' : 'Single-Unit Conversion'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={guidedConvSolved || guidedConvStepShown}
                    onClick={() => {
                      playSound('click');
                      setGuidedConvStepShown(true);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    Show Step
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      nextGuidedConvProblem(tab);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                  >
                    <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                    New Problem
                  </button>
                  <SpeakButton text={guidedConvProblem.prompt} />
                </div>
              </div>

              <h2 className="tabular-nums mb-4 text-lg font-black text-[var(--ink)] sm:text-xl">
                {guidedConvProblem.prompt}
              </h2>

              {guidedConvStepShown && (
                <div className="role-indigo animate-step-pop mb-4 rounded-xl border px-3.5 py-2.5 text-sm font-bold">
                  Step tip: <span className="tabular-nums font-black">{guidedConvProblem.stepHint}</span>
                </div>
              )}

              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  value={guidedConvInput}
                  disabled={guidedConvSolved}
                  onChange={(e) => setGuidedConvInput(e.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCheckGuidedConv();
                  }}
                  aria-label={`Enter answer in ${guidedConvProblem.spec.toPlural}`}
                  placeholder="Enter answer..."
                  className="tabular-nums h-12 w-36 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                />
                <span className="text-sm font-black text-[var(--ink-muted)]">
                  {guidedConvProblem.spec.toUnit}
                </span>
                <button
                  type="button"
                  disabled={guidedConvSolved || !guidedConvInput.trim()}
                  onClick={handleCheckGuidedConv}
                  className="min-h-[48px] rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-indigo-800 disabled:opacity-45"
                >
                  Check Answer
                </button>
              </div>

              {guidedConvFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`animate-step-pop mb-4 flex items-start justify-between gap-2.5 rounded-2xl border-2 p-3.5 text-sm font-bold ${
                    guidedConvFeedback.ok ? 'role-emerald' : 'role-rose'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{guidedConvFeedback.message}</span>
                  </div>
                  <SpeakButton text={guidedConvFeedback.message} />
                </div>
              )}
            </div>

            <ConversionEquivalenceView
              spec={guidedConvProblem.spec}
              major={guidedConvProblem.major}
              minor={guidedConvProblem.minor}
              hideTargetResult={!guidedConvSolved}
              revealTable={true}
              revealIntermediate={guidedConvStepShown || guidedConvSolved}
            />
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
