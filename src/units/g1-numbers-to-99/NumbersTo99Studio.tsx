import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { EarlyReaderToggle } from '../../components/EarlyReaderToggle.tsx';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { BaseTenBlocksSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  COMPARE_99_PRESETS,
  NUMBERS_TO_99_PRESETS,
  compareTwoDigit,
  decomposeTwoDigit,
  formatG1PlaceUnit,
  generateG1Unit4SprintProblem,
  getChart120Neighbor,
  getCompare99Feedback,
  getG1Unit4SprintKey,
  getTensOnesFeedback,
  validateNumberTo120,
  validateNumberTo99,
  type Chart120Move,
  type CompareSymbol,
  type G1Unit4SprintProblem,
  type G1Unit4Tab,
} from '../../math/g1NumbersTo99.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { Chart120Grid } from './components/Chart120Grid.tsx';
import { buildG1NumbersTo99Worksheet } from './worksheet.ts';

interface NumbersTo99StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Hundreds (0)', swatchClass: 'role-slate' },
  { label: 'Tens', swatchClass: 'role-amber' },
  { label: 'Ones / Total', swatchClass: 'role-emerald' },
  { label: 'Pattern / Jump', swatchClass: 'role-indigo' },
];

const TABS: ReadonlyArray<{ id: G1Unit4Tab; label: string }> = [
  { id: 'tens-ones', label: 'Tens, Ones & Compare' },
  { id: 'chart-120', label: '120-Chart Patterns' },
];

function parseTab(raw?: string): G1Unit4Tab {
  if (raw === 'chart-120') return 'chart-120';
  return 'tens-ones';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

const GUIDED_PV_POOL = [40, 16, 53, 72, 29, 84] as const;
const GUIDED_CMP_POOL: ReadonlyArray<[number, number]> = [
  [27, 72],
  [46, 42],
  [41, 39],
  [64, 64],
  [58, 85],
];
const GUIDED_CHART_POOL: ReadonlyArray<{ from: number; move: Chart120Move }> = [
  { from: 89, move: '+1' },
  { from: 99, move: '+1' },
  { from: 64, move: '+10' },
  { from: 99, move: '+10' },
  { from: 114, move: '-10' },
  { from: 101, move: '-1' },
];

export function NumbersTo99Studio({ params, updateParams }: NumbersTo99StudioProps) {
  // Tab 1 sub-mode: build tens & ones vs compare < = >
  const [unit4Sub, setUnit4Sub] = useState<'build' | 'compare'>('build');
  const [pvNumber, setPvNumber] = useState<number>(() => parseBoundedInt(params.n, 53, 0, 99));
  const [pvDraft, setPvDraft] = useState<string>(() => String(parseBoundedInt(params.n, 53, 0, 99)));
  const [pvErr, setPvErr] = useState<string | null>(null);
  const [exploreHideTotal, setExploreHideTotal] = useState<boolean>(false);

  // Compare state
  const [cmpA, setCmpA] = useState<number>(27);
  const [cmpB, setCmpB] = useState<number>(72);
  const [cmpDraftA, setCmpDraftA] = useState<string>('27');
  const [cmpDraftB, setCmpDraftB] = useState<string>('72');
  const [cmpErr, setCmpErr] = useState<string | null>(null);

  // Tab 2: 120-chart state
  const [chartNum, setChartNum] = useState<number>(() => parseBoundedInt(params.c, 89, 1, 120));
  const [chartMove, setChartMove] = useState<Chart120Move>('+1');
  const [chartDraft, setChartDraft] = useState<string>(() =>
    String(parseBoundedInt(params.c, 89, 1, 120))
  );
  const [chartErr, setChartErr] = useState<string | null>(null);
  const [patternMode, setPatternMode] = useState<'none' | 'tens-column' | 'decade-end'>(
    'tens-column'
  );

  // Guided state
  const [guidedPvIdx, setGuidedPvIdx] = useState<number>(0);
  const [guidedPvStep, setGuidedPvStep] = useState<1 | 2 | 3>(1);
  const [guidedCmpIdx, setGuidedCmpIdx] = useState<number>(0);
  const [guidedChartIdx, setGuidedChartIdx] = useState<number>(0);
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | G1Unit4Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G1Unit4SprintProblem>(() =>
    generateG1Unit4SprintProblem('all')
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
  const pvDecomp = useMemo(() => decomposeTwoDigit(pvNumber), [pvNumber]);
  const cmpResult = useMemo(() => compareTwoDigit(cmpA, cmpB), [cmpA, cmpB]);
  const cmpDecompA = useMemo(() => decomposeTwoDigit(cmpA), [cmpA]);
  const cmpDecompB = useMemo(() => decomposeTwoDigit(cmpB), [cmpB]);
  const chartNeighbor = useMemo(() => {
    const res = getChart120Neighbor(chartNum, chartMove);
    if (res.valid) return res;
    return getChart120Neighbor(chartNum, chartNum >= 111 ? '-10' : '+1');
  }, [chartNum, chartMove]);

  const guidedPvVal = GUIDED_PV_POOL[guidedPvIdx % GUIDED_PV_POOL.length];
  const guidedPvDecomp = useMemo(() => decomposeTwoDigit(guidedPvVal), [guidedPvVal]);
  const [guidedCmpA, guidedCmpB] = GUIDED_CMP_POOL[guidedCmpIdx % GUIDED_CMP_POOL.length];
  const guidedCmpDecompA = useMemo(() => decomposeTwoDigit(guidedCmpA), [guidedCmpA]);
  const guidedCmpDecompB = useMemo(() => decomposeTwoDigit(guidedCmpB), [guidedCmpB]);
  const guidedChartCfg = GUIDED_CHART_POOL[guidedChartIdx % GUIDED_CHART_POOL.length];
  const guidedChartRes = useMemo(
    () => getChart120Neighbor(guidedChartCfg.from, guidedChartCfg.move),
    [guidedChartCfg]
  );

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoStepCount =
    currentTabFromParams === 'chart-120'
      ? Math.max(1, chartNeighbor.steps.length)
      : unit4Sub === 'compare'
        ? cmpResult.steps.length
        : pvDecomp.steps.length;

  const [speechStep, setSpeechStep] = useState(0);
  const activePvDemo = pvDecomp.steps[Math.min(speechStep, pvDecomp.steps.length - 1)] ?? pvDecomp.steps[0];
  const activeCmpDemo =
    cmpResult.steps[Math.min(speechStep, cmpResult.steps.length - 1)] ?? cmpResult.steps[0];
  const activeChartDemo =
    chartNeighbor.steps[Math.min(speechStep, Math.max(0, chartNeighbor.steps.length - 1))] ??
    chartNeighbor.steps[0];

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'explore') {
      if (currentTabFromParams === 'chart-120') {
        return `${chartNum} on the 120-chart. ${chartNeighbor.explanation}`;
      }
      if (unit4Sub === 'compare') {
        return cmpResult.explanation;
      }
      return `${pvNumber}: ${pvDecomp.unitForm}. Expanded form: ${pvDecomp.expandedForm}.`;
    }
    if (currentModeFromParams === 'demo') {
      if (currentTabFromParams === 'chart-120' && activeChartDemo) {
        return `${activeChartDemo.title}. ${activeChartDemo.narration}`;
      }
      if (unit4Sub === 'compare') {
        return `${activeCmpDemo.title}. ${activeCmpDemo.narration}`;
      }
      return `${activePvDemo.title}. ${activePvDemo.narration}`;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'chart-120') {
        return `Start at ${guidedChartCfg.from} on the 120-chart. What number is ${guidedChartCfg.move}?`;
      }
      if (unit4Sub === 'compare') {
        return `Compare ${guidedCmpA} and ${guidedCmpB}. Pick less than, equal to, or greater than.`;
      }
      return guidedPvStep === 1
        ? 'Step 1: How many tens rods are shown?'
        : guidedPvStep === 2
          ? 'Step 2: How many ones cubes are shown?'
          : 'Step 3: Write the two-digit number.';
    }
    return sprintFeedback?.text ?? sprintProblem.prompt;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    chartNum,
    chartNeighbor,
    unit4Sub,
    cmpResult,
    pvNumber,
    pvDecomp,
    activeChartDemo,
    activeCmpDemo,
    activePvDemo,
    guidedFeedback,
    guidedChartCfg,
    guidedCmpA,
    guidedCmpB,
    guidedPvStep,
    sprintFeedback,
    sprintProblem.prompt,
  ]);

  const checkGuidedRef = useRef<() => void>(() => {});
  const checkSprintRef = useRef<() => void>(() => {});

  const keypadHandler = useMemo(() => {
    if (
      currentModeFromParams === 'guided' &&
      !guidedDone &&
      !(currentTabFromParams === 'tens-ones' && unit4Sub === 'compare')
    ) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkGuidedRef.current();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 3 ? v + key : v));
      };
    }
    if (
      currentModeFromParams === 'sprint' &&
      !sprintSolved &&
      sprintProblem.kind !== 'compare'
    ) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 3 ? v + key : v));
      };
    }
    return null;
  }, [currentModeFromParams, guidedDone, currentTabFromParams, unit4Sub, sprintSolved, sprintProblem.kind]);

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
  } = useStudioShell<G1Unit4Tab>({
    grade: 1,
    params,
    updateParams,
    buildWorksheet: buildG1NumbersTo99Worksheet,
    defaultMode: 'explore',
    defaultTab: 'tens-ones',
    parseTab,
    demoStepCount,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  const resetGuidedState = useCallback(() => {
    setGuidedPvStep(1);
    setGuidedInput('');
    setGuidedShowStep(false);
    setGuidedDone(false);
    setGuidedFeedback(null);
  }, []);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
    if (nextMode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(tab);
      setSprintProblem((prev) => generateG1Unit4SprintProblem(tab, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  const handleTabChange = (nextTab: G1Unit4Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
    if (mode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(nextTab);
      setSprintProblem((prev) => generateG1Unit4SprintProblem(nextTab, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  const applyPvNumber = useCallback(
    (nextVal: number) => {
      const clamped = Math.max(0, Math.min(99, Math.round(nextVal)));
      setPvNumber(clamped);
      setPvDraft(String(clamped));
      setPvErr(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      updateParams({ n: String(clamped) });
    },
    [setAutoPlay, setDemoStep, updateParams]
  );

  const handleLoadPvCustom = () => {
    const parsed = Number.parseInt(pvDraft.trim(), 10);
    const check = validateNumberTo99(parsed);
    if (!check.valid) {
      playSound('nudge');
      setPvErr(check.error ?? 'Enter a whole number from 0 to 99.');
      return;
    }
    playSound('click');
    applyPvNumber(parsed);
  };

  const applyComparePair = (a: number, b: number) => {
    const ca = Math.max(0, Math.min(99, Math.round(a)));
    const cb = Math.max(0, Math.min(99, Math.round(b)));
    setCmpA(ca);
    setCmpB(cb);
    setCmpDraftA(String(ca));
    setCmpDraftB(String(cb));
    setCmpErr(null);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
  };

  const handleLoadCompareCustom = () => {
    const aVal = Number.parseInt(cmpDraftA.trim(), 10);
    const bVal = Number.parseInt(cmpDraftB.trim(), 10);
    if (!validateNumberTo99(aVal).valid || !validateNumberTo99(bVal).valid) {
      playSound('nudge');
      setCmpErr('Enter two whole numbers from 0 to 99.');
      return;
    }
    playSound('click');
    applyComparePair(aVal, bVal);
  };

  const applyChartStart = (nextNum: number, nextMove: Chart120Move = chartMove) => {
    const clamped = Math.max(1, Math.min(120, Math.round(nextNum)));
    const check = getChart120Neighbor(clamped, nextMove);
    const safeMove: Chart120Move = check.valid
      ? nextMove
      : clamped <= 10
        ? '+10'
        : clamped >= 111
          ? '-10'
          : '+1';
    setChartNum(clamped);
    setChartMove(safeMove);
    setChartDraft(String(clamped));
    setChartErr(null);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    updateParams({ c: String(clamped) });
  };

  const handleLoadChartCustom = () => {
    const parsed = Number.parseInt(chartDraft.trim(), 10);
    const check = validateNumberTo120(parsed);
    if (!check.valid) {
      playSound('nudge');
      setChartErr(check.error ?? 'Enter a whole number from 1 to 120.');
      return;
    }
    playSound('click');
    applyChartStart(parsed, chartMove);
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    const trimmed = guidedInput.trim();

    if (tab === 'chart-120') {
      if (!trimmed || !/^\d+$/.test(trimmed)) {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: 'Type a whole number from 1 to 120.' });
        return;
      }
      const guess = Number.parseInt(trimmed, 10);
      if (guess === guidedChartRes.to) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: guidedChartRes.explanation });
      } else {
        playSound('nudge');
        const isVert = guidedChartCfg.move === '+10' || guidedChartCfg.move === '-10';
        setGuidedFeedback({
          kind: 'err',
          text: isVert
            ? `Moving ${guidedChartCfg.move} jumps 1 row ${
                guidedChartCfg.move === '+10' ? 'down' : 'up'
              } in the same column!`
            : `Count 1 step ${guidedChartCfg.move === '+1' ? 'forward' : 'backward'} from ${guidedChartCfg.from}.`,
        });
      }
      return;
    }

    if (unit4Sub === 'build') {
      if (guidedPvStep === 1) {
        const fb = getTensOnesFeedback(trimmed, guidedPvDecomp.tens, 'tens');
        if (fb.ok) {
          playSound('correct');
          setGuidedPvStep(2);
          setGuidedInput('');
          setGuidedShowStep(false);
          setGuidedFeedback({
            kind: 'ok',
            text: `Yes! ${formatG1PlaceUnit(guidedPvDecomp.tens, 'ten')}. Now count the ones cubes.`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 20);
        } else {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: fb.message });
        }
        return;
      }
      if (guidedPvStep === 2) {
        const fb = getTensOnesFeedback(trimmed, guidedPvDecomp.ones, 'ones');
        if (fb.ok) {
          playSound('correct');
          setGuidedPvStep(3);
          setGuidedInput('');
          setGuidedShowStep(false);
          setGuidedFeedback({
            kind: 'ok',
            text: `Great! ${formatG1PlaceUnit(guidedPvDecomp.ones, 'one')}. Now write the complete number.`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 20);
        } else {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: fb.message });
        }
        return;
      }
      const fb = getTensOnesFeedback(trimmed, guidedPvVal, 'value');
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({
          kind: 'ok',
          text: `${fb.message} (${guidedPvDecomp.expandedForm} = ${guidedPvVal})`,
        });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    }
  }, [
    guidedDone,
    guidedInput,
    tab,
    unit4Sub,
    guidedChartRes,
    guidedChartCfg,
    guidedPvStep,
    guidedPvDecomp,
    guidedPvVal,
    playSound,
  ]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleGuidedComparePick = (sym: CompareSymbol) => {
    if (guidedDone) return;
    const fb = getCompare99Feedback(sym, guidedCmpA, guidedCmpB);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  };

  const handleNextGuided = () => {
    playSound('click');
    resetGuidedState();
    if (tab === 'chart-120') setGuidedChartIdx((i) => i + 1);
    else if (unit4Sub === 'compare') setGuidedCmpIdx((i) => i + 1);
    else setGuidedPvIdx((i) => i + 1);
  };

  const handleSprintCheck = useCallback(
    (overrideSymbol?: CompareSymbol) => {
      if (sprintCheckLockRef.current || sprintSolved) return;

      if (sprintProblem.kind === 'compare') {
        const sym = overrideSymbol;
        if (!sym) return;
        const fb = getCompare99Feedback(sym, sprintProblem.a, sprintProblem.b);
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

      if (sprintProblem.kind === 'chart-120') {
        const trimmed = sprintInput.trim();
        if (!trimmed || !/^\d+$/.test(trimmed)) {
          playSound('nudge');
          setSprintFeedback({ kind: 'err', text: 'Enter a whole number from 1 to 120.' });
          return;
        }
        const guess = Number.parseInt(trimmed, 10);
        if (guess === sprintProblem.neighbor.to) {
          sprintCheckLockRef.current = true;
          playSound('correct');
          setSprintSolved(true);
          setSprintFeedback({ kind: 'ok', text: sprintProblem.neighbor.explanation });
          setSprintStats((s) => ({
            score: s.score + 20,
            streak: s.streak + 1,
            attempts: s.attempts + 1,
            correct: s.correct + 1,
            solved: s.solved + 1,
          }));
        } else {
          playSound('nudge');
          setSprintFeedback({
            kind: 'err',
            text: `Check ${sprintProblem.from} on the 120-chart and move ${sprintProblem.move}.`,
          });
          setSprintStats((s) => ({ ...s, streak: 0, attempts: s.attempts + 1 }));
        }
        return;
      }

      const fb = getTensOnesFeedback(
        sprintInput,
        Number.parseInt(sprintProblem.answer, 10),
        sprintProblem.subKind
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

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprintProblem = useCallback(
    (nextFilter: 'all' | G1Unit4Tab = sprintFilter) => {
      playSound('click');
      sprintCheckLockRef.current = false;
      setSprintProblem((prev) =>
        generateG1Unit4SprintProblem(nextFilter, Math.random, getG1Unit4SprintKey(prev))
      );
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
      window.setTimeout(() => sprintInputRef.current?.focus(), 20);
    },
    [sprintFilter, playSound]
  );

  const guidedHintText = useMemo(() => {
    if (tab === 'chart-120') {
      if (guidedChartCfg.move === '+10') {
        return 'On the 120-chart, +10 jumps 1 row straight down. The ones digit stays the same!';
      }
      if (guidedChartCfg.move === '-10') {
        return 'On the 120-chart, −10 jumps 1 row straight up. The ones digit stays the same!';
      }
      if (guidedChartCfg.move === '+1') {
        return guidedChartRes.crossedTen
          ? 'At the end of the row, +1 wraps down to the start of the next row.'
          : 'Move 1 square to the right along the same row.';
      }
      return guidedChartRes.crossedTen
        ? 'At the start of the row, −1 wraps up to the end of the previous row.'
        : 'Move 1 square to the left along the same row.';
    }
    if (unit4Sub === 'compare') {
      return 'Look at the tens rods first! Only check the ones cubes if both numbers have the same tens.';
    }
    if (guidedPvStep === 1) return 'Count the tall amber tens rods in the Tens column.';
    if (guidedPvStep === 2) return 'Count the single green cubes in the Ones column (0 if empty).';
    return 'Write the tens digit first, then the ones digit.';
  }, [tab, unit4Sub, guidedChartCfg.move, guidedChartRes.crossedTen, guidedPvStep]);

  const storySpec = useMemo(() => {
    if (tab === 'chart-120') {
      return buildWordProblem({
        kind: 'g1-numbers-to-99',
        sub: 'chart-120',
        a: mode === 'guided' ? guidedChartCfg.from : chartNum,
      });
    }
    if (unit4Sub === 'compare') {
      return buildWordProblem({
        kind: 'g1-numbers-to-99',
        sub: 'compare',
        a: mode === 'guided' ? guidedCmpA : cmpA,
        b: mode === 'guided' ? guidedCmpB : cmpB,
      });
    }
    return buildWordProblem({
      kind: 'g1-numbers-to-99',
      sub: 'tens-ones',
      a: mode === 'guided' ? guidedPvVal : pvNumber,
    });
  }, [tab, unit4Sub, mode, guidedChartCfg.from, chartNum, guidedCmpA, guidedCmpB, cmpA, cmpB, guidedPvVal, pvNumber]);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-sky-700 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-white">
            Grade 1 · Unit 4
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            1.NBT.A.1, 1.NBT.B.2–3
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Numbers to 99 &amp; Place Value
          </h1>
        </div>
        <EarlyReaderToggle
          enabled={earlyReaderMode}
          onToggle={() => {
            playSound('click');
            setEarlyReaderMode(!earlyReaderMode);
          }}
          accent="sky"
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
          title="How to Read Tens, Ones & the 120-Chart"
          steps={[
            {
              label: 'Group Tens & Ones',
              detail: '10 ones bundle into 1 ten. Write the tens digit on the left and ones on the right.',
              roleClass: 'role-amber',
            },
            {
              label: 'Compare Tens First',
              detail: 'Compare the tens rods first! Only check ones cubes if the tens match.',
              roleClass: 'role-emerald',
            },
            {
              label: 'Follow 120-Chart Patterns',
              detail: 'Moving +1 steps right across a row; moving +10 jumps straight down 1 row.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="Watch the digit order! 2 tens and 7 ones is 27, not 72."
        />
        <StoryContextCard className="mb-3" problem={storySpec} />
      </div>

      {mode !== 'sprint' && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Numbers to 99 topics"
            className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-white p-1.5 shadow-xs"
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
                  className={`min-h-[44px] cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition @min-[640px]:text-sm ${
                    active
                      ? 'bg-sky-700 text-white shadow-xs hover:bg-sky-800'
                      : 'text-[var(--ink-muted)] hover:bg-sky-50 hover:text-sky-900'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === 'tens-ones' && (
            <div className="flex items-center gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-white p-1.5 shadow-xs">
              {(
                [
                  { id: 'build', label: 'Build Tens & Ones' },
                  { id: 'compare', label: 'Compare (< = >)' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  aria-pressed={unit4Sub === sub.id}
                  onClick={() => {
                    playSound('click');
                    setUnit4Sub(sub.id);
                    setDemoStep(0);
                    setSpeechStep(0);
                    setAutoPlay(false);
                    resetGuidedState();
                  }}
                  className={`min-h-[44px] cursor-pointer rounded-xl px-3 text-xs font-extrabold transition ${
                    unit4Sub === sub.id
                      ? 'bg-sky-700 text-white hover:bg-sky-800'
                      : 'text-[var(--ink-muted)] hover:bg-sky-50'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}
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
            {tab === 'tens-ones' && unit4Sub === 'build' && (
              <div className="grid gap-4 @min-[1024px]:grid-cols-[minmax(0,1fr)_330px]">
                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {NUMBERS_TO_99_PRESETS.filter((p) => p.tab === 'tens-ones').map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyPvNumber(p.value);
                          }}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums transition ${
                            pvNumber === p.value
                              ? 'border-sky-700 bg-sky-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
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
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400 bg-sky-50 px-3 text-xs font-extrabold text-sky-900 hover:bg-sky-100"
                    >
                      {exploreHideTotal ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      <span>{exploreHideTotal ? 'Reveal Total' : 'Hide Total (?)'}</span>
                    </button>
                  </div>

                  <div className="flex justify-center">
                    <BaseTenBlocksSvg
                      hundreds={0}
                      tens={pvDecomp.tens}
                      ones={pvDecomp.ones}
                      hideTotal={exploreHideTotal}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <div className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50/70 px-2.5 py-1.5">
                      <span className="text-xs font-extrabold text-amber-950">Tens:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPvNumber(Math.max(0, pvNumber - 10));
                        }}
                        aria-label="Remove 1 ten"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-100"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="tabular-nums min-w-[1.75rem] text-center text-base font-black">
                        {pvDecomp.tens}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPvNumber(Math.min(99, pvNumber + 10));
                        }}
                        aria-label="Add 1 ten"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-100"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50/70 px-2.5 py-1.5">
                      <span className="text-xs font-extrabold text-emerald-950">Ones:</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPvNumber(Math.max(0, pvNumber - 1));
                        }}
                        aria-label="Remove 1 one"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-emerald-400 bg-white text-emerald-950 hover:bg-emerald-100"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="tabular-nums min-w-[1.75rem] text-center text-base font-black">
                        {pvDecomp.ones}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPvNumber(Math.min(99, pvNumber + 1));
                        }}
                        aria-label="Add 1 one"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-emerald-400 bg-white text-emerald-950 hover:bg-emerald-100"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                      Number Forms
                    </span>
                    <SpeakButton
                      text={speechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-slate-900 sm:text-lg'
                        : 'text-xs font-bold text-[var(--ink-muted)]'
                    }
                  >
                    {exploreHideTotal
                      ? `${pvDecomp.unitForm}. What number is this?`
                      : `${pvNumber} is ${pvDecomp.unitForm}.`}
                  </p>

                  <div className="space-y-2">
                    <div className="rounded-xl border border-slate-300 bg-white p-2.5">
                      <div className="text-[11px] font-bold uppercase text-slate-500">Number</div>
                      {exploreHideTotal ? (
                        <div className="mt-1 inline-flex rounded-lg border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 py-1 text-lg font-black text-emerald-900">
                          ?
                        </div>
                      ) : (
                        <div className="tabular-nums text-2xl font-black text-slate-900">{pvNumber}</div>
                      )}
                    </div>
                    <div className="rounded-xl border border-amber-300 bg-white p-2.5">
                      <div className="text-[11px] font-bold uppercase text-amber-800">Expanded Form</div>
                      <div className="tabular-nums text-sm font-extrabold text-amber-950">
                        {exploreHideTotal ? '? + ?' : pvDecomp.expandedForm}
                      </div>
                    </div>
                    <div className="rounded-xl border border-indigo-300 bg-white p-2.5">
                      <div className="text-[11px] font-bold uppercase text-indigo-800">Tens &amp; Ones</div>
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
                    <label htmlFor="g1-pv-custom" className="block text-xs font-extrabold text-slate-700">
                      Try any number (0–99):
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="g1-pv-custom"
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
                        className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-sky-700 px-3.5 text-xs font-extrabold text-white hover:bg-sky-800"
                      >
                        Load
                      </button>
                    </div>
                    {pvErr && <p className="text-xs font-bold text-rose-700">{pvErr}</p>}
                  </div>
                </div>
              </div>
            )}

            {tab === 'tens-ones' && unit4Sub === 'compare' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COMPARE_99_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyComparePair(p.a, p.b);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums transition ${
                          cmpA === p.a && cmpB === p.b
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <SpeakButton
                    text={speechText}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>

                <div className="grid gap-3 @min-[768px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[768px]:items-center">
                  <div className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-lg font-black text-slate-900">Number A: {cmpA}</span>
                    <BaseTenBlocksSvg
                      hundreds={0}
                      tens={cmpDecompA.tens}
                      ones={cmpDecompA.ones}
                    />
                  </div>
                  <div className="flex justify-center">
                    <span className="tabular-nums inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-sky-600 bg-sky-50 text-2xl font-black text-sky-900">
                      {cmpResult.symbol}
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-lg font-black text-slate-900">Number B: {cmpB}</span>
                    <BaseTenBlocksSvg
                      hundreds={0}
                      tens={cmpDecompB.tens}
                      ones={cmpDecompB.ones}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-sky-300 bg-sky-50/70 p-3">
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-sky-950 sm:text-lg'
                        : 'text-xs font-bold text-sky-950 sm:text-sm'
                    }
                  >
                    {cmpResult.explanation}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="First compare number"
                      value={cmpDraftA}
                      onChange={(e) => setCmpDraftA(e.target.value.replace(/[^\d]/g, ''))}
                      className="tabular-nums min-h-[44px] w-20 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-bold"
                    />
                    <span className="text-xs font-black text-slate-600">vs</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Second compare number"
                      value={cmpDraftB}
                      onChange={(e) => setCmpDraftB(e.target.value.replace(/[^\d]/g, ''))}
                      className="tabular-nums min-h-[44px] w-20 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleLoadCompareCustom}
                      className="min-h-[44px] cursor-pointer rounded-xl bg-sky-700 px-3.5 text-xs font-extrabold text-white hover:bg-sky-800"
                    >
                      Compare
                    </button>
                  </div>
                </div>
                {cmpErr && <p className="text-xs font-bold text-rose-700">{cmpErr}</p>}
              </div>
            )}

            {tab === 'chart-120' && (
              <div className="grid gap-4 @min-[1024px]:grid-cols-[minmax(0,1fr)_310px]">
                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {NUMBERS_TO_99_PRESETS.filter((p) => p.tab === 'chart-120').map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyChartStart(p.value, chartMove);
                          }}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums transition ${
                            chartNum === p.value
                              ? 'border-sky-700 bg-sky-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <SpeakButton
                      text={speechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <p
                    className={
                      earlyReaderMode
                        ? 'rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-base font-black leading-snug text-sky-950 sm:text-lg'
                        : 'rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 text-xs font-bold text-sky-950'
                    }
                  >
                    {chartNeighbor.explanation}
                  </p>

                  <Chart120Grid
                    selected={chartNum}
                    target={chartNeighbor.to}
                    patternMode={patternMode}
                    interactive
                    onSelectNumber={(n) => {
                      playSound('step');
                      applyChartStart(n, chartMove);
                    }}
                  />
                </div>

                <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                  <div>
                    <div className="mb-1.5 text-xs font-extrabold uppercase text-slate-700">
                      Jump on the 120-Chart
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['-10', '+10', '-1', '+1'] as const).map((mv) => {
                        const possible = getChart120Neighbor(chartNum, mv).valid;
                        return (
                          <button
                            key={mv}
                            type="button"
                            disabled={!possible}
                            onClick={() => {
                              playSound('step');
                              setChartMove(mv);
                              const next = getChart120Neighbor(chartNum, mv);
                              if (next.valid && next.to !== null) {
                                applyChartStart(next.to, mv);
                              }
                            }}
                            className="tabular-nums min-h-[48px] cursor-pointer rounded-xl border border-indigo-400 bg-indigo-50 px-3 text-sm font-black text-indigo-950 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {mv}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-xs font-extrabold uppercase text-slate-700">
                      Pattern Highlight
                    </div>
                    <div className="grid gap-1.5">
                      {(
                        [
                          { id: 'tens-column', label: 'Same Ones Column (+10s)' },
                          { id: 'decade-end', label: 'Decade Multiples of 10' },
                          { id: 'none', label: 'No Pattern Highlight' },
                        ] as const
                      ).map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          aria-pressed={patternMode === pm.id}
                          onClick={() => {
                            playSound('click');
                            setPatternMode(pm.id);
                          }}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-left text-xs font-extrabold ${
                            patternMode === pm.id
                              ? 'border-sky-700 bg-sky-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                          }`}
                        >
                          {pm.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="g1-120-custom" className="block text-xs font-extrabold text-slate-700">
                      Jump to number (1–120):
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="g1-120-custom"
                        type="text"
                        inputMode="numeric"
                        value={chartDraft}
                        onChange={(e) => setChartDraft(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => e.key === 'Enter' && handleLoadChartCustom()}
                        className="tabular-nums min-h-[44px] w-full rounded-xl border border-[var(--border-warm)] bg-white px-3 text-sm font-bold"
                      />
                      <button
                        type="button"
                        onClick={handleLoadChartCustom}
                        className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-sky-700 px-3.5 text-xs font-extrabold text-white hover:bg-sky-800"
                      >
                        Go
                      </button>
                    </div>
                    {chartErr && <p className="text-xs font-bold text-rose-700">{chartErr}</p>}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* DEMO MODE */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={stepDemoPrev}
                  disabled={demoStep <= 0}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  aria-pressed={autoPlay}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 text-xs font-extrabold text-white hover:bg-sky-800"
                >
                  {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{autoPlay ? 'Pause' : 'Auto-Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={stepDemoNext}
                  disabled={demoStep >= demoStepCount - 1}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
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
                        ? 'border-sky-700 bg-sky-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-300 bg-indigo-50/80 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-black uppercase tracking-wide text-indigo-800">
                  Step {demoStep + 1} of {demoStepCount} ·{' '}
                  {tab === 'chart-120' && activeChartDemo
                    ? activeChartDemo.title
                    : unit4Sub === 'compare'
                      ? activeCmpDemo.title
                      : activePvDemo.title}
                </div>
                <p
                  className={
                    earlyReaderMode
                      ? 'mt-0.5 text-base font-black leading-snug text-indigo-950 sm:text-lg'
                      : 'mt-0.5 text-sm font-bold text-indigo-950'
                  }
                >
                  {tab === 'chart-120' && activeChartDemo
                    ? activeChartDemo.narration
                    : unit4Sub === 'compare'
                      ? activeCmpDemo.narration
                      : activePvDemo.narration}
                </p>
              </div>
              <SpeakButton
                text={speechText}
                prominent={earlyReaderMode}
                label={earlyReaderMode ? 'Read to Me' : 'Listen'}
              />
            </div>

            {tab === 'tens-ones' && unit4Sub === 'build' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {NUMBERS_TO_99_PRESETS.filter((p) => p.tab === 'tens-ones').map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyPvNumber(p.value);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums ${
                          pvNumber === p.value
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Custom number 0 to 99"
                      value={pvDraft}
                      onChange={(e) => setPvDraft(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadPvCustom()}
                      className="tabular-nums min-h-[44px] w-20 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleLoadPvCustom}
                      className="min-h-[44px] cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800"
                    >
                      Load
                    </button>
                  </div>
                </div>
                {pvErr && <p className="text-xs font-bold text-rose-700">{pvErr}</p>}

                <div className="grid gap-4 @min-[768px]:grid-cols-[minmax(0,1fr)_260px]">
                  <div className="flex justify-center">
                    <BaseTenBlocksSvg
                      hundreds={0}
                      tens={activePvDemo.revealTens ? pvDecomp.tens : 0}
                      ones={activePvDemo.revealOnes ? pvDecomp.ones : 0}
                      hideTotal={!activePvDemo.revealTotal}
                    />
                  </div>
                  <div className="space-y-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                    <div className="text-xs font-extrabold uppercase text-slate-700">
                      Expanded &amp; Standard
                    </div>
                    <div className="rounded-xl border border-dashed border-amber-400 bg-amber-50/70 p-2.5 text-sm font-extrabold tabular-nums text-amber-950">
                      {activePvDemo.revealTotal ? pvDecomp.expandedForm : '? + ?'}
                    </div>
                    <div
                      className={`rounded-xl border-2 p-2.5 text-xl font-black tabular-nums ${
                        activePvDemo.revealTotal
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                          : 'border-dashed border-emerald-400/80 bg-emerald-50 text-emerald-900'
                      }`}
                    >
                      {activePvDemo.revealTotal ? pvNumber : '?'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'tens-ones' && unit4Sub === 'compare' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {COMPARE_99_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyComparePair(p.a, p.b);
                      }}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums ${
                        cmpA === p.a && cmpB === p.b
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 @min-[768px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[768px]:items-center">
                  <BaseTenBlocksSvg
                    hundreds={0}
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
                    hundreds={0}
                    tens={cmpDecompB.tens}
                    ones={cmpDecompB.ones}
                  />
                </div>
              </div>
            )}

            {tab === 'chart-120' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {NUMBERS_TO_99_PRESETS.filter((p) => p.tab === 'chart-120').map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyChartStart(p.value, chartMove);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums ${
                          chartNum === p.value
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['+1', '-1', '+10', '-10'] as const).map((mv) => {
                      const ok = getChart120Neighbor(chartNum, mv).valid;
                      return (
                        <button
                          key={mv}
                          type="button"
                          disabled={!ok}
                          onClick={() => {
                            playSound('click');
                            applyChartStart(chartNum, mv);
                          }}
                          aria-pressed={chartNeighbor.move === mv}
                          className={`tabular-nums min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold disabled:opacity-40 ${
                            chartNeighbor.move === mv
                              ? 'border-sky-700 bg-sky-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800'
                          }`}
                        >
                          {mv}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Chart120Grid
                  selected={chartNum}
                  target={chartNeighbor.to}
                  highlightMove={{
                    from: chartNum,
                    move: chartNeighbor.move,
                    revealTarget: Boolean(activeChartDemo?.revealTarget),
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* GUIDED MODE */}
        {mode === 'guided' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-300 bg-sky-50/75 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-black uppercase tracking-wide text-sky-800">
                  Guided Builder
                </div>
                <p
                  className={
                    earlyReaderMode
                      ? 'text-base font-black leading-snug text-sky-950 sm:text-lg'
                      : 'text-sm font-extrabold text-sky-950'
                  }
                >
                  {tab === 'chart-120' &&
                    `Start at ${guidedChartCfg.from} on the 120-chart. What number is ${guidedChartCfg.move}?`}
                  {tab === 'tens-ones' &&
                    unit4Sub === 'compare' &&
                    `Compare ${guidedCmpA} and ${guidedCmpB}. Pick <, =, or >.`}
                  {tab === 'tens-ones' &&
                    unit4Sub === 'build' &&
                    (guidedPvStep === 1
                      ? 'Step 1: How many tens rods are shown?'
                      : guidedPvStep === 2
                        ? 'Step 2: How many ones cubes are shown?'
                        : 'Step 3: Write the two-digit number shown.')}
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
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{guidedShowStep ? 'Hide Step' : 'Show Step'}</span>
                </button>
                <SpeakButton
                  text={speechText}
                  prominent={earlyReaderMode}
                  label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                />
              </div>
            </div>

            {guidedShowStep && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950">
                {guidedHintText}
              </div>
            )}

            {tab === 'tens-ones' && unit4Sub === 'build' && (
              <div className="flex flex-col items-center gap-4">
                <BaseTenBlocksSvg
                  hundreds={0}
                  tens={guidedPvDecomp.tens}
                  ones={guidedPvDecomp.ones}
                  hideTotal={!guidedDone}
                />

                {!guidedDone && guidedPvStep < 3 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {Array.from({ length: 10 }, (_, d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGuidedInput(String(d));
                        }}
                        className="tabular-nums inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-sky-300 bg-white text-sm font-black text-sky-900 hover:bg-sky-50"
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                )}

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
                      className="min-h-[48px] cursor-pointer rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
                    >
                      Check
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextGuided}
                    className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                    <span>Next Problem →</span>
                  </button>
                )}
              </div>
            )}

            {tab === 'tens-ones' && unit4Sub === 'compare' && (
              <div className="space-y-4">
                <div className="grid gap-3 @min-[768px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[768px]:items-center">
                  <div className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-lg font-black text-slate-900">{guidedCmpA}</span>
                    <BaseTenBlocksSvg
                      hundreds={0}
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
                        className="tabular-nums inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border-2 border-sky-500 bg-white px-4 text-xl font-black text-sky-900 transition hover:bg-sky-50 disabled:opacity-50"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-lg font-black text-slate-900">{guidedCmpB}</span>
                    <BaseTenBlocksSvg
                      hundreds={0}
                      tens={guidedCmpDecompB.tens}
                      ones={guidedCmpDecompB.ones}
                    />
                  </div>
                </div>
                {guidedDone && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
                    >
                      <Dices className="h-4 w-4" aria-hidden="true" />
                      <span>Next Problem →</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {tab === 'chart-120' && (
              <div className="flex flex-col items-center gap-4">
                <Chart120Grid
                  selected={guidedChartCfg.from}
                  target={guidedChartRes.to}
                  highlightMove={{
                    from: guidedChartCfg.from,
                    move: guidedChartCfg.move,
                    revealTarget: guidedDone,
                  }}
                />

                {!guidedDone ? (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <input
                      ref={guidedInputRef}
                      type="text"
                      inputMode="numeric"
                      aria-label="120-chart destination answer"
                      value={guidedInput}
                      onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                      placeholder="?"
                      className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-lg font-black text-emerald-950"
                    />
                    <button
                      type="button"
                      onClick={handleGuidedCheck}
                      className="min-h-[48px] cursor-pointer rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
                    >
                      Check
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextGuided}
                    className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                    <span>Next Problem →</span>
                  </button>
                )}
              </div>
            )}

            {guidedFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-center ${
                  earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold sm:text-sm'
                } ${
                  guidedFeedback.kind === 'ok'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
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
                {(['all', 'tens-ones', 'chart-120'] as const).map((f) => (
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
                        ? 'border-sky-700 bg-sky-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    {f === 'all'
                      ? 'All Topics'
                      : f === 'tens-ones'
                        ? 'Tens, Ones & Compare'
                        : '120-Chart'}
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
                    : 'text-sm font-black text-slate-900 sm:text-base'
                }
              >
                {sprintProblem.prompt}
              </p>
            </div>

            {sprintProblem.kind === 'tens-ones' && (
              <div className="flex justify-center">
                <BaseTenBlocksSvg
                  hundreds={0}
                  tens={sprintProblem.decomposition.tens}
                  ones={sprintProblem.decomposition.ones}
                  hideTotal={!sprintSolved}
                />
              </div>
            )}

            {sprintProblem.kind === 'chart-120' && (
              <Chart120Grid
                selected={sprintProblem.from}
                target={sprintProblem.neighbor.to}
                highlightMove={{
                  from: sprintProblem.from,
                  move: sprintProblem.move,
                  revealTarget: sprintSolved,
                }}
              />
            )}

            {sprintProblem.kind === 'compare' ? (
              <div className="space-y-4">
                <div className="grid gap-3 @min-[768px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[768px]:items-center">
                  <BaseTenBlocksSvg
                    hundreds={0}
                    tens={Math.floor(sprintProblem.a / 10)}
                    ones={sprintProblem.a % 10}
                  />
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {(['<', '=', '>'] as const).map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        disabled={sprintSolved}
                        onClick={() => handleSprintCheck(sym)}
                        aria-label={`Choose ${sym}`}
                        className="tabular-nums inline-flex min-h-[48px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border-2 border-sky-500 bg-white px-5 text-xl font-black text-sky-900 hover:bg-sky-50 disabled:opacity-50"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                  <BaseTenBlocksSvg
                    hundreds={0}
                    tens={Math.floor(sprintProblem.b / 10)}
                    ones={sprintProblem.b % 10}
                  />
                </div>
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
                    className="min-h-[48px] cursor-pointer rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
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
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-800"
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
                  earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold sm:text-sm'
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
