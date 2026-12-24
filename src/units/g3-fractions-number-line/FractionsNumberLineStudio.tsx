import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  GitCommitHorizontal,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { fractionsEqual } from '../../math/fractions.ts';
import {
  buildCompareDemoSteps,
  buildEquivalenceDemoSteps,
  buildNumberLineDemoSteps,
  buildNumberLineModel,
  checkEquivalenceAttempt,
  checkG3CompareAttempt,
  checkNumberLineFractionAttempt,
  COMPARE_PRESETS,
  compareG3Fractions,
  EQUIV_PRESETS,
  G3_DENOMINATORS,
  G3_EQUIV_DENOMINATORS,
  generateG3Unit5SprintProblem,
  NUMBER_LINE_PRESETS,
  requiredMaxWhole,
  validateG3NumberLineFraction,
  type G3MaxWhole,
  type G3Unit5SprintProblem,
  type G3Unit5Tab,
} from '../../math/g3FractionsNumberLine.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { FractionNumberLineSvg } from './components/FractionNumberLineSvg.tsx';
import { FractionStripCompareSvg } from './components/FractionStripCompareSvg.tsx';
import { buildG3FractionsNumberLineWorksheet } from './worksheet.ts';

interface FractionsNumberLineStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Plotted Fraction', swatchClass: 'role-amber' },
  { label: '1/d Unit Jumps', swatchClass: 'role-indigo' },
  { label: 'Equivalent / Whole', swatchClass: 'role-emerald' },
  { label: 'Compare Strip', swatchClass: 'role-slate' },
  { label: 'Watch Out Trap', swatchClass: 'role-rose' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2600,
  normal: 1700,
  fast: 950,
};

type ActiveField = 'step1' | 'num' | 'den';

const GUIDED_NL_POOL: Array<{ num: number; den: number; maxWhole: G3MaxWhole }> = [
  { num: 3, den: 4, maxWhole: 1 },
  { num: 5, den: 6, maxWhole: 1 },
  { num: 5, den: 8, maxWhole: 1 },
  { num: 5, den: 4, maxWhole: 2 },
  { num: 4, den: 3, maxWhole: 2 },
  { num: 6, den: 3, maxWhole: 2 },
  { num: 7, den: 4, maxWhole: 3 },
  { num: 6, den: 2, maxWhole: 3 },
];

const GUIDED_EQUIV_POOL: Array<{
  numA: number;
  denA: number;
  answerNum: number;
  denB: number;
  maxWhole: G3MaxWhole;
}> = [
  { numA: 1, denA: 2, answerNum: 2, denB: 4, maxWhole: 1 },
  { numA: 1, denA: 2, answerNum: 3, denB: 6, maxWhole: 1 },
  { numA: 2, denA: 3, answerNum: 4, denB: 6, maxWhole: 1 },
  { numA: 3, denA: 4, answerNum: 6, denB: 8, maxWhole: 1 },
  { numA: 1, denA: 1, answerNum: 4, denB: 4, maxWhole: 1 },
  { numA: 2, denA: 1, answerNum: 4, denB: 2, maxWhole: 2 },
  { numA: 3, denA: 1, answerNum: 6, denB: 2, maxWhole: 3 },
];

const GUIDED_COMPARE_POOL: Array<{
  numA: number;
  denA: number;
  numB: number;
  denB: number;
}> = [
  { numA: 1, denA: 3, numB: 1, denB: 6 },
  { numA: 3, denA: 4, numB: 1, denB: 4 },
  { numA: 3, denA: 8, numB: 3, denB: 4 },
  { numA: 5, denA: 6, numB: 2, denB: 6 },
  { numA: 2, denA: 3, numB: 2, denB: 6 },
  { numA: 4, denA: 8, numB: 1, denB: 2 },
];

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G3Unit5Tab {
  if (raw === 'number-line' || raw === 'equivalence' || raw === 'compare') return raw;
  return 'number-line';
}

function parseMaxWhole(raw?: string, fallback: G3MaxWhole = 1): G3MaxWhole {
  if (raw === '2') return 2;
  if (raw === '3') return 3;
  if (raw === '1') return 1;
  return fallback;
}

function parseG3Den(raw: string | undefined, fallback: number, allowOne: boolean): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (allowOne && n === 1) return 1;
  return (G3_DENOMINATORS as readonly number[]).includes(n) ? n : fallback;
}

function parseClampedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

export function FractionsNumberLineStudio({ params, updateParams }: FractionsNumberLineStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG3FractionsNumberLineWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G3Unit5Tab>(() => parseTab(params.tab));

  // Shared parameters synced to URL hash
  const initialDenA = parseG3Den(params.d, 4, true);
  const safeInitDenA = initialDenA === 1 && parseTab(params.tab) !== 'equivalence' ? 4 : initialDenA;
  const parsedInitN = params.n ? Number.parseInt(params.n, 10) : 3;
  const inferredMaxWhole =
    Number.isInteger(parsedInitN) && parsedInitN > 0
      ? requiredMaxWhole(parsedInitN, safeInitDenA)
      : 1;
  const initialMaxWhole = parseMaxWhole(params.w, inferredMaxWhole);
  const [maxWhole, setMaxWhole] = useState<G3MaxWhole>(initialMaxWhole);
  const [denA, setDenA] = useState<number>(safeInitDenA);
  const [numA, setNumA] = useState<number>(() =>
    parseClampedInt(params.n, 3, 0, initialMaxWhole * safeInitDenA)
  );

  const initialDenB = parseG3Den(params.d2, 8, true);
  const [denB, setDenB] = useState<number>(initialDenB);
  const [numB, setNumB] = useState<number>(() =>
    parseClampedInt(params.n2, 6, 0, initialMaxWhole * initialDenB)
  );

  // Demo state + custom loader
  const [demoStep, setDemoStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');
  const [customNum, setCustomNum] = useState(() => String(numA));
  const [customDen, setCustomDen] = useState(() => String(denA));
  const [customMaxWhole, setCustomMaxWhole] = useState<G3MaxWhole>(maxWhole);
  const [customError, setCustomError] = useState<string | null>(null);

  // Guided state (Number Line)
  const [guidedNlIdx, setGuidedNlIdx] = useState(0);
  const [guidedStep1Input, setGuidedStep1Input] = useState('');
  const [guidedStep1Done, setGuidedStep1Done] = useState(false);
  const [guidedStep1Feedback, setGuidedStep1Feedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedNumInput, setGuidedNumInput] = useState('');
  const [guidedDenInput, setGuidedDenInput] = useState('');
  const [guidedNlSolved, setGuidedNlSolved] = useState(false);
  const [guidedNlFeedback, setGuidedNlFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Guided state (Equivalence)
  const [guidedEqIdx, setGuidedEqIdx] = useState(0);
  const [guidedEqNumInput, setGuidedEqNumInput] = useState('');
  const [guidedEqDenInput, setGuidedEqDenInput] = useState(() => String(GUIDED_EQUIV_POOL[0].denB));
  const [guidedEqShaded, setGuidedEqShaded] = useState(0);
  const [guidedEqHintShown, setGuidedEqHintShown] = useState(false);
  const [guidedEqSolved, setGuidedEqSolved] = useState(false);
  const [guidedEqFeedback, setGuidedEqFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Guided state (Compare)
  const [guidedCmpIdx, setGuidedCmpIdx] = useState(0);
  const [guidedCmpGuess, setGuidedCmpGuess] = useState<'<' | '=' | '>' | null>(null);
  const [guidedCmpRevealStrips, setGuidedCmpRevealStrips] = useState(false);
  const [guidedCmpFeedback, setGuidedCmpFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintFilter, setSprintFilter] = useState<G3Unit5Tab | 'all'>('all');
  const [sprintProblem, setSprintProblem] = useState<G3Unit5SprintProblem>(() =>
    generateG3Unit5SprintProblem()
  );
  const [sprintNumInput, setSprintNumInput] = useState('');
  const [sprintDenInput, setSprintDenInput] = useState(() =>
    sprintProblem.kind === 'equivalence' ? String(sprintProblem.targetDen) : ''
  );
  const [sprintSolved, setSprintSolved] = useState(false);
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const [activeField, setActiveField] = useState<ActiveField>('num');

  // Derived models
  const nlModel = useMemo(
    () => buildNumberLineModel(numA, denA === 1 ? 4 : denA, maxWhole),
    [numA, denA, maxWhole]
  );

  const isEquivalentNow = useMemo(
    () => fractionsEqual({ num: numA, den: denA }, { num: numB, den: denB }),
    [numA, denA, numB, denB]
  );

  const cmpSummary = useMemo(
    () =>
      compareG3Fractions(
        { num: numA, den: denA === 1 ? 4 : denA },
        { num: numB, den: denB === 1 ? 4 : denB }
      ),
    [numA, denA, numB, denB]
  );

  const demoSteps = useMemo(() => {
    if (tab === 'number-line') {
      return buildNumberLineDemoSteps(numA, denA === 1 ? 4 : denA, maxWhole);
    }
    if (tab === 'equivalence') {
      return buildEquivalenceDemoSteps(numA, denA, numB, denB);
    }
    return buildCompareDemoSteps(
      { num: numA, den: denA === 1 ? 4 : denA },
      { num: numB, den: denB === 1 ? 4 : denB }
    );
  }, [tab, numA, denA, maxWhole, numB, denB]);

  const currentDemoStep = demoSteps[Math.min(demoStep, demoSteps.length - 1)];

  const activeGuidedNl = GUIDED_NL_POOL[guidedNlIdx % GUIDED_NL_POOL.length];
  const activeGuidedEq = GUIDED_EQUIV_POOL[guidedEqIdx % GUIDED_EQUIV_POOL.length];
  const activeGuidedCmp = GUIDED_COMPARE_POOL[guidedCmpIdx % GUIDED_COMPARE_POOL.length];

  const resetGuidedStates = useCallback(() => {
    setGuidedStep1Input('');
    setGuidedStep1Done(false);
    setGuidedStep1Feedback(null);
    setGuidedNumInput('');
    setGuidedDenInput('');
    setGuidedNlSolved(false);
    setGuidedNlFeedback(null);

    setGuidedEqNumInput('');
    setGuidedEqShaded(0);
    setGuidedEqHintShown(false);
    setGuidedEqSolved(false);
    setGuidedEqFeedback(null);

    setGuidedCmpGuess(null);
    setGuidedCmpRevealStrips(false);
    setGuidedCmpFeedback(null);
    setActiveField('step1');
  }, []);

  const syncNumberLine = useCallback(
    (nextN: number, nextD: number, nextW: G3MaxWhole) => {
      const safeD = (G3_DENOMINATORS as readonly number[]).includes(nextD) ? nextD : 4;
      const safeW: G3MaxWhole = nextW === 2 || nextW === 3 ? nextW : 1;
      const safeN = Math.max(0, Math.min(safeW * safeD, nextN));
      setDenA(safeD);
      setNumA(safeN);
      setMaxWhole(safeW);
      setCustomNum(String(safeN));
      setCustomDen(String(safeD));
      setCustomMaxWhole(safeW);
      setCustomError(null);
      setDemoStep(0);
      setAutoPlay(false);
      updateParams({ n: String(safeN), d: String(safeD), w: String(safeW) });
    },
    [updateParams]
  );

  const syncEquivalence = useCallback(
    (nextNA: number, nextDA: number, nextNB: number, nextDB: number, nextW: G3MaxWhole) => {
      const safeDA = (G3_EQUIV_DENOMINATORS as readonly number[]).includes(nextDA) ? nextDA : 2;
      const safeDB = (G3_EQUIV_DENOMINATORS as readonly number[]).includes(nextDB) ? nextDB : 4;
      const safeW: G3MaxWhole = nextW === 2 || nextW === 3 ? nextW : 1;
      const safeNA = Math.max(0, Math.min(safeW * safeDA, nextNA));
      const safeNB = Math.max(0, Math.min(safeW * safeDB, nextNB));
      setDenA(safeDA);
      setNumA(safeNA);
      setDenB(safeDB);
      setNumB(safeNB);
      setMaxWhole(safeW);
      setDemoStep(0);
      setAutoPlay(false);
      updateParams({
        n: String(safeNA),
        d: String(safeDA),
        n2: String(safeNB),
        d2: String(safeDB),
        w: String(safeW),
      });
    },
    [updateParams]
  );

  const syncCompare = useCallback(
    (nextNA: number, nextDA: number, nextNB: number, nextDB: number) => {
      const safeDA = (G3_DENOMINATORS as readonly number[]).includes(nextDA) ? nextDA : 4;
      const safeDB = (G3_DENOMINATORS as readonly number[]).includes(nextDB) ? nextDB : 8;
      const safeNA = Math.max(0, Math.min(safeDA, nextNA));
      const safeNB = Math.max(0, Math.min(safeDB, nextNB));
      setDenA(safeDA);
      setNumA(safeNA);
      setDenB(safeDB);
      setNumB(safeNB);
      setMaxWhole(1);
      setDemoStep(0);
      setAutoPlay(false);
      updateParams({
        n: String(safeNA),
        d: String(safeDA),
        n2: String(safeNB),
        d2: String(safeDB),
        w: '1',
      });
    },
    [updateParams]
  );

  // Guided Number Line handlers
  const handleCheckGuidedNlStep1 = useCallback(() => {
    const val = Number.parseInt(guidedStep1Input.trim(), 10);
    if (!Number.isInteger(val) || val <= 0) {
      setGuidedStep1Feedback({
        ok: false,
        message: 'Count the equal spaces between 0 and 1 and enter a whole number.',
      });
      playSound('nudge');
      return;
    }
    if (val === activeGuidedNl.den) {
      setGuidedStep1Done(true);
      setGuidedStep1Feedback({
        ok: true,
        message: `Yes! Each whole is split into ${activeGuidedNl.den} equal 1/${activeGuidedNl.den} spaces.`,
      });
      setGuidedDenInput(String(activeGuidedNl.den));
      setActiveField('num');
      playSound('correct');
    } else if (val === activeGuidedNl.den + 1) {
      setGuidedStep1Feedback({
        ok: false,
        message: `Watch out! You counted ${val} tick marks instead of the ${activeGuidedNl.den} equal spaces between 0 and 1.`,
      });
      playSound('nudge');
    } else {
      setGuidedStep1Feedback({
        ok: false,
        message: `Look only between 0 and 1. Count the equal jumps/spaces from 0 to 1.`,
      });
      playSound('nudge');
    }
  }, [guidedStep1Input, activeGuidedNl.den, playSound]);

  const handleCheckGuidedNlStep2 = useCallback(() => {
    const fb = checkNumberLineFractionAttempt(
      activeGuidedNl.num,
      activeGuidedNl.den,
      guidedNumInput,
      guidedDenInput,
      { requireExactDenominator: true }
    );
    setGuidedNlFeedback({ ok: fb.ok, message: fb.message });
    if (fb.ok) {
      setGuidedNlSolved(true);
      playSound('correct');
    } else {
      playSound('nudge');
    }
  }, [activeGuidedNl.num, activeGuidedNl.den, guidedNumInput, guidedDenInput, playSound]);

  const handleShowGuidedNlStep = useCallback(() => {
    playSound('click');
    if (!guidedStep1Done) {
      setGuidedStep1Input(String(activeGuidedNl.den));
      setGuidedStep1Done(true);
      setGuidedStep1Feedback({
        ok: true,
        message: `Step 1 filled: there are ${activeGuidedNl.den} equal spaces in 1 whole, so denominator = ${activeGuidedNl.den}.`,
      });
      setGuidedDenInput(String(activeGuidedNl.den));
      setActiveField('num');
      return;
    }
    if (!guidedNlSolved) {
      setGuidedNumInput(String(activeGuidedNl.num));
      setGuidedDenInput(String(activeGuidedNl.den));
      setGuidedNlSolved(true);
      setGuidedNlFeedback({
        ok: true,
        message: `Step 2 filled: ${activeGuidedNl.num} ${activeGuidedNl.num === 1 ? 'jump' : 'jumps'} of 1/${activeGuidedNl.den} lands at ${activeGuidedNl.num}/${activeGuidedNl.den}.`,
      });
    }
  }, [guidedStep1Done, guidedNlSolved, activeGuidedNl, playSound]);

  // Guided Equivalence handlers
  const handleCheckGuidedEq = useCallback(() => {
    const fb = checkEquivalenceAttempt(
      activeGuidedEq.numA,
      activeGuidedEq.denA,
      guidedEqNumInput,
      guidedEqDenInput,
      { targetDen: activeGuidedEq.denB }
    );
    const parsedNum = Number.parseInt(guidedEqNumInput.trim(), 10);
    if (Number.isInteger(parsedNum) && parsedNum >= 0) {
      setGuidedEqShaded(Math.min(activeGuidedEq.maxWhole * activeGuidedEq.denB, parsedNum));
    }
    setGuidedEqFeedback({ ok: fb.ok, message: fb.message });
    if (fb.ok) {
      setGuidedEqSolved(true);
      playSound('correct');
    } else {
      playSound('nudge');
    }
  }, [activeGuidedEq, guidedEqNumInput, guidedEqDenInput, playSound]);

  const handleShowGuidedEqStep = useCallback(() => {
    playSound('click');
    if (!guidedEqHintShown) {
      setGuidedEqHintShown(true);
      return;
    }
    setGuidedEqNumInput(String(activeGuidedEq.answerNum));
    setGuidedEqDenInput(String(activeGuidedEq.denB));
    setGuidedEqShaded(activeGuidedEq.answerNum);
    setGuidedEqSolved(true);
    setGuidedEqFeedback({
      ok: true,
      message: `Step revealed: ${activeGuidedEq.numA}/${activeGuidedEq.denA} lines up with ${activeGuidedEq.answerNum}/${activeGuidedEq.denB}.`,
    });
  }, [guidedEqHintShown, activeGuidedEq, playSound]);

  // Guided Compare handlers
  const handleGuidedCmpChoice = useCallback(
    (choice: '<' | '=' | '>') => {
      setGuidedCmpGuess(choice);
      const fb = checkG3CompareAttempt(
        { num: activeGuidedCmp.numA, den: activeGuidedCmp.denA },
        { num: activeGuidedCmp.numB, den: activeGuidedCmp.denB },
        choice
      );
      setGuidedCmpFeedback({ ok: fb.ok, message: fb.message });
      if (fb.ok) {
        setGuidedCmpRevealStrips(true);
        playSound('correct');
      } else {
        playSound('nudge');
      }
    },
    [activeGuidedCmp, playSound]
  );

  // Sprint handlers
  const nextSprintProblem = useCallback(
    (overrideFilter?: G3Unit5Tab | 'all') => {
      const f = overrideFilter ?? sprintFilter;
      const next = generateG3Unit5SprintProblem(
        f === 'all' ? undefined : f,
        Math.random,
        sprintProblem.key
      );
      setSprintProblem(next);
      setSprintNumInput('');
      setSprintDenInput(next.kind === 'equivalence' ? String(next.targetDen) : '');
      setSprintSolved(false);
      setSprintFeedback(null);
      setActiveField('num');
    },
    [sprintFilter, sprintProblem.key]
  );

  const handleSprintNumericCheck = useCallback(() => {
    if (sprintSolved || sprintProblem.kind === 'compare') return;
    if (sprintProblem.kind === 'number-line') {
      const fb = checkNumberLineFractionAttempt(
        sprintProblem.num,
        sprintProblem.den,
        sprintNumInput,
        sprintDenInput,
        { requireExactDenominator: false }
      );
      if (fb.kind === 'invalid') {
        setSprintFeedback({ ok: false, message: fb.message });
        playSound('nudge');
        return;
      }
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
      return;
    }

    // equivalence sprint
    const fb = checkEquivalenceAttempt(
      sprintProblem.baseNum,
      sprintProblem.baseDen,
      sprintNumInput,
      sprintDenInput,
      { targetDen: sprintProblem.targetDen }
    );
    if (fb.kind === 'invalid') {
      setSprintFeedback({ ok: false, message: fb.message });
      playSound('nudge');
      return;
    }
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
  }, [sprintSolved, sprintProblem, sprintNumInput, sprintDenInput, playSound]);

  const handleSprintCompareChoice = useCallback(
    (choice: '<' | '=' | '>') => {
      if (sprintSolved || sprintProblem.kind !== 'compare') return;
      const fb = checkG3CompareAttempt(sprintProblem.a, sprintProblem.b, choice);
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
    },
    [sprintSolved, sprintProblem, playSound]
  );

  // Auto-play demo timer
  useEffect(() => {
    if (mode !== 'demo' || !autoPlay) return;
    if (demoStep >= demoSteps.length - 1) {
      setAutoPlay(false);
      return;
    }
    const next = Math.min(demoStep + 1, demoSteps.length - 1);
    const timer = window.setTimeout(() => {
      setDemoStep(next);
      playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, autoPlay, demoStep, demoSteps.length, speed, playSound]);

  // Demo Left/Right keyboard shortcuts
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep < demoSteps.length - 1) {
          const next = Math.min(demoStep + 1, demoSteps.length - 1);
          setDemoStep(next);
          playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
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

  // Touch Keypad handler registration
  useEffect(() => {
    const applyKey = (setter: React.Dispatch<React.SetStateAction<string>>, key: KeypadKey) => {
      if (key === 'BACKSPACE') setter((v) => v.slice(0, -1));
      else if (key === 'CLEAR') setter('');
      else if (key !== '.' && key !== 'ENTER') setter((v) => (v.length < 2 ? v + key : v));
    };

    if (mode === 'guided') {
      if (tab === 'number-line' && !guidedNlSolved) {
        registerKeypadHandler((key: KeypadKey) => {
          if (key === 'ENTER') {
            if (!guidedStep1Done) handleCheckGuidedNlStep1();
            else handleCheckGuidedNlStep2();
            return;
          }
          if (!guidedStep1Done || activeField === 'step1') {
            applyKey(setGuidedStep1Input, key);
          } else if (activeField === 'den') {
            applyKey(setGuidedDenInput, key);
          } else {
            applyKey(setGuidedNumInput, key);
          }
        });
        return () => registerKeypadHandler(null);
      }
      if (tab === 'equivalence' && !guidedEqSolved) {
        registerKeypadHandler((key: KeypadKey) => {
          if (key === 'ENTER') {
            handleCheckGuidedEq();
            return;
          }
          if (activeField === 'den') {
            applyKey(setGuidedEqDenInput, key);
          } else {
            applyKey(setGuidedEqNumInput, key);
          }
        });
        return () => registerKeypadHandler(null);
      }
    }

    if (mode === 'sprint' && !sprintSolved && sprintProblem.kind !== 'compare') {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleSprintNumericCheck();
          return;
        }
        if (activeField === 'den') {
          applyKey(setSprintDenInput, key);
        } else {
          applyKey(setSprintNumInput, key);
        }
      });
      return () => registerKeypadHandler(null);
    }

    registerKeypadHandler(null);
  }, [
    mode,
    tab,
    guidedNlSolved,
    guidedStep1Done,
    guidedEqSolved,
    sprintSolved,
    sprintProblem.kind,
    activeField,
    handleCheckGuidedNlStep1,
    handleCheckGuidedNlStep2,
    handleCheckGuidedEq,
    handleSprintNumericCheck,
    registerKeypadHandler,
  ]);

  // Read-aloud speech sync
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') {
      return sprintFeedback?.message ?? sprintProblem.prompt;
    }
    if (mode === 'demo') {
      return currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null;
    }
    if (mode === 'guided') {
      if (tab === 'number-line') {
        if (guidedNlFeedback) return guidedNlFeedback.message;
        if (!guidedStep1Done) {
          return `Step 1: Count the equal spaces between 0 and 1 on the number line.`;
        }
        return `Step 2: Enter the numerator and denominator for the marked point on the 0 to ${activeGuidedNl.maxWhole} number line.`;
      }
      if (tab === 'equivalence') {
        if (guidedEqFeedback) return guidedEqFeedback.message;
        return `Find an equivalent fraction for ${activeGuidedEq.numA}/${activeGuidedEq.denA} with denominator ${activeGuidedEq.denB}.`;
      }
      return (
        guidedCmpFeedback?.message ??
        `Compare ${activeGuidedCmp.numA}/${activeGuidedCmp.denA} and ${activeGuidedCmp.numB}/${activeGuidedCmp.denB}.`
      );
    }
    if (tab === 'number-line') {
      return `${nlModel.num}/${nlModel.den} is ${nlModel.num} ${nlModel.num === 1 ? 'jump' : 'jumps'} of 1/${nlModel.den} from 0${
        nlModel.wholeValue !== null ? `, equal to ${nlModel.wholeValue}` : ''
      }.`;
    }
    if (tab === 'equivalence') {
      return `${numA}/${denA} and ${numB}/${denB} are ${isEquivalentNow ? 'equivalent' : 'not equivalent'}.`;
    }
    return cmpSummary.explanation;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem,
    currentDemoStep,
    guidedNlFeedback,
    guidedStep1Done,
    activeGuidedNl.maxWhole,
    guidedEqFeedback,
    activeGuidedEq,
    guidedCmpFeedback,
    activeGuidedCmp,
    nlModel,
    numA,
    denA,
    numB,
    denB,
    isEquivalentNow,
    cmpSummary.explanation,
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

  const handleTabChange = (nextTab: G3Unit5Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedStates();
    if (nextTab === 'number-line' && denA === 1) {
      setDenA(4);
      setNumA(3);
    }
    if (nextTab === 'compare') {
      const nextDenA = denA === 1 ? 4 : denA;
      const nextDenB = denB === 1 ? 8 : denB;
      setMaxWhole(1);
      if (denA === 1) setDenA(nextDenA);
      if (denB === 1) setDenB(nextDenB);
      setNumA(Math.min(numA, nextDenA));
      setNumB(Math.min(numB, nextDenB));
    }
    if (mode === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblem(nextTab);
    }
    updateParams({ tab: nextTab });
  };

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const denARef = useRef(denA);
  denARef.current = denA;
  const denBRef = useRef(denB);
  denBRef.current = denB;
  const numARef = useRef(numA);
  numARef.current = numA;
  const numBRef = useRef(numB);
  numBRef.current = numB;
  const nextSprintProblemRef = useRef(nextSprintProblem);
  nextSprintProblemRef.current = nextSprintProblem;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedStates();
    if (nextTab === 'number-line' && denARef.current === 1) {
      setDenA(4);
      setNumA(3);
    }
    if (nextTab === 'compare') {
      const nextDenA = denARef.current === 1 ? 4 : denARef.current;
      const nextDenB = denBRef.current === 1 ? 8 : denBRef.current;
      setMaxWhole(1);
      if (denARef.current === 1) setDenA(nextDenA);
      if (denBRef.current === 1) setDenB(nextDenB);
      setNumA(Math.min(numARef.current, nextDenA));
      setNumB(Math.min(numBRef.current, nextDenB));
    }
    if (modeRef.current === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblemRef.current(nextTab);
    }
  }, [params.tab, resetGuidedStates]);

  const showStoryCard = !(
    (mode === 'guided' && tab === 'number-line' && !guidedNlSolved) ||
    (mode === 'sprint' && sprintProblem.kind === 'number-line' && !sprintSolved)
  );

  const applyCustomNumberLine = () => {
    const n = Number.parseInt(customNum.trim(), 10);
    const d = Number.parseInt(customDen.trim(), 10);
    const check = validateG3NumberLineFraction(n, d, customMaxWhole, false);
    if (!check.valid) {
      setCustomError(check.error ?? 'Enter a valid Grade 3 fraction.');
      playSound('nudge');
      return;
    }
    playSound('click');
    syncNumberLine(check.num, check.den, check.maxWhole);
  };

  const renderNumDenInputs = (
    numVal: string,
    setNum: (v: string) => void,
    denVal: string,
    setDen: (v: string) => void,
    disabled: boolean,
    onEnter: () => void,
    denReadOnly = false
  ) => (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-col items-center">
        <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
          Numerator
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={numVal}
          disabled={disabled}
          onFocus={() => setActiveField('num')}
          onChange={(e) => setNum(e.target.value.replace(/[^\d]/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onEnter();
          }}
          placeholder="?"
          aria-label="Numerator"
          className={`tabular-nums h-12 w-18 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
            activeField === 'num' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
          }`}
        />
      </div>
      <span className="pt-4 text-2xl font-black text-[var(--ink-soft)]">/</span>
      <div className="flex flex-col items-center">
        <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
          Denominator
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={denVal}
          disabled={disabled || denReadOnly}
          onFocus={() => setActiveField('den')}
          onChange={(e) => setDen(e.target.value.replace(/[^\d]/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onEnter();
          }}
          placeholder="?"
          aria-label="Denominator"
          className={`tabular-nums h-12 w-18 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
            denReadOnly
              ? 'border-slate-300 bg-slate-50 text-slate-700'
              : activeField === 'den'
                ? 'border-amber-700 ring-2 ring-amber-200'
                : 'border-amber-300'
          }`}
        />
      </div>
    </div>
  );

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-amber-900">
          <GitCommitHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 3 · Unit 5 · 3.NF.A.1–3
        </span>
        <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
          Fractions as Numbers
        </h1>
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
          title="How Fractions Work as Numbers"
          steps={[
            {
              label: 'Count Equal Spaces (Denominator)',
              detail: 'Split 1 whole into equal parts (2, 3, 4, 6, or 8). Count the spaces between 0 and 1, not the tick marks!',
              roleClass: 'role-amber',
            },
            {
              label: 'Hop Unit Fractions from 0 (Numerator)',
              detail: 'Each jump is 1/d. Fractions greater than 1 (like 5/4) keep hopping past 1, and 3/1 or 6/2 land right on whole numbers.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Align Strips to Compare & Match',
              detail: 'Equivalent fractions land at the exact same spot. With the same numerator, fewer parts in 1 whole means larger pieces!',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Watch out for two classic traps: (1) counting tick marks instead of spaces (a 0–1 line split into fourths has 5 tick marks, not 4!), and (2) thinking a bigger denominator means a bigger fraction (1/8 is smaller than 1/4)."
        />
        {showStoryCard && (
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              mode === 'sprint'
                ? sprintProblem.kind === 'number-line'
                  ? { kind: 'g3-fractions-number-line', sub: 'number-line', num: sprintProblem.num, den: sprintProblem.den }
                  : sprintProblem.kind === 'equivalence'
                    ? {
                        kind: 'g3-fractions-number-line',
                        sub: 'equivalence',
                        numA: sprintProblem.baseNum,
                        denA: sprintProblem.baseDen,
                        denB: sprintProblem.targetDen,
                      }
                    : {
                        kind: 'g3-fractions-number-line',
                        sub: 'compare',
                        aLabel: `${sprintProblem.a.num}/${sprintProblem.a.den}`,
                        bLabel: `${sprintProblem.b.num}/${sprintProblem.b.den}`,
                      }
                : mode === 'guided'
                  ? tab === 'number-line'
                    ? { kind: 'g3-fractions-number-line', sub: 'number-line', num: activeGuidedNl.num, den: activeGuidedNl.den }
                    : tab === 'equivalence'
                      ? {
                          kind: 'g3-fractions-number-line',
                          sub: 'equivalence',
                          numA: activeGuidedEq.numA,
                          denA: activeGuidedEq.denA,
                          denB: activeGuidedEq.denB,
                        }
                      : {
                          kind: 'g3-fractions-number-line',
                          sub: 'compare',
                          aLabel: `${activeGuidedCmp.numA}/${activeGuidedCmp.denA}`,
                          bLabel: `${activeGuidedCmp.numB}/${activeGuidedCmp.denB}`,
                        }
                  : tab === 'number-line'
                    ? { kind: 'g3-fractions-number-line', sub: 'number-line', num: nlModel.num, den: nlModel.den }
                    : tab === 'equivalence'
                      ? { kind: 'g3-fractions-number-line', sub: 'equivalence', numA, denA, denB }
                      : {
                          kind: 'g3-fractions-number-line',
                          sub: 'compare',
                          aLabel: `${numA}/${denA === 1 ? 4 : denA}`,
                          bLabel: `${numB}/${denB === 1 ? 8 : denB}`,
                        }
            )}
          />
        )}
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Grade 3 Fractions studio tabs"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-amber-200/90 bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5"
        >
          {(
            [
              { id: 'number-line', label: 'Number Line (0–3)', short: 'Number Line' },
              { id: 'equivalence', label: 'Equivalence & Wholes', short: 'Equivalence' },
              { id: 'compare', label: 'Compare Fractions', short: 'Compare' },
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
                    ? 'bg-amber-700 text-white shadow-sm'
                    : 'text-[var(--ink-muted)] hover:bg-white hover:text-amber-900'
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
                  { id: 'number-line', label: 'Number Line' },
                  { id: 'equivalence', label: 'Equivalence & Wholes' },
                  { id: 'compare', label: 'Compare' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    nextSprintProblem(f.id);
                  }}
                  className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                    sprintFilter === f.id
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-amber-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border-2 border-amber-200 bg-[#fffdf8] p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="role-amber rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                  {sprintProblem.kind === 'number-line'
                    ? 'Name the Number Line Point'
                    : sprintProblem.kind === 'equivalence'
                      ? sprintProblem.isWholeNumberProblem
                        ? 'Whole Number as a Fraction'
                        : 'Equivalent Fraction'
                      : 'Compare Fraction Pair'}
                </span>
                <SpeakButton text={sprintProblem.prompt} />
              </div>

              <h2 className="tabular-nums mb-4 text-xl font-black text-[var(--ink)] sm:text-2xl">
                {sprintProblem.prompt}
              </h2>

              {sprintProblem.kind === 'number-line' && (
                <div className="mb-4 space-y-4">
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-2.5">
                    <FractionNumberLineSvg
                      num={sprintProblem.num}
                      den={sprintProblem.den}
                      maxWhole={sprintProblem.maxWhole}
                      jumpCount={sprintSolved ? sprintProblem.num : 0}
                      showPoint
                      hidePointLabel={!sprintSolved}
                    />
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    {renderNumDenInputs(
                      sprintNumInput,
                      setSprintNumInput,
                      sprintDenInput,
                      setSprintDenInput,
                      sprintSolved,
                      handleSprintNumericCheck
                    )}
                    <button
                      type="button"
                      disabled={sprintSolved || !sprintNumInput.trim() || !sprintDenInput.trim()}
                      onClick={handleSprintNumericCheck}
                      className="min-h-[48px] rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-amber-800 disabled:opacity-45"
                    >
                      Check Answer
                    </button>
                  </div>
                </div>
              )}

              {sprintProblem.kind === 'equivalence' && (
                <div className="mb-4 space-y-4">
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-2.5">
                    <FractionStripCompareSvg
                      top={{ num: sprintProblem.baseNum, den: sprintProblem.baseDen }}
                      bottom={{
                        num: sprintSolved ? sprintProblem.answerNum : 0,
                        den: sprintProblem.targetDen,
                      }}
                      maxWhole={sprintProblem.maxWhole}
                      topLabel={
                        sprintProblem.baseDen === 1
                          ? `${sprintProblem.baseNum} (${sprintProblem.baseNum}/1)`
                          : `${sprintProblem.baseNum}/${sprintProblem.baseDen}`
                      }
                      bottomLabel={
                        sprintSolved
                          ? `${sprintProblem.answerNum}/${sprintProblem.targetDen}`
                          : `?/${sprintProblem.targetDen}`
                      }
                      bottomTone="emerald"
                      showAlignmentLine
                    />
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    {renderNumDenInputs(
                      sprintNumInput,
                      setSprintNumInput,
                      sprintDenInput,
                      setSprintDenInput,
                      sprintSolved,
                      handleSprintNumericCheck,
                      true
                    )}
                    <button
                      type="button"
                      disabled={sprintSolved || !sprintNumInput.trim()}
                      onClick={handleSprintNumericCheck}
                      className="min-h-[48px] rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-amber-800 disabled:opacity-45"
                    >
                      Check Answer
                    </button>
                  </div>
                </div>
              )}

              {sprintProblem.kind === 'compare' && (
                <div className="mb-4 space-y-4">
                  <div className="grid grid-cols-3 gap-2.5 sm:max-w-md">
                    {(['<', '=', '>'] as const).map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        disabled={sprintSolved}
                        onClick={() => handleSprintCompareChoice(sym)}
                        aria-label={sym === '<' ? 'Less than' : sym === '=' ? 'Equal to' : 'Greater than'}
                        className="role-amber min-h-[52px] rounded-2xl border-2 px-4 py-3 text-xl font-black shadow-xs transition hover:brightness-95 disabled:opacity-60"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                  {sprintSolved && (
                    <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-2.5">
                      <div className="mb-1 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                        Visual Proof
                      </div>
                      <FractionStripCompareSvg
                        top={sprintProblem.a}
                        bottom={sprintProblem.b}
                        maxWhole={1}
                        bottomTone="emerald"
                      />
                    </div>
                  )}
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
                  <span className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{sprintFeedback.message}</span>
                  </span>
                  <SpeakButton text={sprintFeedback.message} />
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  nextSprintProblem(sprintFilter);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-amber-300 bg-white px-4 py-2 text-sm font-extrabold text-amber-900 transition hover:bg-amber-50"
              >
                <Dices className="h-4 w-4" aria-hidden="true" />
                <span>{sprintSolved ? 'Next Problem' : 'Skip / New'}</span>
              </button>
            </div>
          </div>
        ) : (
          /* EXPLORE / DEMO / GUIDED WORKSPACE */
          <div className="space-y-4">
            {/* DEMO STEPPING BAR */}
            {mode === 'demo' && (
              <div className="rounded-2xl border-2 border-amber-200 bg-[#fffdf8] p-3.5 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                      Presets:
                    </span>
                    {tab === 'number-line' &&
                      NUMBER_LINE_PRESETS.map((p) => {
                        const active = p.num === numA && p.den === denA && p.maxWhole === maxWhole;
                        return (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              syncNumberLine(p.num, p.den, p.maxWhole);
                            }}
                            className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                              active
                                ? 'border-amber-700 bg-amber-700 text-white'
                                : 'border-amber-200 bg-white text-amber-950 hover:border-amber-400'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    {tab === 'equivalence' &&
                      EQUIV_PRESETS.map((p) => {
                        const active =
                          p.numA === numA && p.denA === denA && p.numB === numB && p.denB === denB;
                        return (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              syncEquivalence(p.numA, p.denA, p.numB, p.denB, p.maxWhole);
                            }}
                            className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                              active
                                ? 'border-amber-700 bg-amber-700 text-white'
                                : 'border-amber-200 bg-white text-amber-950 hover:border-amber-400'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    {tab === 'compare' &&
                      COMPARE_PRESETS.map((p) => {
                        const active =
                          p.a.num === numA &&
                          p.a.den === denA &&
                          p.b.num === numB &&
                          p.b.den === denB;
                        return (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              syncCompare(p.a.num, p.a.den, p.b.num, p.b.den);
                            }}
                            className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                              active
                                ? 'border-amber-700 bg-amber-700 text-white'
                                : 'border-amber-200 bg-white text-amber-950 hover:border-amber-400'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                  </div>

                  {/* Speed selector */}
                  <div className="flex items-center gap-1 rounded-xl border border-amber-200 bg-white p-1">
                    <span className="px-1.5 text-[10px] font-black uppercase text-[var(--ink-soft)]">
                      Speed
                    </span>
                    {(['slow', 'normal', 'fast'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={speed === s}
                        onClick={() => setSpeed(s)}
                        className={`min-h-[44px] rounded-lg px-2.5 py-1 text-[11px] font-extrabold capitalize transition ${
                          speed === s
                            ? 'bg-amber-700 text-white'
                            : 'text-[var(--ink-muted)] hover:bg-amber-50'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Loader for Number Line */}
                {tab === 'number-line' && (
                  <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-warm)] bg-white p-2.5">
                    <span className="text-xs font-extrabold text-[var(--ink-muted)]">
                      Custom Point:
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={customNum}
                      onChange={(e) => {
                        setCustomNum(e.target.value.replace(/[^\d]/g, ''));
                        setCustomError(null);
                      }}
                      aria-label="Custom numerator"
                      className="tabular-nums h-11 w-16 rounded-lg border border-amber-300 px-2 text-center text-sm font-black text-[var(--ink)]"
                    />
                    <span className="font-black text-[var(--ink-soft)]">/</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={customDen}
                      onChange={(e) => {
                        setCustomDen(e.target.value.replace(/[^\d]/g, ''));
                        setCustomError(null);
                      }}
                      aria-label="Custom denominator"
                      className="tabular-nums h-11 w-16 rounded-lg border border-amber-300 px-2 text-center text-sm font-black text-[var(--ink)]"
                    />
                    <span className="text-xs font-bold text-[var(--ink-soft)]">on 0–</span>
                    <div className="flex gap-1">
                      {([1, 2, 3] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setCustomMaxWhole(w)}
                          className={`tabular-nums min-h-[44px] min-w-[44px] rounded-lg border px-2.5 py-1 text-xs font-black ${
                            customMaxWhole === w
                              ? 'border-amber-700 bg-amber-700 text-white'
                              : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)]'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={applyCustomNumberLine}
                      className="min-h-[44px] rounded-lg bg-amber-700 px-3.5 py-1 text-xs font-black text-white hover:bg-amber-800"
                    >
                      Load
                    </button>
                    {customError && (
                      <span role="alert" className="w-full text-xs font-bold text-rose-700">
                        {customError}
                      </span>
                    )}
                  </div>
                )}

                {/* Playback controls */}
                <div className="mb-3 flex flex-wrap items-center gap-2">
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
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-extrabold text-amber-950 transition hover:bg-amber-50 disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Prev Step</span>
                  </button>
                  <button
                    type="button"
                    disabled={demoStep >= demoSteps.length - 1}
                    onClick={() => {
                      setAutoPlay(false);
                      if (demoStep < demoSteps.length - 1) {
                        const next = Math.min(demoSteps.length - 1, demoStep + 1);
                        setDemoStep(next);
                        playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-amber-700 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-amber-800 disabled:opacity-40"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-pressed={autoPlay}
                    onClick={() => {
                      playSound('click');
                      if (demoStep >= demoSteps.length - 1) setDemoStep(0);
                      setAutoPlay((p) => !p);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-100 px-3.5 py-2 text-xs font-black text-amber-950 transition hover:bg-amber-200"
                  >
                    {autoPlay ? (
                      <>
                        <Pause className="h-4 w-4" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" aria-hidden="true" />
                        <span>Auto-Play</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setAutoPlay(false);
                      setDemoStep(0);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold text-[var(--ink)]">
                      Step {demoStep + 1} / {demoSteps.length}
                    </span>
                    <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">
                      Keys: ← →
                    </span>
                  </div>
                </div>

                {/* Narration Banner */}
                {currentDemoStep && (
                  <div className="flex items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-white p-3.5">
                    <div>
                      <div className="text-xs font-black uppercase tracking-wide text-amber-900">
                        Step {currentDemoStep.stepNumber}: {currentDemoStep.title}
                      </div>
                      <p className="mt-0.5 text-sm font-semibold text-[var(--ink)]">
                        {currentDemoStep.narration}
                      </p>
                    </div>
                    <SpeakButton text={`${currentDemoStep.title}. ${currentDemoStep.narration}`} />
                  </div>
                )}
              </div>
            )}

            {/* TAB 1: NUMBER LINE (0-3) */}
            {tab === 'number-line' && (
              <div className="space-y-4">
                {mode === 'explore' && (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                    <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                          Number Line Range &amp; Unit Parts
                        </span>
                        <div className="flex items-center gap-1">
                          {([1, 2, 3] as const).map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                syncNumberLine(Math.min(numA, w * (denA === 1 ? 4 : denA)), denA === 1 ? 4 : denA, w);
                              }}
                              className={`tabular-nums min-h-[44px] rounded-xl border px-3 py-1 text-xs font-black transition ${
                                maxWhole === w
                                  ? 'border-amber-700 bg-amber-700 text-white'
                                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-amber-400'
                              }`}
                            >
                              0–{w}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mb-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--ink-soft)]">
                          Denominator (equal spaces per whole):
                        </span>
                        {G3_DENOMINATORS.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              syncNumberLine(Math.min(numA, maxWhole * d), d, maxWhole);
                            }}
                            className={`tabular-nums min-h-[44px] min-w-[44px] rounded-xl border px-3 py-1 text-sm font-black transition ${
                              denA === d
                                ? 'border-amber-700 bg-amber-700 text-white'
                                : 'border-amber-200 bg-white text-amber-950 hover:border-amber-400'
                            }`}
                          >
                            /{d}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[var(--ink-soft)]">
                          Numerator (1/{nlModel.den} jumps from 0):
                        </span>
                        <button
                          type="button"
                          disabled={numA <= 0}
                          onClick={() => {
                            playSound('step');
                            syncNumberLine(numA - 1, nlModel.den, maxWhole);
                          }}
                          aria-label="Decrease numerator"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-amber-300 bg-white text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-lg font-black text-amber-950">
                          {nlModel.num}/{nlModel.den}
                        </span>
                        <button
                          type="button"
                          disabled={numA >= nlModel.totalIntervals}
                          onClick={() => {
                            playSound('step');
                            syncNumberLine(numA + 1, nlModel.den, maxWhole);
                          }}
                          aria-label="Increase numerator"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-amber-300 bg-white text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-amber-200 bg-white p-3.5">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                          Unit-Fraction Meaning
                        </span>
                        <SpeakButton
                          text={`${nlModel.num}/${nlModel.den} equals ${nlModel.num} ${nlModel.num === 1 ? 'jump' : 'jumps'} of 1/${nlModel.den}.`}
                        />
                      </div>
                      <p className="tabular-nums text-base font-black text-[var(--ink)]">
                        {nlModel.num}/{nlModel.den} = {nlModel.num} jump{nlModel.num === 1 ? '' : 's'} of{' '}
                        <span className="text-indigo-700">1/{nlModel.den}</span>
                      </p>
                      <p className="tabular-nums mt-1 text-xs font-bold text-[var(--ink-soft)]">
                        {nlModel.num === 0
                          ? '0 jumps from 0 stays at 0.'
                          : nlModel.num <= 6
                            ? `${Array.from({ length: nlModel.num }, () => `1/${nlModel.den}`).join(' + ')} = ${nlModel.num}/${nlModel.den}`
                            : `${nlModel.num} × (1/${nlModel.den}) = ${nlModel.num}/${nlModel.den}`}
                      </p>
                      {nlModel.wholeValue !== null && (
                        <div className="role-emerald mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-black">
                          Whole Number Match: {nlModel.num}/{nlModel.den} = {nlModel.wholeValue}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {mode !== 'guided' ? (
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                        0–{maxWhole} Number Line (1/{nlModel.den} intervals)
                      </span>
                      {mode === 'explore' && (
                        <span className="text-xs font-semibold text-amber-900">
                          Tap any tick mark to plot a fraction
                        </span>
                      )}
                    </div>
                    <FractionNumberLineSvg
                      num={nlModel.num}
                      den={nlModel.den}
                      maxWhole={maxWhole}
                      jumpCount={mode === 'demo' ? currentDemoStep?.jumpCount : nlModel.num}
                      showPoint={mode === 'demo' ? currentDemoStep?.showPoint !== false : true}
                      onSelectTick={
                        mode === 'explore'
                          ? (tick) => {
                              playSound('step');
                              syncNumberLine(tick, nlModel.den, maxWhole);
                            }
                          : undefined
                      }
                    />
                  </div>
                ) : (
                  /* GUIDED NUMBER LINE */
                  <div className="rounded-2xl border-2 border-amber-200 bg-[#fffdf8] p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="role-amber rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                        Guided Builder · 0–{activeGuidedNl.maxWhole} Number Line
                      </span>
                      <SpeakButton
                        text={
                          !guidedStep1Done
                            ? 'Step 1: Count the equal spaces between 0 and 1.'
                            : `Step 2: Enter the fraction marked on the 0 to ${activeGuidedNl.maxWhole} number line.`
                        }
                      />
                    </div>

                    <div className="mb-4 rounded-2xl border border-[var(--border-warm)] bg-white p-2.5">
                      <FractionNumberLineSvg
                        num={activeGuidedNl.num}
                        den={activeGuidedNl.den}
                        maxWhole={activeGuidedNl.maxWhole}
                        jumpCount={guidedNlSolved ? activeGuidedNl.num : 0}
                        showPoint
                        hidePointLabel={!guidedNlSolved}
                      />
                    </div>

                    {/* Step 1: Count equal spaces */}
                    <div className="mb-3 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5">
                      <div className="mb-2 text-sm font-black text-[var(--ink)]">
                        Step 1: How many equal spaces make 1 whole (between 0 and 1)?
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={guidedStep1Input}
                          disabled={guidedStep1Done}
                          onFocus={() => setActiveField('step1')}
                          onChange={(e) => setGuidedStep1Input(e.target.value.replace(/[^\d]/g, ''))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCheckGuidedNlStep1();
                          }}
                          placeholder="?"
                          aria-label="Equal spaces per whole"
                          className={`tabular-nums h-12 w-24 rounded-xl border-2 px-3 text-center text-lg font-black ${
                            guidedStep1Done
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                              : activeField === 'step1'
                                ? 'border-amber-700 bg-white ring-2 ring-amber-200'
                                : 'border-dashed border-emerald-400/80 bg-white'
                          }`}
                        />
                        {!guidedStep1Done && (
                          <button
                            type="button"
                            onClick={handleCheckGuidedNlStep1}
                            className="min-h-[44px] rounded-xl bg-amber-700 px-4 py-2 text-sm font-black text-white hover:bg-amber-800"
                          >
                            Check Step 1
                          </button>
                        )}
                      </div>
                      {guidedStep1Feedback && (
                        <div
                          role="status"
                          aria-live="polite"
                          className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs font-bold ${
                            guidedStep1Feedback.ok ? 'role-emerald' : 'role-rose'
                          }`}
                        >
                          <span>{guidedStep1Feedback.message}</span>
                          <SpeakButton text={guidedStep1Feedback.message} />
                        </div>
                      )}
                    </div>

                    {/* Step 2: Enter full fraction */}
                    <div className="mb-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5">
                      <div className="mb-2 text-sm font-black text-[var(--ink)]">
                        Step 2: Count jumps from 0 to name the marked fraction (? / ?):
                      </div>
                      <div className="flex flex-wrap items-end gap-3">
                        {renderNumDenInputs(
                          guidedNumInput,
                          setGuidedNumInput,
                          guidedDenInput,
                          setGuidedDenInput,
                          guidedNlSolved,
                          handleCheckGuidedNlStep2
                        )}
                        <button
                          type="button"
                          disabled={guidedNlSolved}
                          onClick={handleCheckGuidedNlStep2}
                          className="min-h-[48px] rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-amber-800 disabled:opacity-45"
                        >
                          Check
                        </button>
                        <button
                          type="button"
                          disabled={guidedNlSolved}
                          onClick={handleShowGuidedNlStep}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-extrabold text-amber-950 hover:bg-amber-100 disabled:opacity-45"
                        >
                          <Lightbulb className="h-4 w-4" aria-hidden="true" />
                          <span>Show Step</span>
                        </button>
                      </div>
                      {!guidedNlSolved && (
                        <div className="mt-2 flex items-center gap-2 text-xs font-bold text-[var(--ink-soft)]">
                          <span>Target preview:</span>
                          <span className="tabular-nums rounded-lg border-2 border-dashed border-emerald-400/80 bg-emerald-50/40 px-2.5 py-0.5 text-emerald-900">
                            {guidedNumInput || '?'} / {guidedDenInput || '?'}
                          </span>
                        </div>
                      )}
                      {guidedNlFeedback && (
                        <div
                          role="status"
                          aria-live="polite"
                          className={`mt-3 flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-sm font-bold ${
                            guidedNlFeedback.ok ? 'role-emerald' : 'role-rose'
                          }`}
                        >
                          <span>{guidedNlFeedback.message}</span>
                          <SpeakButton text={guidedNlFeedback.message} />
                        </div>
                      )}
                    </div>

                    {guidedNlSolved && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGuidedNlIdx((i) => i + 1);
                          resetGuidedStates();
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-black text-white hover:bg-amber-800"
                      >
                        <span>Next Problem</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: EQUIVALENCE & WHOLES */}
            {tab === 'equivalence' && (
              <div className="space-y-4">
                {mode === 'explore' && (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                    <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                          Wholes Shown (0–{maxWhole})
                        </span>
                        <div className="flex gap-1">
                          {([1, 2, 3] as const).map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                syncEquivalence(numA, denA, numB, denB, w);
                              }}
                              className={`tabular-nums min-h-[44px] rounded-xl border px-3 py-1 text-xs font-black ${
                                maxWhole === w
                                  ? 'border-amber-700 bg-amber-700 text-white'
                                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                              }`}
                            >
                              0–{w}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-950">
                          <span>Top Strip ({numA}/{denA}):</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={numA <= 0}
                              onClick={() => {
                                playSound('step');
                                syncEquivalence(numA - 1, denA, numB, denB, maxWhole);
                              }}
                              aria-label="Decrease top numerator"
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={numA >= maxWhole * denA}
                              onClick={() => {
                                playSound('step');
                                syncEquivalence(numA + 1, denA, numB, denB, maxWhole);
                              }}
                              aria-label="Increase top numerator"
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {G3_EQUIV_DENOMINATORS.map((d) => (
                            <button
                              key={`top-d-${d}`}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                syncEquivalence(Math.min(numA, maxWhole * d), d, numB, denB, maxWhole);
                              }}
                              className={`tabular-nums min-h-[44px] min-w-[44px] rounded-xl border px-2.5 py-1 text-xs font-black ${
                                denA === d
                                  ? 'border-amber-700 bg-amber-700 text-white'
                                  : 'border-amber-200 bg-white text-amber-950'
                              }`}
                            >
                              /{d}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-900">
                          <span>Bottom Strip ({numB}/{denB}):</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={numB <= 0}
                              onClick={() => {
                                playSound('step');
                                syncEquivalence(numA, denA, numB - 1, denB, maxWhole);
                              }}
                              aria-label="Decrease bottom numerator"
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-emerald-300 bg-white text-emerald-950 hover:bg-emerald-50 disabled:opacity-40"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={numB >= maxWhole * denB}
                              onClick={() => {
                                playSound('step');
                                syncEquivalence(numA, denA, numB + 1, denB, maxWhole);
                              }}
                              aria-label="Increase bottom numerator"
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-emerald-300 bg-white text-emerald-950 hover:bg-emerald-50 disabled:opacity-40"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {G3_EQUIV_DENOMINATORS.map((d) => (
                            <button
                              key={`bot-d-${d}`}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                syncEquivalence(numA, denA, Math.min(numB, maxWhole * d), d, maxWhole);
                              }}
                              className={`tabular-nums min-h-[44px] min-w-[44px] rounded-xl border px-2.5 py-1 text-xs font-black ${
                                denB === d
                                  ? 'border-emerald-700 bg-emerald-700 text-white'
                                  : 'border-emerald-200 bg-white text-emerald-950'
                              }`}
                            >
                              /{d}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[11px] font-black uppercase text-[var(--ink-soft)]">
                          Quick Wholes:
                        </span>
                        {[
                          { label: '1 = 4/4', nA: 1, dA: 1, nB: 4, dB: 4, w: 1 as G3MaxWhole },
                          { label: '2 = 4/2', nA: 2, dA: 1, nB: 4, dB: 2, w: 2 as G3MaxWhole },
                          { label: '3 = 6/2', nA: 3, dA: 1, nB: 6, dB: 2, w: 3 as G3MaxWhole },
                        ].map((q) => (
                          <button
                            key={q.label}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              syncEquivalence(q.nA, q.dA, q.nB, q.dB, q.w);
                            }}
                            className="tabular-nums min-h-[44px] rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-900 hover:bg-emerald-100"
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-amber-200 bg-white p-3.5">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                          Alignment Check
                        </span>
                        <SpeakButton
                          text={`${numA}/${denA} and ${numB}/${denB} are ${isEquivalentNow ? 'equivalent' : 'not equivalent'}.`}
                        />
                      </div>
                      <div
                        className={`tabular-nums mt-1 rounded-2xl border-2 p-3 text-base font-black ${
                          isEquivalentNow ? 'role-emerald' : 'role-slate'
                        }`}
                      >
                        {isEquivalentNow
                          ? `Equivalent! ${numA}/${denA} = ${numB}/${denB}`
                          : `Not equal yet: ${numA}/${denA} ≠ ${numB}/${denB}`}
                      </div>
                      <p className="mt-2 text-xs font-semibold text-[var(--ink-soft)]">
                        Click pieces on either strip to shade or unshade and watch the vertical dashed alignment guide.
                      </p>
                    </div>
                  </div>
                )}

                {mode !== 'guided' ? (
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                    <FractionStripCompareSvg
                      top={{ num: numA, den: denA }}
                      bottom={{ num: numB, den: denB }}
                      maxWhole={maxWhole}
                      bottomTone="emerald"
                      showBottom={mode === 'demo' ? currentDemoStep?.showBottomStrip !== false : true}
                      showAlignmentLine={mode === 'demo' ? currentDemoStep?.showAlignmentLine !== false : true}
                      onTopPartClick={
                        mode === 'explore'
                          ? (idx) => {
                              playSound('click');
                              const next = idx + 1 === numA ? idx : idx + 1;
                              syncEquivalence(next, denA, numB, denB, maxWhole);
                            }
                          : undefined
                      }
                      onBottomPartClick={
                        mode === 'explore'
                          ? (idx) => {
                              playSound('click');
                              const next = idx + 1 === numB ? idx : idx + 1;
                              syncEquivalence(numA, denA, next, denB, maxWhole);
                            }
                          : undefined
                      }
                    />
                  </div>
                ) : (
                  /* GUIDED EQUIVALENCE */
                  <div className="rounded-2xl border-2 border-amber-200 bg-[#fffdf8] p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="role-amber rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                        Guided Builder · Equivalence &amp; Wholes
                      </span>
                      <SpeakButton
                        text={`Build an equivalent fraction for ${activeGuidedEq.numA}/${activeGuidedEq.denA} using ${activeGuidedEq.denB} parts per whole.`}
                      />
                    </div>

                    <h3 className="tabular-nums mb-3 text-lg font-black text-[var(--ink)]">
                      Click the bottom strip or type the numerator:{' '}
                      {activeGuidedEq.denA === 1
                        ? `${activeGuidedEq.numA} (${activeGuidedEq.numA}/1)`
                        : `${activeGuidedEq.numA}/${activeGuidedEq.denA}`}{' '}
                      = ? / {activeGuidedEq.denB}
                    </h3>

                    <div className="mb-4 rounded-2xl border border-[var(--border-warm)] bg-white p-2.5">
                      <FractionStripCompareSvg
                        top={{ num: activeGuidedEq.numA, den: activeGuidedEq.denA }}
                        bottom={{ num: guidedEqShaded, den: activeGuidedEq.denB }}
                        maxWhole={activeGuidedEq.maxWhole}
                        topLabel={
                          activeGuidedEq.denA === 1
                            ? `${activeGuidedEq.numA} (${activeGuidedEq.numA}/1)`
                            : `${activeGuidedEq.numA}/${activeGuidedEq.denA}`
                        }
                        bottomLabel={`${guidedEqShaded}/${activeGuidedEq.denB}`}
                        bottomTone="emerald"
                        showAlignmentLine={guidedEqHintShown || guidedEqSolved}
                        onBottomPartClick={
                          !guidedEqSolved
                            ? (idx) => {
                                playSound('click');
                                const next = idx + 1 === guidedEqShaded ? idx : idx + 1;
                                setGuidedEqShaded(next);
                                setGuidedEqNumInput(String(next));
                                setGuidedEqDenInput(String(activeGuidedEq.denB));
                              }
                            : undefined
                        }
                      />
                    </div>

                    <div className="mb-3 flex flex-wrap items-end gap-3">
                      {renderNumDenInputs(
                        guidedEqNumInput,
                        (v) => {
                          setGuidedEqNumInput(v);
                          const parsed = Number.parseInt(v, 10);
                          if (Number.isInteger(parsed) && parsed >= 0) {
                            setGuidedEqShaded(
                              Math.min(activeGuidedEq.maxWhole * activeGuidedEq.denB, parsed)
                            );
                          }
                        },
                        guidedEqDenInput,
                        setGuidedEqDenInput,
                        guidedEqSolved,
                        handleCheckGuidedEq,
                        true
                      )}
                      <button
                        type="button"
                        disabled={guidedEqSolved}
                        onClick={handleCheckGuidedEq}
                        className="min-h-[48px] rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-amber-800 disabled:opacity-45"
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        disabled={guidedEqSolved}
                        onClick={handleShowGuidedEqStep}
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-extrabold text-amber-950 hover:bg-amber-100 disabled:opacity-45"
                      >
                        <Lightbulb className="h-4 w-4" aria-hidden="true" />
                        <span>Show Step</span>
                      </button>
                    </div>

                    {guidedEqHintShown && !guidedEqSolved && (
                      <div className="role-indigo mb-3 flex items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold">
                        <span>
                          Step tip: Look at the vertical dashed guide! Shade bottom pieces until the emerald bar ends right under the dashed line.
                        </span>
                        <SpeakButton text="Step tip: Look at the vertical dashed guide! Shade bottom pieces until the emerald bar ends right under the dashed line." />
                      </div>
                    )}

                    {guidedEqFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`mb-3 flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-sm font-bold ${
                          guidedEqFeedback.ok ? 'role-emerald' : 'role-rose'
                        }`}
                      >
                        <span>{guidedEqFeedback.message}</span>
                        <SpeakButton text={guidedEqFeedback.message} />
                      </div>
                    )}

                    {guidedEqSolved && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const nextIdx = (guidedEqIdx + 1) % GUIDED_EQUIV_POOL.length;
                          setGuidedEqIdx(nextIdx);
                          resetGuidedStates();
                          setGuidedEqDenInput(String(GUIDED_EQUIV_POOL[nextIdx].denB));
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-black text-white hover:bg-amber-800"
                      >
                        <span>Next Problem</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: COMPARE FRACTIONS */}
            {tab === 'compare' && (
              <div className="space-y-4">
                {mode === 'explore' && (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                    <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                          Strip A ({numA}/{denA === 1 ? 4 : denA}):
                        </span>
                        <button
                          type="button"
                          disabled={numA <= 0}
                          onClick={() => {
                            playSound('step');
                            syncCompare(numA - 1, denA === 1 ? 4 : denA, numB, denB === 1 ? 8 : denB);
                          }}
                          aria-label="Decrease Strip A numerator"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={numA >= (denA === 1 ? 4 : denA)}
                          onClick={() => {
                            playSound('step');
                            syncCompare(numA + 1, denA === 1 ? 4 : denA, numB, denB === 1 ? 8 : denB);
                          }}
                          aria-label="Increase Strip A numerator"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        {G3_DENOMINATORS.map((d) => (
                          <button
                            key={`cmp-da-${d}`}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              syncCompare(Math.min(numA, d), d, numB, denB === 1 ? 8 : denB);
                            }}
                            className={`tabular-nums min-h-[44px] min-w-[44px] rounded-xl border px-2.5 py-1 text-xs font-black ${
                              denA === d
                                ? 'border-amber-700 bg-amber-700 text-white'
                                : 'border-amber-200 bg-white text-amber-950'
                            }`}
                          >
                            /{d}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                          Strip B ({numB}/{denB === 1 ? 8 : denB}):
                        </span>
                        <button
                          type="button"
                          disabled={numB <= 0}
                          onClick={() => {
                            playSound('step');
                            syncCompare(numA, denA === 1 ? 4 : denA, numB - 1, denB === 1 ? 8 : denB);
                          }}
                          aria-label="Decrease Strip B numerator"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-emerald-300 bg-white text-emerald-950 hover:bg-emerald-50 disabled:opacity-40"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={numB >= (denB === 1 ? 8 : denB)}
                          onClick={() => {
                            playSound('step');
                            syncCompare(numA, denA === 1 ? 4 : denA, numB + 1, denB === 1 ? 8 : denB);
                          }}
                          aria-label="Increase Strip B numerator"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-emerald-300 bg-white text-emerald-950 hover:bg-emerald-50 disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        {G3_DENOMINATORS.map((d) => (
                          <button
                            key={`cmp-db-${d}`}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              syncCompare(numA, denA === 1 ? 4 : denA, Math.min(numB, d), d);
                            }}
                            className={`tabular-nums min-h-[44px] min-w-[44px] rounded-xl border px-2.5 py-1 text-xs font-black ${
                              denB === d
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-emerald-200 bg-white text-emerald-950'
                            }`}
                          >
                            /{d}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {COMPARE_PRESETS.slice(0, 4).map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              syncCompare(p.a.num, p.a.den, p.b.num, p.b.den);
                            }}
                            className="tabular-nums min-h-[44px] rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-bold text-amber-950 hover:bg-amber-50"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-amber-200 bg-white p-3.5">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                          Comparison Statement
                        </span>
                        <SpeakButton text={cmpSummary.explanation} />
                      </div>
                      <div className="role-emerald tabular-nums mt-1 inline-flex rounded-xl border px-4 py-1.5 text-xl font-black">
                        {numA}/{denA === 1 ? 4 : denA} {cmpSummary.symbol} {numB}/{denB === 1 ? 8 : denB}
                      </div>
                      <p className="mt-2 text-xs font-semibold text-[var(--ink-soft)]">
                        {cmpSummary.explanation}
                      </p>
                    </div>
                  </div>
                )}

                {mode !== 'guided' ? (
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                    <FractionStripCompareSvg
                      top={{ num: numA, den: denA === 1 ? 4 : denA }}
                      bottom={{ num: numB, den: denB === 1 ? 8 : denB }}
                      maxWhole={1}
                      bottomTone="emerald"
                      showBottom={mode === 'demo' ? currentDemoStep?.showBottomStrip !== false : true}
                      showAlignmentLine={mode === 'demo' ? currentDemoStep?.showAlignmentLine !== false : true}
                      onTopPartClick={
                        mode === 'explore'
                          ? (idx) => {
                              playSound('click');
                              const next = idx + 1 === numA ? idx : idx + 1;
                              syncCompare(next, denA === 1 ? 4 : denA, numB, denB === 1 ? 8 : denB);
                            }
                          : undefined
                      }
                      onBottomPartClick={
                        mode === 'explore'
                          ? (idx) => {
                              playSound('click');
                              const next = idx + 1 === numB ? idx : idx + 1;
                              syncCompare(numA, denA === 1 ? 4 : denA, next, denB === 1 ? 8 : denB);
                            }
                          : undefined
                      }
                    />
                  </div>
                ) : (
                  /* GUIDED COMPARE */
                  <div className="rounded-2xl border-2 border-amber-200 bg-[#fffdf8] p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="role-amber rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                        Guided Builder · Compare Two Fractions
                      </span>
                      <SpeakButton
                        text={`Compare ${activeGuidedCmp.numA}/${activeGuidedCmp.denA} and ${activeGuidedCmp.numB}/${activeGuidedCmp.denB}.`}
                      />
                    </div>

                    <div className="tabular-nums mb-4 flex flex-wrap items-center gap-3 text-2xl font-black text-[var(--ink)]">
                      <span className="role-amber rounded-xl border px-3.5 py-1.5">
                        {activeGuidedCmp.numA}/{activeGuidedCmp.denA}
                      </span>
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-dashed border-emerald-400/80 bg-white text-emerald-800">
                        {guidedCmpFeedback?.ok ? guidedCmpGuess : '?'}
                      </span>
                      <span className="role-slate rounded-xl border px-3.5 py-1.5">
                        {activeGuidedCmp.numB}/{activeGuidedCmp.denB}
                      </span>
                    </div>

                    <div className="mb-4 grid grid-cols-3 gap-2.5 sm:max-w-md">
                      {(['<', '=', '>'] as const).map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          disabled={Boolean(guidedCmpFeedback?.ok)}
                          onClick={() => handleGuidedCmpChoice(sym)}
                          aria-label={sym === '<' ? 'Less than' : sym === '=' ? 'Equal to' : 'Greater than'}
                          className={`min-h-[50px] rounded-2xl border-2 px-4 py-2.5 text-xl font-black transition ${
                            guidedCmpGuess === sym
                              ? guidedCmpFeedback?.ok
                                ? 'border-emerald-600 bg-emerald-100 text-emerald-950'
                                : 'border-rose-500 bg-rose-100 text-rose-950'
                              : 'border-amber-300 bg-white text-amber-950 hover:bg-amber-50'
                          }`}
                        >
                          {sym}
                        </button>
                      ))}
                    </div>

                    {!guidedCmpRevealStrips && !guidedCmpFeedback?.ok && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGuidedCmpRevealStrips(true);
                        }}
                        className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-extrabold text-amber-950 hover:bg-amber-100"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>Show Step (Compare Strips)</span>
                      </button>
                    )}

                    {(guidedCmpRevealStrips || guidedCmpFeedback?.ok) && (
                      <div className="mb-4 rounded-2xl border border-[var(--border-warm)] bg-white p-2.5">
                        <FractionStripCompareSvg
                          top={{ num: activeGuidedCmp.numA, den: activeGuidedCmp.denA }}
                          bottom={{ num: activeGuidedCmp.numB, den: activeGuidedCmp.denB }}
                          maxWhole={1}
                          bottomTone="emerald"
                        />
                      </div>
                    )}

                    {guidedCmpFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`mb-3 flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-sm font-bold ${
                          guidedCmpFeedback.ok ? 'role-emerald' : 'role-rose'
                        }`}
                      >
                        <span>{guidedCmpFeedback.message}</span>
                        <SpeakButton text={guidedCmpFeedback.message} />
                      </div>
                    )}

                    {guidedCmpFeedback?.ok && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGuidedCmpIdx((i) => i + 1);
                          resetGuidedStates();
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-black text-white hover:bg-amber-800"
                      >
                        <span>Next Problem</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
