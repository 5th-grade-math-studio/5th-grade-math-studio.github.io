import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { EarlyReaderToggle } from '../../components/EarlyReaderToggle.tsx';
import { ModeSwitcher, type ColorKeyItem } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { BaseTenBlocksSvg, OpenNumberLineSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useClassroom } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  COMPARE_1000_PRESETS,
  PLACE_VALUE_1000_PRESETS,
  SKIP_COUNT_PRESETS,
  buildCompare1000DemoSteps,
  buildPlaceValue1000DemoSteps,
  buildSkipCountDemoSteps,
  buildSkipCountSequence,
  compareNumbersTo1000,
  decomposeNumberTo1000,
  formatPluralUnit,
  generateG2Unit5SprintProblem,
  getCompare1000Feedback,
  getPlaceValue1000Feedback,
  getSkipCountFeedback,
  validateNumberInputTo1000,
  type CompareSymbol,
  type G2Unit5SprintProblem,
  type G2Unit5Tab,
  type SkipDirection,
  type SkipStep,
} from '../../math/g2NumbersTo1000.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildG2NumbersTo1000Worksheet } from './worksheet.ts';

interface NumbersTo1000StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Hundreds', swatchClass: 'role-slate' },
  { label: 'Tens', swatchClass: 'role-amber' },
  { label: 'Ones / Total', swatchClass: 'role-emerald' },
  { label: 'Regroup / Skip', swatchClass: 'role-indigo' },
];

const TABS: ReadonlyArray<{ id: G2Unit5Tab; label: string }> = [
  { id: 'place-value', label: 'Place Value (0–1,000)' },
  { id: 'skip-count', label: 'Skip-Count (5s, 10s, 100s)' },
  { id: 'compare', label: 'Compare (< = >)' },
];

function parseTab(raw?: string): G2Unit5Tab {
  if (raw === 'place-value' || raw === 'skip-count' || raw === 'compare') return raw;
  return 'place-value';
}

function getSkipCountLineBounds(
  values: readonly number[],
  step: number
): { min: number; max: number } {
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const snap = step >= 100 ? 100 : 10;
  let min = Math.max(0, Math.floor(rawMin / snap) * snap);
  let max = Math.min(1000, Math.ceil(rawMax / snap) * snap);
  if (max - min < snap * 2) {
    if (min >= snap) min -= snap;
    else max = Math.min(1000, max + snap);
  }
  if (max - min < 20) {
    max = Math.min(1000, min + 20);
  }
  return { min, max };
}

const GUIDED_PV_POOL = [342, 407, 580, 265, 709, 830] as const;
const GUIDED_SC_POOL: ReadonlyArray<{
  start: number;
  step: SkipStep;
  direction: SkipDirection;
  missingIdx: number;
}> = [
  { start: 275, step: 10, direction: 'up', missingIdx: 3 },
  { start: 340, step: 100, direction: 'up', missingIdx: 2 },
  { start: 185, step: 5, direction: 'up', missingIdx: 3 },
  { start: 620, step: 10, direction: 'down', missingIdx: 3 },
  { start: 750, step: 100, direction: 'down', missingIdx: 2 },
];
const GUIDED_CMP_POOL: ReadonlyArray<[number, number]> = [
  [312, 289],
  [462, 439],
  [745, 748],
  [605, 605],
  [519, 591],
];

export function NumbersTo1000Studio({ params, updateParams }: NumbersTo1000StudioProps) {
  // Place value state
  const [pvNumber, setPvNumber] = useState<number>(() => {
    const check = validateNumberInputTo1000(params.n ?? '342', 0, 1000);
    return check.valid ? check.value : 342;
  });
  const [pvDraft, setPvDraft] = useState<string>(() => String(pvNumber));
  const [pvErr, setPvErr] = useState<string | null>(null);
  const [exploreHideTotal, setExploreHideTotal] = useState<boolean>(false);
  const [exploreExtraTens, setExploreExtraTens] = useState<number>(0);

  // Skip-count state
  const [scStart, setScStart] = useState<number>(() => {
    const check = validateNumberInputTo1000(params.sc ?? '275', 0, 950);
    return check.valid ? check.value : 275;
  });
  const [scStep, setScStep] = useState<SkipStep>(10);
  const [scDir, setScDir] = useState<SkipDirection>('up');
  const [scDraftStart, setScDraftStart] = useState<string>(() => String(scStart));
  const [scErr, setScErr] = useState<string | null>(null);

  // Compare state
  const [cmpA, setCmpA] = useState<number>(312);
  const [cmpB, setCmpB] = useState<number>(289);
  const [cmpDraftA, setCmpDraftA] = useState<string>('312');
  const [cmpDraftB, setCmpDraftB] = useState<string>('289');
  const [cmpErr, setCmpErr] = useState<string | null>(null);

  // Guided state
  const [guidedPvIdx, setGuidedPvIdx] = useState<number>(0);
  const [guidedPvStep, setGuidedPvStep] = useState<1 | 2 | 3>(1);
  const [guidedScIdx, setGuidedScIdx] = useState<number>(0);
  const [guidedCmpIdx, setGuidedCmpIdx] = useState<number>(0);
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{
    kind: 'ok' | 'err' | 'info';
    text: string;
  } | null>(null);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | G2Unit5Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G2Unit5SprintProblem>(() =>
    generateG2Unit5SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Math derivations
  const pvDecomp = useMemo(() => decomposeNumberTo1000(pvNumber), [pvNumber]);
  const pvDemoSteps = useMemo(() => buildPlaceValue1000DemoSteps(pvNumber), [pvNumber]);

  const scSequence = useMemo(
    () => buildSkipCountSequence(scStart, scStep, 5, scDir),
    [scStart, scStep, scDir]
  );
  const scDemoSteps = useMemo(() => buildSkipCountDemoSteps(scSequence), [scSequence]);

  const cmpResult = useMemo(() => compareNumbersTo1000(cmpA, cmpB), [cmpA, cmpB]);
  const cmpDecompA = useMemo(() => decomposeNumberTo1000(cmpA), [cmpA]);
  const cmpDecompB = useMemo(() => decomposeNumberTo1000(cmpB), [cmpB]);
  const cmpDemoSteps = useMemo(() => buildCompare1000DemoSteps(cmpA, cmpB), [cmpA, cmpB]);

  const guidedPvVal = GUIDED_PV_POOL[guidedPvIdx % GUIDED_PV_POOL.length];
  const guidedPvDecomp = useMemo(() => decomposeNumberTo1000(guidedPvVal), [guidedPvVal]);
  const guidedScCfg = GUIDED_SC_POOL[guidedScIdx % GUIDED_SC_POOL.length];
  const guidedScSeq = useMemo(
    () => buildSkipCountSequence(guidedScCfg.start, guidedScCfg.step, 5, guidedScCfg.direction),
    [guidedScCfg]
  );
  const [guidedCmpA, guidedCmpB] = GUIDED_CMP_POOL[guidedCmpIdx % GUIDED_CMP_POOL.length];
  const guidedCmpDecompA = useMemo(() => decomposeNumberTo1000(guidedCmpA), [guidedCmpA]);
  const guidedCmpDecompB = useMemo(() => decomposeNumberTo1000(guidedCmpB), [guidedCmpB]);

  const currentTabFromParams = parseTab(params.tab);
  const demoStepCount =
    currentTabFromParams === 'place-value'
      ? pvDemoSteps.length
      : currentTabFromParams === 'skip-count'
        ? scDemoSteps.length
        : cmpDemoSteps.length;

  const activeModeFromParams = params.mode ?? 'explore';

  // Forward-declare keypad handler via ref so useStudioShell always calls fresh closure
  const keypadActionRef = useRef<((key: KeypadKey) => void) | null>(null);
  const stableKeypadHandler = useCallback((key: KeypadKey) => {
    keypadActionRef.current?.(key);
  }, []);

  const { setActiveSpeechText } = useClassroom();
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
  } = useStudioShell<G2Unit5Tab>({
    grade: 2,
    params,
    updateParams,
    buildWorksheet: buildG2NumbersTo1000Worksheet,
    defaultMode: 'explore',
    defaultTab: 'place-value',
    parseTab,
    demoStepCount,
    keypadHandler:
      activeModeFromParams === 'guided' || activeModeFromParams === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  const activePvDemo = pvDemoSteps[Math.min(demoStep, pvDemoSteps.length - 1)] ?? pvDemoSteps[0];
  const activeScDemo = scDemoSteps[Math.min(demoStep, scDemoSteps.length - 1)] ?? scDemoSteps[0];
  const activeCmpDemo = cmpDemoSteps[Math.min(demoStep, cmpDemoSteps.length - 1)] ?? cmpDemoSteps[0];

  const activeSpeechText = useMemo(() => {
    if (mode === 'explore') {
      if (tab === 'place-value') {
        return `${pvNumber.toLocaleString('en-US')}: ${pvDecomp.unitForm}. Expanded form: ${pvDecomp.expandedForm}.`;
      }
      if (tab === 'skip-count') {
        return scSequence.narration;
      }
      return cmpResult.reason;
    }
    if (mode === 'demo') {
      if (tab === 'place-value') return `Step ${activePvDemo.stepNumber}: ${activePvDemo.title}. ${activePvDemo.narration}`;
      if (tab === 'skip-count') return `Step ${activeScDemo.stepNumber}: ${activeScDemo.title}. ${activeScDemo.narration}`;
      return `Step ${activeCmpDemo.stepNumber}: ${activeCmpDemo.title}. ${activeCmpDemo.narration}`;
    }
    if (mode === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (tab === 'place-value') {
        if (guidedPvStep === 1) return 'Step 1: How many hundreds flats do you see?';
        if (guidedPvStep === 2) return 'Step 2: How many tens rods do you see?';
        return 'Step 3: Write the complete 3-digit number shown by the blocks.';
      }
      if (tab === 'skip-count') {
        return `Find the missing number when skip-counting by ${guidedScCfg.step}s starting at ${guidedScCfg.start}.`;
      }
      return `Compare ${guidedCmpA} and ${guidedCmpB}. Choose less than, equal to, or greater than.`;
    }
    return sprintFeedback?.text ?? sprintProblem.prompt;
  }, [
    mode,
    tab,
    pvNumber,
    pvDecomp,
    scSequence,
    cmpResult,
    activePvDemo,
    activeScDemo,
    activeCmpDemo,
    guidedFeedback,
    guidedPvStep,
    guidedScCfg,
    guidedCmpA,
    guidedCmpB,
    sprintFeedback,
    sprintProblem.prompt,
  ]);
  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  // Reset guided/sprint helpers on tab or mode switch
  const resetGuidedState = useCallback(() => {
    setGuidedPvStep(1);
    setGuidedInput('');
    setGuidedShowStep(false);
    setGuidedDone(false);
    setGuidedFeedback(null);
  }, []);

  const handleModeChange = (nextMode: typeof mode) => {
    setMode(nextMode);
    setDemoStep(0);
    resetGuidedState();
    if (nextMode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(tab);
      setSprintProblem((prev) => generateG2Unit5SprintProblem(tab, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  const handleTabChange = (nextTab: G2Unit5Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedState();
    if (mode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(nextTab);
      setSprintProblem((prev) => generateG2Unit5SprintProblem(nextTab, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  // Place value loaders
  const applyPvNumber = useCallback(
    (n: number) => {
      const clamped = Math.max(0, Math.min(1000, Math.round(n)));
      setPvNumber(clamped);
      setPvDraft(String(clamped));
      setPvErr(null);
      setExploreExtraTens(0);
      setDemoStep(0);
      setAutoPlay(false);
      updateParams({ n: String(clamped) });
    },
    [setAutoPlay, setDemoStep, updateParams]
  );

  const handleLoadPvCustom = () => {
    const check = validateNumberInputTo1000(pvDraft, 0, 1000, 'Number');
    if (!check.valid) {
      playSound('nudge');
      setPvErr(check.error ?? 'Enter a whole number from 0 to 1,000.');
      return;
    }
    playSound('click');
    applyPvNumber(check.value);
  };

  // Skip-count loaders
  const applySkipStart = (start: number, step: SkipStep = scStep, dir: SkipDirection = scDir) => {
    const clamped = Math.max(0, Math.min(1000, Math.round(start)));
    setScStart(clamped);
    setScStep(step);
    setScDir(dir);
    setScDraftStart(String(clamped));
    setScErr(null);
    setDemoStep(0);
    setAutoPlay(false);
    updateParams({ sc: String(clamped) });
  };

  const handleLoadScCustom = () => {
    const check = validateNumberInputTo1000(scDraftStart, 0, 995, 'Start number');
    if (!check.valid) {
      playSound('nudge');
      setScErr(check.error ?? 'Enter a whole number from 0 to 995.');
      return;
    }
    playSound('click');
    applySkipStart(check.value);
  };

  // Compare loaders
  const applyComparePair = (a: number, b: number) => {
    const ca = Math.max(0, Math.min(1000, Math.round(a)));
    const cb = Math.max(0, Math.min(1000, Math.round(b)));
    setCmpA(ca);
    setCmpB(cb);
    setCmpDraftA(String(ca));
    setCmpDraftB(String(cb));
    setCmpErr(null);
    setDemoStep(0);
    setAutoPlay(false);
  };

  const handleLoadCompareCustom = () => {
    const ca = validateNumberInputTo1000(cmpDraftA, 0, 1000, 'First number');
    const cb = validateNumberInputTo1000(cmpDraftB, 0, 1000, 'Second number');
    if (!ca.valid || !cb.valid) {
      playSound('nudge');
      setCmpErr(ca.error ?? cb.error ?? 'Enter whole numbers from 0 to 1,000.');
      return;
    }
    playSound('click');
    applyComparePair(ca.value, cb.value);
  };

  // Guided handlers
  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    if (tab === 'place-value') {
      const cleaned = guidedInput.trim().replace(/,/g, '');
      if (!cleaned || !/^\d+$/.test(cleaned)) {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: 'Type a whole number using digits 0–9.' });
        return;
      }
      const guess = Number.parseInt(cleaned, 10);
      if (guidedPvStep === 1) {
        if (guess === guidedPvDecomp.displayHundreds) {
          playSound('correct');
          setGuidedPvStep(2);
          setGuidedInput('');
          setGuidedShowStep(false);
          setGuidedFeedback({
            kind: 'ok',
            text: `Yes! There are ${formatPluralUnit(guidedPvDecomp.displayHundreds, 'hundred', 'hundreds')}. Now count the tens rods.`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 20);
        } else {
          playSound('nudge');
          const fb = getPlaceValue1000Feedback(cleaned, guidedPvDecomp.displayHundreds, 'hundreds-count');
          setGuidedFeedback({ kind: 'err', text: fb.message });
        }
        return;
      }
      if (guidedPvStep === 2) {
        if (guess === guidedPvDecomp.tens) {
          playSound('correct');
          setGuidedPvStep(3);
          setGuidedInput('');
          setGuidedShowStep(false);
          setGuidedFeedback({
            kind: 'ok',
            text: `Great! There ${guidedPvDecomp.tens === 1 ? 'is 1 ten' : `are ${guidedPvDecomp.tens} tens`}. Now write the complete 3-digit number!`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 20);
        } else {
          playSound('nudge');
          setGuidedFeedback({
            kind: 'err',
            text: 'Count the amber Tens rods in the middle column (enter 0 if that column is empty).',
          });
        }
        return;
      }
      const fb = getPlaceValue1000Feedback(cleaned, guidedPvVal, 'value');
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: `${fb.message} (${guidedPvDecomp.expandedForm})` });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    if (tab === 'skip-count') {
      const fb = getSkipCountFeedback(guidedInput, guidedScSeq.values, guidedScCfg.missingIdx, guidedScCfg.step);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    }
  }, [
    guidedDone,
    tab,
    guidedInput,
    guidedPvStep,
    guidedPvDecomp,
    guidedPvVal,
    guidedScSeq.values,
    guidedScCfg.missingIdx,
    guidedScCfg.step,
    playSound,
  ]);

  const handleGuidedComparePick = (sym: CompareSymbol) => {
    if (guidedDone) return;
    const fb = getCompare1000Feedback(sym, guidedCmpA, guidedCmpB);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  };

  const handleNextGuidedProblem = () => {
    playSound('click');
    resetGuidedState();
    if (tab === 'place-value') setGuidedPvIdx((i) => i + 1);
    else if (tab === 'skip-count') setGuidedScIdx((i) => i + 1);
    else setGuidedCmpIdx((i) => i + 1);
  };

  // Guided non-spoiling step tip
  const guidedStepTipText = useMemo(() => {
    if (tab === 'place-value') {
      if (guidedPvStep === 1) {
        return 'Count the flat square blocks in the Hundreds column on the left.';
      }
      if (guidedPvStep === 2) {
        return 'Count the tall amber rods in the Tens column. If the box shows a dashed outline, there are 0 tens!';
      }
      return 'Put Hundreds, Tens, and Ones together from left to right. Remember to keep 0 as a placeholder for any empty column.';
    }
    if (tab === 'skip-count') {
      return `Look at the number right before ? and move ${
        guidedScCfg.direction === 'up' ? 'forward (+' : 'backward (−'
      }${guidedScCfg.step}). Watch if the tens or hundreds place rolls over!`;
    }
    return 'Compare the Hundreds flats first. Only move to Tens (then Ones) if the Hundreds are equal.';
  }, [tab, guidedPvStep, guidedScCfg.direction, guidedScCfg.step]);

  // Sprint handlers
  const handleSprintCheck = useCallback(
    (overrideSymbol?: CompareSymbol) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      if (sprintProblem.kind === 'compare') {
        const sym = overrideSymbol;
        if (!sym) return;
        const fb = getCompare1000Feedback(sym, sprintProblem.a, sprintProblem.b);
        if (fb.ok) {
          sprintCheckLockRef.current = true;
          playSound('correct');
          setSprintSolved(true);
          setSprintFeedback({ kind: 'ok', text: fb.message });
          setSprintStats((s) => ({
            score: s.score + 20,
            streak: s.streak + 1,
            attempts: s.attempts + 1,
            correct: s.correct + 1,
            solved: s.solved + 1,
          }));
        } else {
          playSound('nudge');
          setSprintFeedback({ kind: 'err', text: fb.message });
          setSprintStats((s) => ({ ...s, streak: 0, attempts: s.attempts + 1 }));
        }
        return;
      }

      const fb =
        sprintProblem.kind === 'place-value'
          ? getPlaceValue1000Feedback(sprintInput, sprintProblem.expected, sprintProblem.subKind)
          : getSkipCountFeedback(
              sprintInput,
              sprintProblem.values,
              sprintProblem.missingIdx,
              sprintProblem.step
            );

      if (fb.ok) {
        sprintCheckLockRef.current = true;
        playSound('correct');
        setSprintSolved(true);
        setSprintFeedback({ kind: 'ok', text: fb.message });
        setSprintStats((s) => ({
          score: s.score + 20,
          streak: s.streak + 1,
          attempts: s.attempts + 1,
          correct: s.correct + 1,
          solved: s.solved + 1,
        }));
      } else {
        playSound('nudge');
        setSprintFeedback({ kind: 'err', text: fb.message });
        if (fb.kind !== 'invalid') {
          setSprintStats((s) => ({ ...s, streak: 0, attempts: s.attempts + 1 }));
        }
      }
    },
    [sprintSolved, sprintProblem, sprintInput, playSound]
  );

  const handleNextSprintProblem = useCallback(
    (nextFilter: 'all' | G2Unit5Tab = sprintFilter) => {
      playSound('click');
      sprintCheckLockRef.current = false;
      setSprintProblem((prev) => generateG2Unit5SprintProblem(nextFilter, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
      window.setTimeout(() => sprintInputRef.current?.focus(), 20);
    },
    [sprintFilter, playSound]
  );

  // Sync keypad callback
  useEffect(() => {
    if (mode === 'guided' && !guidedDone && tab !== 'compare') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 4 ? v + key : v));
      };
      return;
    }
    if (mode === 'sprint' && !sprintSolved && sprintProblem.kind !== 'compare') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 4 ? v + key : v));
      };
      return;
    }
    keypadActionRef.current = null;
  }, [mode, guidedDone, tab, sprintSolved, sprintProblem.kind, handleGuidedCheck, handleSprintCheck]);

  // Story context spec
  const storySpec = useMemo(() => {
    if (tab === 'place-value') {
      const val = mode === 'guided' ? guidedPvVal : pvNumber;
      return buildWordProblem({ kind: 'g2-numbers-to-1000', sub: 'place-value', a: val });
    }
    if (tab === 'skip-count') {
      const st = mode === 'guided' ? guidedScCfg.start : scStart;
      const step = mode === 'guided' ? guidedScCfg.step : scStep;
      return buildWordProblem({ kind: 'g2-numbers-to-1000', sub: 'skip-count', a: st, step });
    }
    const a = mode === 'guided' ? guidedCmpA : cmpA;
    const b = mode === 'guided' ? guidedCmpB : cmpB;
    return buildWordProblem({ kind: 'g2-numbers-to-1000', sub: 'compare', a, b });
  }, [tab, mode, guidedPvVal, pvNumber, guidedScCfg, scStart, scStep, guidedCmpA, guidedCmpB, cmpA, cmpB]);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-white">
            Grade 2 · Unit 5
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            2.NBT.A.1–4
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Place Value to 1,000
          </h1>
        </div>
        <EarlyReaderToggle
          enabled={earlyReaderMode}
          onToggle={() => {
            playSound('click');
            setEarlyReaderMode(!earlyReaderMode);
          }}
          accent="emerald"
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
          title="How to Read & Compare Numbers to 1,000"
          steps={[
            {
              label: 'Bundle 10s & 100s',
              detail: '10 ones make 1 ten, 10 tens make 1 hundred, and 10 hundreds make 1 thousand (1,000).',
              roleClass: 'role-slate',
            },
            {
              label: 'Skip-count by 5s, 10s, 100s',
              detail: 'Watch which place changes and regroup when tens pass 90 or drop below 0.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Compare left to right',
              detail: 'Check Hundreds first. Only compare Tens or Ones if Hundreds match.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Don't skip a 0 placeholder! 4 hundreds and 7 ones is 407, not 47."
        />
        <StoryContextCard className="mb-3" problem={storySpec} />
      </div>

      {/* Topic Tabs */}
      {mode !== 'sprint' && (
        <div
          role="tablist"
          aria-label="Place value to 1,000 topics"
          className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-white p-1.5 shadow-xs"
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
                className={`min-h-[44px] flex-1 cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold transition @min-[640px]:flex-none @min-[640px]:text-sm ${
                  active
                    ? 'bg-emerald-700 text-white shadow-xs hover:bg-emerald-800'
                    : 'text-[var(--ink-muted)] hover:bg-emerald-50 hover:text-emerald-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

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

        {/* EXPLORE MODE */}
        {mode === 'explore' && (
          <div className="space-y-4">
            {tab === 'place-value' && (
              <div className="grid gap-4 @min-[1024px]:grid-cols-[minmax(0,1fr)_340px]">
                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {PLACE_VALUE_1000_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyPvNumber(p.value);
                          }}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums transition ${
                            pvNumber === p.value
                              ? 'border-emerald-700 bg-emerald-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setExploreHideTotal((h) => !h);
                      }}
                      aria-pressed={exploreHideTotal}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-950 hover:bg-emerald-100"
                    >
                      {exploreHideTotal ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      <span>{exploreHideTotal ? 'Reveal Total' : 'Hide Total (?)'}</span>
                    </button>
                  </div>

                  <div className="flex justify-center">
                    <BaseTenBlocksSvg
                      hundreds={Math.max(0, pvDecomp.displayHundreds - Math.floor(exploreExtraTens / 10))}
                      tens={pvDecomp.tens + exploreExtraTens}
                      ones={pvDecomp.ones}
                      hideTotal={exploreHideTotal}
                      showRegroupCue={pvDecomp.tens + exploreExtraTens >= 10 || pvNumber === 1000}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={pvDecomp.displayHundreds === 0 || pvDecomp.tens + exploreExtraTens >= 10}
                      onClick={() => {
                        playSound('step');
                        setExploreExtraTens(10);
                      }}
                      className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-500 bg-amber-50 px-3.5 text-xs font-extrabold text-amber-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Unbundle 1 Hundred → 10 Tens
                    </button>
                    <button
                      type="button"
                      disabled={exploreExtraTens < 10}
                      onClick={() => {
                        playSound('correct');
                        setExploreExtraTens(0);
                      }}
                      className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border border-indigo-500 bg-indigo-50 px-3.5 text-xs font-extrabold text-indigo-950 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Bundle 10 Tens → 1 Hundred
                    </button>
                  </div>
                </div>

                <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                      Number Forms
                    </span>
                    <SpeakButton
                      text={activeSpeechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="rounded-xl border border-slate-300 bg-white p-2.5">
                      <div className="text-[11px] font-bold uppercase text-slate-500">Standard Form</div>
                      {exploreHideTotal ? (
                        <div className="mt-1 inline-flex rounded-lg border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 py-1 text-lg font-black text-emerald-900">
                          ?
                        </div>
                      ) : (
                        <div className="tabular-nums text-2xl font-black text-slate-900">
                          {pvNumber.toLocaleString('en-US')}
                        </div>
                      )}
                    </div>
                    <div className="rounded-xl border border-amber-300 bg-white p-2.5">
                      <div className="text-[11px] font-bold uppercase text-amber-800">Expanded Form</div>
                      <div className="tabular-nums text-sm font-extrabold text-amber-950">
                        {exploreHideTotal ? '? + ? + ?' : pvDecomp.expandedForm}
                      </div>
                    </div>
                    <div className="rounded-xl border border-indigo-300 bg-white p-2.5">
                      <div className="text-[11px] font-bold uppercase text-indigo-800">Unit Form</div>
                      <div className="text-sm font-bold text-indigo-950">{pvDecomp.unitForm}</div>
                    </div>
                    <div className="rounded-xl border border-emerald-300 bg-white p-2.5">
                      <div className="text-[11px] font-bold uppercase text-emerald-800">Word Form</div>
                      <div className="text-sm font-bold capitalize text-emerald-950">
                        {exploreHideTotal ? '?' : pvDecomp.wordForm}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label htmlFor="pv-custom-input" className="block text-xs font-extrabold text-slate-700">
                      Try any number (0–1,000):
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="pv-custom-input"
                        type="text"
                        inputMode="numeric"
                        value={pvDraft}
                        onChange={(e) => setPvDraft(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => e.key === 'Enter' && handleLoadPvCustom()}
                        className="tabular-nums min-h-[44px] w-full rounded-xl border border-[var(--border-warm)] bg-white px-3 text-sm font-bold"
                      />
                      <button
                        type="button"
                        onClick={handleLoadPvCustom}
                        className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800"
                      >
                        Load
                      </button>
                    </div>
                    {pvErr && <p className="text-xs font-bold text-rose-700">{pvErr}</p>}
                  </div>
                </div>
              </div>
            )}

            {tab === 'skip-count' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SKIP_COUNT_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applySkipStart(p.start, p.step, p.direction);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold transition ${
                          scStart === p.start && scStep === p.step && scDir === p.direction
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <SpeakButton
                    text={activeSpeechText}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>

                <div className="grid gap-4 @min-[1024px]:grid-cols-[minmax(0,1fr)_320px]">
                  <div className="min-w-0 space-y-3">
                    <p
                      className={`text-center ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-indigo-950 sm:text-lg'
                          : 'text-xs font-bold text-[var(--ink-muted)]'
                      }`}
                    >
                      {scSequence.narration}
                    </p>
                    <div className="flex justify-center">
                      {(() => {
                        const bounds = getSkipCountLineBounds(scSequence.values, scStep);
                        return (
                          <OpenNumberLineSvg
                            range="0-1000"
                            min={bounds.min}
                            max={bounds.max}
                            start={scSequence.start}
                            jumps={scSequence.jumps.map((delta) => ({
                              delta,
                              tone: delta >= 0 ? 'emerald' : 'rose',
                            }))}
                          />
                        );
                      })()}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {scSequence.values.map((val, idx) => (
                        <div key={`${val}-${idx}`} className="flex items-center gap-2">
                          <span className="tabular-nums inline-flex min-h-[44px] min-w-[56px] items-center justify-center rounded-xl border-2 border-indigo-400 bg-indigo-50 px-3 text-sm font-black text-indigo-950">
                            {val}
                          </span>
                          {idx < scSequence.values.length - 1 && (
                            <span className="tabular-nums text-xs font-black text-emerald-800">
                              {scDir === 'up' ? `+${scStep}` : `−${scStep}`} →
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                    <div>
                      <div className="mb-1.5 text-xs font-extrabold text-slate-700">Skip Step</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([5, 10, 100] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              applySkipStart(scStart, s, scDir);
                            }}
                            aria-pressed={scStep === s}
                            className={`min-h-[44px] cursor-pointer rounded-xl border text-xs font-extrabold transition ${
                              scStep === s
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                            }`}
                          >
                            By {s}s
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-xs font-extrabold text-slate-700">Direction</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applySkipStart(scStart, scStep, 'up');
                          }}
                          aria-pressed={scDir === 'up'}
                          className={`min-h-[44px] cursor-pointer rounded-xl border text-xs font-extrabold transition ${
                            scDir === 'up'
                              ? 'border-emerald-700 bg-emerald-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                          }`}
                        >
                          Forward (+)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applySkipStart(scStart, scStep, 'down');
                          }}
                          aria-pressed={scDir === 'down'}
                          className={`min-h-[44px] cursor-pointer rounded-xl border text-xs font-extrabold transition ${
                            scDir === 'down'
                              ? 'border-emerald-700 bg-emerald-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                          }`}
                        >
                          Backward (−)
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="sc-start-input" className="block text-xs font-extrabold text-slate-700">
                        Start Number:
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="sc-start-input"
                          type="text"
                          inputMode="numeric"
                          value={scDraftStart}
                          onChange={(e) => setScDraftStart(e.target.value.replace(/[^\d]/g, ''))}
                          onKeyDown={(e) => e.key === 'Enter' && handleLoadScCustom()}
                          className="tabular-nums min-h-[44px] w-full rounded-xl border border-[var(--border-warm)] bg-white px-3 text-sm font-bold"
                        />
                        <button
                          type="button"
                          onClick={handleLoadScCustom}
                          className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800"
                        >
                          Load
                        </button>
                      </div>
                      {scErr && <p className="text-xs font-bold text-rose-700">{scErr}</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'compare' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COMPARE_1000_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyComparePair(p.a, p.b);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums transition ${
                          cmpA === p.a && cmpB === p.b
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <SpeakButton
                    text={activeSpeechText}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>

                <div className="grid gap-3 @min-[768px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[768px]:items-center">
                  <div className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-lg font-black text-slate-900">Number A: {cmpA}</span>
                    <BaseTenBlocksSvg
                      hundreds={cmpDecompA.displayHundreds}
                      tens={cmpDecompA.tens}
                      ones={cmpDecompA.ones}
                    />
                  </div>

                  <div className="flex items-center justify-center">
                    <span className="tabular-nums inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-2xl font-black text-emerald-950">
                      {cmpResult.symbol}
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-lg font-black text-slate-900">Number B: {cmpB}</span>
                    <BaseTenBlocksSvg
                      hundreds={cmpDecompB.displayHundreds}
                      tens={cmpDecompB.tens}
                      ones={cmpDecompB.ones}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/70 p-3">
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-emerald-950 sm:text-lg'
                        : 'text-xs font-bold text-emerald-950 sm:text-sm'
                    }
                  >
                    {cmpResult.reason}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Compare first number"
                      value={cmpDraftA}
                      onChange={(e) => setCmpDraftA(e.target.value.replace(/[^\d]/g, ''))}
                      className="tabular-nums min-h-[44px] w-20 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-bold"
                    />
                    <span className="text-xs font-black text-slate-600">vs</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Compare second number"
                      value={cmpDraftB}
                      onChange={(e) => setCmpDraftB(e.target.value.replace(/[^\d]/g, ''))}
                      className="tabular-nums min-h-[44px] w-20 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleLoadCompareCustom}
                      className="min-h-[44px] cursor-pointer rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800"
                    >
                      Compare
                    </button>
                  </div>
                </div>
                {cmpErr && <p className="text-xs font-bold text-rose-700">{cmpErr}</p>}
              </div>
            )}
          </div>
        )}

        {/* DEMO MODE */}
        {mode === 'demo' && (
          <div className="space-y-4">
            {/* Demo Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={stepDemoPrev}
                  disabled={demoStep <= 0}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  aria-pressed={autoPlay}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800"
                >
                  {autoPlay ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{autoPlay ? 'Pause' : 'Auto-Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={stepDemoNext}
                  disabled={demoStep >= demoStepCount - 1}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    resetDemo();
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['slow', 'normal', 'fast'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    aria-pressed={speed === sp}
                    className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border px-2.5 text-xs font-extrabold transition ${
                      speed === sp
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                  </button>
                ))}
              </div>
            </div>

            {/* Narration banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-300 bg-indigo-50/80 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-black uppercase tracking-wide text-indigo-800">
                  Step {demoStep + 1} of {demoStepCount} ·{' '}
                  {tab === 'place-value'
                    ? activePvDemo.title
                    : tab === 'skip-count'
                      ? activeScDemo.title
                      : activeCmpDemo.title}
                </div>
                <p
                  className={`mt-0.5 ${
                    earlyReaderMode
                      ? 'text-base font-black leading-snug text-indigo-950 sm:text-lg'
                      : 'text-sm font-bold text-indigo-950'
                  }`}
                >
                  {tab === 'place-value'
                    ? activePvDemo.narration
                    : tab === 'skip-count'
                      ? activeScDemo.narration
                      : activeCmpDemo.narration}
                </p>
              </div>
              <SpeakButton
                text={activeSpeechText}
                prominent={earlyReaderMode}
                label={earlyReaderMode ? 'Read to Me' : 'Listen'}
              />
            </div>

            {/* Demo Visuals */}
            {tab === 'place-value' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {PLACE_VALUE_1000_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyPvNumber(p.value);
                      }}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums ${
                        pvNumber === p.value
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="grid gap-4 @min-[768px]:grid-cols-[minmax(0,1fr)_280px]">
                  <div className="flex justify-center">
                    <BaseTenBlocksSvg
                      hundreds={activePvDemo.revealHundreds ? pvDecomp.displayHundreds : 0}
                      tens={activePvDemo.revealTens ? pvDecomp.tens : 0}
                      ones={activePvDemo.revealOnes ? pvDecomp.ones : 0}
                      hideTotal={!activePvDemo.revealTotal}
                      showRegroupCue={pvNumber === 1000}
                    />
                  </div>
                  <div className="space-y-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                    <div className="text-xs font-extrabold uppercase text-slate-700">Expanded &amp; Standard</div>
                    <div className="rounded-xl border border-dashed border-amber-400 bg-amber-50/70 p-2.5 text-sm font-extrabold tabular-nums text-amber-950">
                      {activePvDemo.revealExpanded ? pvDecomp.expandedForm : '? + ? + ?'}
                    </div>
                    <div
                      className={`rounded-xl border-2 p-2.5 text-xl font-black tabular-nums ${
                        activePvDemo.revealTotal
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                          : 'border-dashed border-emerald-400/80 bg-emerald-50 text-emerald-900'
                      }`}
                    >
                      {activePvDemo.revealTotal ? pvNumber.toLocaleString('en-US') : '?'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'skip-count' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {SKIP_COUNT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applySkipStart(p.start, p.step, p.direction);
                      }}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                        scStart === p.start && scStep === p.step && scDir === p.direction
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="flex justify-center">
                  {(() => {
                    const bounds = getSkipCountLineBounds(scSequence.values, scStep);
                    return (
                      <OpenNumberLineSvg
                        range="0-1000"
                        min={bounds.min}
                        max={bounds.max}
                        start={scSequence.start}
                        jumps={scSequence.jumps.slice(0, activeScDemo.revealedJumps).map((delta) => ({
                          delta,
                          tone: delta >= 0 ? 'emerald' : 'rose',
                        }))}
                        hideTarget={!activeScDemo.revealEnd}
                      />
                    );
                  })()}
                </div>
              </div>
            )}

            {tab === 'compare' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {COMPARE_1000_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyComparePair(p.a, p.b);
                      }}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums ${
                        cmpA === p.a && cmpB === p.b
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 @min-[768px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[768px]:items-center">
                  <BaseTenBlocksSvg
                    hundreds={cmpDecompA.displayHundreds}
                    tens={cmpDecompA.tens}
                    ones={cmpDecompA.ones}
                  />
                  <div className="flex justify-center">
                    <span
                      className={`tabular-nums inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-2xl font-black ${
                        activeCmpDemo.revealSymbol
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                          : 'border-dashed border-emerald-400/80 bg-emerald-50 text-emerald-900'
                      }`}
                    >
                      {activeCmpDemo.revealSymbol ? cmpResult.symbol : '?'}
                    </span>
                  </div>
                  <BaseTenBlocksSvg
                    hundreds={cmpDecompB.displayHundreds}
                    tens={cmpDecompB.tens}
                    ones={cmpDecompB.ones}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* GUIDED MODE */}
        {mode === 'guided' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50/70 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-black uppercase tracking-wide text-emerald-800">
                  Guided Builder
                </div>
                <p
                  className={
                    earlyReaderMode
                      ? 'text-base font-black leading-snug text-emerald-950 sm:text-lg'
                      : 'text-sm font-extrabold text-emerald-950'
                  }
                >
                  {tab === 'place-value' &&
                    (guidedPvStep === 1
                      ? 'Step 1: How many hundreds flats are shown?'
                      : guidedPvStep === 2
                        ? 'Step 2: How many tens rods are shown?'
                        : 'Step 3: Write the complete 3-digit number.')}
                  {tab === 'skip-count' &&
                    `Find the missing number (?) when skip-counting by ${guidedScCfg.step}s (${
                      guidedScCfg.direction === 'up' ? 'forward' : 'backward'
                    }).`}
                  {tab === 'compare' && `Compare ${guidedCmpA} and ${guidedCmpB}. Pick <, =, or >.`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setGuidedShowStep((s) => !s);
                  }}
                  aria-pressed={guidedShowStep}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                >
                  {guidedShowStep ? 'Hide Step' : 'Show Step'}
                </button>
                <SpeakButton
                  text={activeSpeechText}
                  prominent={earlyReaderMode}
                  label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                />
              </div>
            </div>

            {guidedShowStep && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950">
                {guidedStepTipText}
              </div>
            )}

            {tab === 'place-value' && (
              <div className="flex flex-col items-center gap-4">
                <BaseTenBlocksSvg
                  hundreds={guidedPvDecomp.displayHundreds}
                  tens={guidedPvDecomp.tens}
                  ones={guidedPvDecomp.ones}
                  hideTotal={!guidedDone}
                />
                {!guidedDone ? (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <input
                      ref={guidedInputRef}
                      type="text"
                      inputMode="numeric"
                      aria-label="Guided place value answer"
                      value={guidedInput}
                      onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                      placeholder="?"
                      className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-lg font-black text-emerald-950"
                    />
                    <button
                      type="button"
                      onClick={handleGuidedCheck}
                      className="min-h-[48px] cursor-pointer rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                    >
                      Check
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextGuidedProblem}
                    className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                    <span>Next Problem →</span>
                  </button>
                )}
              </div>
            )}

            {tab === 'skip-count' && (
              <div className="flex flex-col items-center gap-4">
                {(() => {
                  const bounds = getSkipCountLineBounds(guidedScSeq.values, guidedScCfg.step);
                  return (
                    <OpenNumberLineSvg
                      range="0-1000"
                      min={bounds.min}
                      max={bounds.max}
                      start={guidedScSeq.start}
                      jumps={guidedScSeq.jumps.slice(0, guidedScCfg.missingIdx).map((delta) => ({
                        delta,
                        tone: delta >= 0 ? 'emerald' : 'rose',
                      }))}
                      hideTarget={!guidedDone}
                    />
                  );
                })()}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {guidedScSeq.values.map((v, idx) => (
                    <span
                      key={idx}
                      className={`tabular-nums inline-flex min-h-[44px] min-w-[54px] items-center justify-center rounded-xl border-2 px-3 text-sm font-black ${
                        idx === guidedScCfg.missingIdx && !guidedDone
                          ? 'border-dashed border-emerald-400/80 bg-emerald-50 text-emerald-900'
                          : 'border-indigo-300 bg-indigo-50 text-indigo-950'
                      }`}
                    >
                      {idx === guidedScCfg.missingIdx && !guidedDone ? '?' : v}
                    </span>
                  ))}
                </div>
                {!guidedDone ? (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <input
                      ref={guidedInputRef}
                      type="text"
                      inputMode="numeric"
                      aria-label="Missing skip-count number"
                      value={guidedInput}
                      onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                      placeholder="?"
                      className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-lg font-black text-emerald-950"
                    />
                    <button
                      type="button"
                      onClick={handleGuidedCheck}
                      className="min-h-[48px] cursor-pointer rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                    >
                      Check
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextGuidedProblem}
                    className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                    <span>Next Problem →</span>
                  </button>
                )}
              </div>
            )}

            {tab === 'compare' && (
              <div className="space-y-4">
                <div className="grid gap-3 @min-[768px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[768px]:items-center">
                  <div className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-lg font-black text-slate-900">{guidedCmpA}</span>
                    <BaseTenBlocksSvg
                      hundreds={guidedCmpDecompA.displayHundreds}
                      tens={guidedCmpDecompA.tens}
                      ones={guidedCmpDecompA.ones}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {(['<', '=', '>'] as const).map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        disabled={guidedDone}
                        onClick={() => handleGuidedComparePick(sym)}
                        aria-label={`Compare symbol ${sym}`}
                        className="tabular-nums inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border-2 border-emerald-500 bg-white px-4 text-xl font-black text-emerald-950 transition hover:bg-emerald-50 disabled:opacity-50"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-lg font-black text-slate-900">{guidedCmpB}</span>
                    <BaseTenBlocksSvg
                      hundreds={guidedCmpDecompB.displayHundreds}
                      tens={guidedCmpDecompB.tens}
                      ones={guidedCmpDecompB.ones}
                    />
                  </div>
                </div>
                {guidedDone && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={handleNextGuidedProblem}
                      className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                    >
                      <Dices className="h-4 w-4" aria-hidden="true" />
                      <span>Next Problem →</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {guidedFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-center ${
                  earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-xs font-bold sm:text-sm'
                } ${
                  guidedFeedback.kind === 'ok'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : guidedFeedback.kind === 'info'
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <span>
                  {guidedFeedback.kind === 'ok' && (
                    <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" aria-hidden="true" />
                  )}
                  {guidedFeedback.text}
                </span>
                <SpeakButton
                  text={guidedFeedback.text}
                  prominent={earlyReaderMode}
                  label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                />
              </div>
            )}
          </div>
        )}

        {/* SPRINT MODE */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'place-value', 'skip-count', 'compare'] as const).map((f) => (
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
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {f === 'all'
                      ? 'All Topics'
                      : f === 'place-value'
                        ? 'Place Value'
                        : f === 'skip-count'
                          ? 'Skip-Count'
                          : 'Compare'}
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
                    : 'text-base font-black text-slate-900 sm:text-lg'
                }
              >
                {sprintProblem.prompt}
              </p>
            </div>

            {sprintProblem.kind === 'place-value' && (
              <div className="flex justify-center">
                <BaseTenBlocksSvg
                  hundreds={sprintProblem.decomposition.displayHundreds}
                  tens={sprintProblem.decomposition.tens}
                  ones={sprintProblem.decomposition.ones}
                  hideTotal={!sprintSolved}
                />
              </div>
            )}

            {sprintProblem.kind === 'skip-count' && (
              <div className="flex justify-center">
                {(() => {
                  const bounds = getSkipCountLineBounds(sprintProblem.values, sprintProblem.step);
                  return (
                    <OpenNumberLineSvg
                      range="0-1000"
                      min={bounds.min}
                      max={bounds.max}
                      start={sprintProblem.start}
                      jumps={sprintProblem.values
                        .slice(0, sprintProblem.missingIdx)
                        .map((_, idx, arr) => ({
                          delta: (sprintProblem.values[idx + 1] ?? arr[idx]) - sprintProblem.values[idx],
                          tone: sprintProblem.direction === 'up' ? 'emerald' : 'rose',
                        }))}
                      hideTarget={!sprintSolved}
                    />
                  );
                })()}
              </div>
            )}

            {sprintProblem.kind === 'compare' ? (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {(['<', '=', '>'] as const).map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    disabled={sprintSolved}
                    onClick={() => handleSprintCheck(sym)}
                    aria-label={`Choose ${sym}`}
                    className="tabular-nums inline-flex min-h-[48px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border-2 border-emerald-500 bg-white px-5 text-xl font-black text-emerald-950 hover:bg-emerald-50 disabled:opacity-50"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            ) : (
              !sprintSolved && (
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
                    onClick={() => handleSprintCheck()}
                    className="min-h-[48px] cursor-pointer rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                  >
                    Check
                  </button>
                </div>
              )
            )}

            {sprintSolved && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => handleNextSprintProblem()}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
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
                  earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-xs font-bold sm:text-sm'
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
        )}
      </section>
      {printOverlay}
    </main>
  );
}
