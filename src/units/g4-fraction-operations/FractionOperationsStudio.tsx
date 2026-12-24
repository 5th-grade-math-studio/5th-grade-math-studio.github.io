import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Layers,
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
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import {
  ADD_SUB_PRESETS,
  checkFractionOpsAttempt,
  generateG4Unit3SprintProblem,
  getG4Unit3SprintKey,
  LIKE_DENOMS,
  MIXED_PRESETS,
  solveAddSub,
  solveMixed,
  solveWholeTimes,
  validateAddSubProblem,
  validateMixedProblem,
  WHOLE_TIMES_PRESETS,
  type FracOp,
  type G4Unit3SprintProblem,
  type G4Unit3Tab,
  type MixedFrac,
} from '../../math/g4FractionOperations.ts';
import {
  AddSubBarsSvg,
  MixedBarsSvg,
  WholeTimesBarsSvg,
} from './components/FractionBarsOpsSvg.tsx';
import { buildG4FractionOperationsWorksheet } from './worksheet.ts';

interface FractionOperationsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: '1st Value', swatchClass: 'role-slate' },
  { label: '2nd Value', swatchClass: 'role-amber' },
  { label: 'Result', swatchClass: 'role-emerald' },
  { label: 'Subtracted', swatchClass: 'role-rose' },
  { label: 'Borrow / Groups', swatchClass: 'role-indigo' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2600,
  normal: 1700,
  fast: 950,
};

type ActiveField = 'step1' | 'whole' | 'num' | 'den';

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G4Unit3Tab {
  if (raw === 'add-sub' || raw === 'mixed' || raw === 'whole-times') return raw;
  return 'add-sub';
}

function parseOp(raw?: string): FracOp {
  return raw === 'sub' ? 'sub' : 'add';
}

function parseDenom(raw?: string, fallback = 5): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return (LIKE_DENOMS as readonly number[]).includes(n) ? n : fallback;
}

function parseClampedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

function fmtMixedLabel(m: MixedFrac): string {
  if (m.whole > 0 && m.num > 0) return `${m.whole} ${m.num}/${m.den}`;
  if (m.whole > 0) return String(m.whole);
  return `${m.num}/${m.den}`;
}

export function FractionOperationsStudio({ params, updateParams }: FractionOperationsStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG4FractionOperationsWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G4Unit3Tab>(() => parseTab(params.tab));

  // Shared parameters initialized safely from URL hash
  const initialDen = parseDenom(params.d, 5);
  const initialOp = parseOp(params.op);

  // Tab 1 (add-sub) state
  const [asOp, setAsOp] = useState<FracOp>(initialOp);
  const [asDen, setAsDen] = useState<number>(initialDen);
  const [asA, setAsA] = useState<number>(() => {
    const fallback = initialOp === 'sub' ? Math.min(4, initialDen) : 2;
    const rawA = parseClampedInt(params.n1, fallback, 0, initialDen * 2);
    return rawA;
  });
  const [asB, setAsB] = useState<number>(() => {
    const rawB = parseClampedInt(params.n2, 1, 0, initialDen * 2);
    return initialOp === 'sub' ? Math.min(rawB, parseClampedInt(params.n1, 4, 0, initialDen * 2)) : rawB;
  });

  // Tab 2 (mixed) state
  const [mxOp, setMxOp] = useState<FracOp>(initialOp);
  const [mxDen, setMxDen] = useState<number>(() => parseDenom(params.d, 5));
  const [mxA, setMxA] = useState<MixedFrac>(() => {
    const d = parseDenom(params.d, 5);
    const w1 = parseClampedInt(params.w1, initialOp === 'sub' ? 3 : 1, 1, 5);
    const n1 = parseClampedInt(params.n1, initialOp === 'sub' ? 1 : 3, 0, d - 1);
    return { whole: w1, num: n1, den: d };
  });
  const [mxB, setMxB] = useState<MixedFrac>(() => {
    const d = parseDenom(params.d, 5);
    const w2 = parseClampedInt(params.w2, 1, 0, 5);
    const n2 = parseClampedInt(params.n2, initialOp === 'sub' ? 3 : 4, 0, d - 1);
    const candidate = { whole: w2, num: n2 === 0 && w2 === 0 ? 1 : n2, den: d };
    const candidateA = {
      whole: parseClampedInt(params.w1, initialOp === 'sub' ? 3 : 1, 1, 5),
      num: parseClampedInt(params.n1, initialOp === 'sub' ? 1 : 3, 0, d - 1),
      den: d,
    };
    if (initialOp === 'sub' && !validateMixedProblem('sub', candidateA, candidate).valid) {
      return { whole: 1, num: Math.min(3, d - 1), den: d };
    }
    return candidate;
  });

  // Tab 3 (whole-times) state
  const [wtK, setWtK] = useState<number>(() => parseClampedInt(params.k, 3, 2, 6));
  const [wtDen, setWtDen] = useState<number>(() => parseDenom(params.d, 5));
  const [wtNum, setWtNum] = useState<number>(() => {
    const d = parseDenom(params.d, 5);
    return parseClampedInt(params.n1, 2, 1, d - 1);
  });

  // Demo state
  const [demoStep, setDemoStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');

  // Guided Builder state
  const [guidedStep1Input, setGuidedStep1Input] = useState('');
  const [guidedStep1Done, setGuidedStep1Done] = useState(false);
  const [guidedStep1Feedback, setGuidedStep1Feedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedWhole, setGuidedWhole] = useState('');
  const [guidedNum, setGuidedNum] = useState('');
  const [guidedDen, setGuidedDen] = useState('');
  const [guidedSolved, setGuidedSolved] = useState(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedPresetIdx, setGuidedPresetIdx] = useState(0);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintFilter, setSprintFilter] = useState<G4Unit3Tab | 'all'>('all');
  const [sprintProblem, setSprintProblem] = useState<G4Unit3SprintProblem>(() =>
    generateG4Unit3SprintProblem()
  );
  const [sprintWhole, setSprintWhole] = useState('');
  const [sprintNum, setSprintNum] = useState('');
  const [sprintDen, setSprintDen] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);

  const [activeField, setActiveField] = useState<ActiveField>('num');

  // Exact solutions
  const addSubSol = useMemo(() => {
    const safeB = asOp === 'sub' ? Math.min(asB, asA) : asB;
    return solveAddSub(asOp, asA, safeB, asDen);
  }, [asOp, asA, asB, asDen]);

  const mixedSol = useMemo(() => {
    const check = validateMixedProblem(mxOp, mxA, mxB);
    if (check.valid) return solveMixed(mxOp, mxA, mxB);
    return solveMixed('sub', { whole: 3, num: 1, den: 4 }, { whole: 1, num: 3, den: 4 });
  }, [mxOp, mxA, mxB]);

  const wholeTimesSol = useMemo(() => {
    const safeNum = Math.max(1, Math.min(wtDen - 1, wtNum));
    return solveWholeTimes(wtK, safeNum, wtDen);
  }, [wtK, wtNum, wtDen]);

  const demoSteps = useMemo(() => {
    if (tab === 'add-sub') return addSubSol.steps;
    if (tab === 'mixed') return mixedSol.steps;
    return wholeTimesSol.steps;
  }, [tab, addSubSol, mixedSol, wholeTimesSol]);

  const currentDemoStep = demoSteps[Math.min(demoStep, demoSteps.length - 1)];

  const resetGuidedProgress = useCallback(() => {
    setGuidedStep1Input('');
    setGuidedStep1Done(false);
    setGuidedStep1Feedback(null);
    setGuidedWhole('');
    setGuidedNum('');
    setGuidedDen('');
    setGuidedSolved(false);
    setGuidedFeedback(null);
    setActiveField('step1');
  }, []);

  const applyAddSub = useCallback(
    (nextOp: FracOp, nextA: number, nextB: number, nextDen: number) => {
      const clampedDen = (LIKE_DENOMS as readonly number[]).includes(nextDen) ? nextDen : 5;
      const clampedA = Math.max(0, Math.min(clampedDen * 2, nextA));
      let clampedB = Math.max(0, Math.min(clampedDen * 2, nextB));
      if (nextOp === 'sub' && clampedB > clampedA) clampedB = clampedA;
      if (!validateAddSubProblem(nextOp, clampedA, clampedB, clampedDen).valid) return;
      setAsOp(nextOp);
      setAsDen(clampedDen);
      setAsA(clampedA);
      setAsB(clampedB);
      setDemoStep(0);
      setAutoPlay(false);
      resetGuidedProgress();
      updateParams({
        op: nextOp,
        n1: String(clampedA),
        n2: String(clampedB),
        d: String(clampedDen),
      });
    },
    [resetGuidedProgress, updateParams]
  );

  const applyMixed = useCallback(
    (nextOp: FracOp, nextA: MixedFrac, nextB: MixedFrac) => {
      const den = nextA.den;
      const safeA: MixedFrac = {
        whole: Math.max(0, Math.min(5, nextA.whole)),
        num: Math.max(0, Math.min(den - 1, nextA.num)),
        den,
      };
      if (safeA.whole === 0 && safeA.num === 0) safeA.whole = 1;
      let safeB: MixedFrac = {
        whole: Math.max(0, Math.min(5, nextB.whole)),
        num: Math.max(0, Math.min(den - 1, nextB.num)),
        den,
      };
      if (safeB.whole === 0 && safeB.num === 0) safeB.num = 1;

      if (nextOp === 'sub') {
        const totA = safeA.whole * den + safeA.num;
        const totB = safeB.whole * den + safeB.num;
        if (totB > totA) {
          safeB = {
            whole: Math.max(0, safeA.whole - 1),
            num: safeA.whole >= 1 ? Math.min(den - 1, safeA.num + 1) : safeA.num,
            den,
          };
          if (safeB.whole === 0 && safeB.num === 0) safeB = { ...safeA };
        }
      }

      if (!validateMixedProblem(nextOp, safeA, safeB).valid) return;
      setMxOp(nextOp);
      setMxDen(den);
      setMxA(safeA);
      setMxB(safeB);
      setDemoStep(0);
      setAutoPlay(false);
      resetGuidedProgress();
      updateParams({
        op: nextOp,
        w1: String(safeA.whole),
        n1: String(safeA.num),
        w2: String(safeB.whole),
        n2: String(safeB.num),
        d: String(den),
      });
    },
    [resetGuidedProgress, updateParams]
  );

  const applyWholeTimes = useCallback(
    (nextK: number, nextNum: number, nextDen: number) => {
      const clampedDen = (LIKE_DENOMS as readonly number[]).includes(nextDen) ? nextDen : 5;
      const clampedK = Math.max(2, Math.min(6, nextK));
      const clampedNum = Math.max(1, Math.min(clampedDen - 1, nextNum));
      setWtK(clampedK);
      setWtDen(clampedDen);
      setWtNum(clampedNum);
      setDemoStep(0);
      setAutoPlay(false);
      resetGuidedProgress();
      updateParams({
        k: String(clampedK),
        n1: String(clampedNum),
        d: String(clampedDen),
      });
    },
    [resetGuidedProgress, updateParams]
  );

  // Guided Step 1 target
  const guidedStep1Target = useMemo(() => {
    if (tab === 'add-sub') {
      return {
        expected: addSubSol.resultNum,
        prompt: `Keep denominator ${asDen}. What is ${asA} ${asOp === 'add' ? '+' : '−'} ${asB}?`,
        hintText: `${asA} ${asOp === 'add' ? '+' : '−'} ${asB} = ${addSubSol.resultNum} ${addSubSol.resultNum === 1 ? 'piece' : 'pieces'} of 1/${asDen}.`,
      };
    }
    if (tab === 'mixed') {
      if (mxOp === 'sub' && mixedSol.needsBorrow) {
        return {
          expected: mixedSol.aAfterBorrow.num,
          prompt: `Borrow 1 whole (${mxDen}/${mxDen}) from ${mxA.whole}. What is the new first numerator (${mxA.num} + ${mxDen})?`,
          hintText: `${mxA.num} + ${mxDen} = ${mixedSol.aAfterBorrow.num}, so ${mixedSol.aLabel} becomes ${mixedSol.aAfterBorrow.whole} ${mixedSol.aAfterBorrow.num}/${mxDen}.`,
        };
      }
      if (mxOp === 'add') {
        return {
          expected: mixedSol.rawFracSum,
          prompt: `Add the fraction numerators first: ${mxA.num} + ${mxB.num} = ?`,
          hintText: `${mxA.num}/${mxDen} + ${mxB.num}/${mxDen} = ${mixedSol.rawFracSum}/${mxDen}.`,
        };
      }
      return {
        expected: mixedSol.resultLike.num,
        prompt: `Subtract the fraction numerators: ${mxA.num} − ${mxB.num} = ?`,
        hintText: `${mxA.num}/${mxDen} − ${mxB.num}/${mxDen} = ${mixedSol.resultLike.num}/${mxDen}.`,
      };
    }
    return {
      expected: wholeTimesSol.totalNum,
      prompt: `Multiply the whole number by the numerator: ${wtK} × ${wtNum} = ?`,
      hintText: `${wtK} × ${wtNum} = ${wholeTimesSol.totalNum} ${wholeTimesSol.totalNum === 1 ? 'piece' : 'pieces'} of 1/${wtDen}.`,
    };
  }, [tab, addSubSol, asDen, asA, asOp, asB, mxOp, mixedSol, mxDen, mxA, mxB, wholeTimesSol, wtK, wtNum, wtDen]);

  const handleCheckGuidedStep1 = useCallback(() => {
    const trimmed = guidedStep1Input.trim();
    if (!/^\d+$/.test(trimmed)) {
      setGuidedStep1Feedback({ ok: false, message: 'Enter a whole number for Step 1.' });
      playSound('nudge');
      return;
    }
    const val = Number.parseInt(trimmed, 10);
    if (!Number.isSafeInteger(val)) {
      setGuidedStep1Feedback({ ok: false, message: 'Enter a whole number for Step 1.' });
      playSound('nudge');
      return;
    }
    if (val === guidedStep1Target.expected) {
      setGuidedStep1Done(true);
      setGuidedStep1Feedback({ ok: true, message: `Nice! ${guidedStep1Target.hintText}` });
      setActiveField(tab === 'mixed' ? 'whole' : 'num');
      playSound('correct');
    } else if (
      tab === 'mixed' &&
      mxOp === 'sub' &&
      mixedSol.needsBorrow &&
      mxDen !== 10 &&
      val === mxA.num + 10
    ) {
      setGuidedStep1Feedback({
        ok: false,
        message: `Watch out for the borrow-10 trap! One whole = ${mxDen}/${mxDen} (not 10), so add ${mxA.num} + ${mxDen} instead of ${mxA.num} + 10.`,
      });
      playSound('nudge');
    } else {
      const diagnosticMessage =
        tab === 'add-sub'
          ? `Count the 1/${asDen} pieces carefully: ${asOp === 'add' ? 'add' : 'subtract'} the numerators (${asA} ${asOp === 'add' ? '+' : '−'} ${asB}) while keeping piece size 1/${asDen}.`
          : tab === 'mixed'
            ? mxOp === 'sub' && mixedSol.needsBorrow
              ? `Borrow 1 whole as ${mxDen}/${mxDen} and add those ${mxDen} pieces to the existing ${mxA.num} pieces of size 1/${mxDen}.`
              : `Combine only the 1/${mxDen} numerators (${mxA.num} ${mxOp === 'add' ? '+' : '−'} ${mxB.num}) while keeping piece size 1/${mxDen}.`
            : `Count all ${wtK} copies of ${wtNum} pieces of size 1/${wtDen} by multiplying ${wtK} × ${wtNum}.`;
      setGuidedStep1Feedback({
        ok: false,
        message: diagnosticMessage,
      });
      playSound('nudge');
    }
  }, [
    guidedStep1Input,
    guidedStep1Target,
    tab,
    mxOp,
    mixedSol.needsBorrow,
    mxDen,
    mxA.num,
    mxB.num,
    asDen,
    asOp,
    asA,
    asB,
    wtK,
    wtNum,
    wtDen,
    playSound,
  ]);

  const handleShowGuidedStep = useCallback(() => {
    playSound('click');
    if (!guidedStep1Done) {
      setGuidedStep1Input(String(guidedStep1Target.expected));
      setGuidedStep1Done(true);
      setGuidedStep1Feedback({ ok: true, message: `Step 1 filled: ${guidedStep1Target.hintText}` });
      setActiveField(tab === 'mixed' ? 'whole' : 'num');
      return;
    }
    if (!guidedSolved) {
      if (tab === 'add-sub') {
        const m = addSubSol.mixedLike;
        setGuidedWhole(m.whole > 0 ? String(m.whole) : '');
        setGuidedNum(m.num > 0 ? String(m.num) : '');
        setGuidedDen(m.num > 0 ? String(m.den) : '');
      } else if (tab === 'mixed') {
        const m = mixedSol.resultLike;
        setGuidedWhole(m.whole > 0 || m.num === 0 ? String(m.whole) : '');
        setGuidedNum(m.num > 0 ? String(m.num) : '');
        setGuidedDen(m.num > 0 ? String(m.den) : '');
      } else {
        const m = wholeTimesSol.mixedLike;
        setGuidedWhole(m.whole > 0 ? String(m.whole) : '');
        setGuidedNum(m.num > 0 ? String(m.num) : '');
        setGuidedDen(m.num > 0 ? String(m.den) : '');
      }
      setGuidedSolved(true);
      const ans =
        tab === 'add-sub'
          ? addSubSol.formattedLike
          : tab === 'mixed'
            ? mixedSol.formattedLike
            : wholeTimesSol.formattedLike;
      setGuidedFeedback({ ok: true, message: `Step 2 filled! The answer is ${ans}.` });
    }
  }, [guidedStep1Done, guidedStep1Target, guidedSolved, tab, addSubSol, mixedSol, wholeTimesSol, playSound]);

  const handleCheckGuidedStep2 = useCallback(() => {
    const ctx =
      tab === 'add-sub'
        ? {
            tab: 'add-sub' as const,
            op: asOp,
            w1: 0,
            n1: asA,
            d: asDen,
            w2: 0,
            n2: asB,
            expected: addSubSol.improperResult,
          }
        : tab === 'mixed'
          ? {
              tab: 'mixed' as const,
              op: mxOp,
              w1: mxA.whole,
              n1: mxA.num,
              d: mxDen,
              w2: mxB.whole,
              n2: mxB.num,
              expected: mixedSol.improperResult,
            }
          : {
              tab: 'whole-times' as const,
              op: 'mul' as const,
              w1: wtK,
              n1: wtNum,
              d: wtDen,
              w2: 0,
              n2: 0,
              k: wtK,
              expected: wholeTimesSol.improperResult,
            };

    const fb = checkFractionOpsAttempt(ctx, {
      wholeStr: guidedWhole,
      numStr: guidedNum,
      denStr: guidedDen,
    });
    setGuidedFeedback({ ok: fb.ok, message: fb.message });
    if (fb.ok) {
      setGuidedSolved(true);
      playSound('correct');
    } else {
      playSound('nudge');
    }
  }, [
    tab,
    asOp,
    asA,
    asDen,
    asB,
    addSubSol,
    mxOp,
    mxA,
    mxDen,
    mxB,
    mixedSol,
    wtK,
    wtNum,
    wtDen,
    wholeTimesSol,
    guidedWhole,
    guidedNum,
    guidedDen,
    playSound,
  ]);

  const nextSprintProblem = useCallback(
    (filterOverride?: G4Unit3Tab | 'all') => {
      const activeFilter = filterOverride ?? sprintFilter;
      setSprintProblem(
        generateG4Unit3SprintProblem(
          activeFilter === 'all' ? undefined : activeFilter,
          Math.random,
          getG4Unit3SprintKey(sprintProblem)
        )
      );
      setSprintWhole('');
      setSprintNum('');
      setSprintDen('');
      setSprintFeedback(null);
      setSprintSolved(false);
      setActiveField('num');
    },
    [sprintFilter, sprintProblem]
  );

  const handleSprintSubmit = useCallback(() => {
    if (sprintSolved) return;
    const ctx =
      sprintProblem.tab === 'add-sub'
        ? {
            tab: 'add-sub' as const,
            op: sprintProblem.op,
            w1: 0,
            n1: sprintProblem.aNum,
            d: sprintProblem.den,
            w2: 0,
            n2: sprintProblem.bNum,
            expected: sprintProblem.expected,
          }
        : sprintProblem.tab === 'mixed'
          ? {
              tab: 'mixed' as const,
              op: sprintProblem.op,
              w1: sprintProblem.a.whole,
              n1: sprintProblem.a.num,
              d: sprintProblem.den,
              w2: sprintProblem.b.whole,
              n2: sprintProblem.b.num,
              expected: sprintProblem.expected,
            }
          : {
              tab: 'whole-times' as const,
              op: 'mul' as const,
              w1: sprintProblem.k,
              n1: sprintProblem.num,
              d: sprintProblem.den,
              w2: 0,
              n2: 0,
              k: sprintProblem.k,
              expected: sprintProblem.expected,
            };

    const fb = checkFractionOpsAttempt(ctx, {
      wholeStr: sprintWhole,
      numStr: sprintNum,
      denStr: sprintDen,
    });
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
  }, [sprintSolved, sprintProblem, sprintWhole, sprintNum, sprintDen, playSound]);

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
    const appendDigit = (setter: React.Dispatch<React.SetStateAction<string>>, key: KeypadKey) => {
      if (key === 'BACKSPACE') setter((v) => v.slice(0, -1));
      else if (key === 'CLEAR') setter('');
      else if (key !== '.' && key !== 'ENTER') setter((v) => (v.length < 3 ? v + key : v));
    };

    if (mode === 'guided' && !guidedSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          if (!guidedStep1Done) handleCheckGuidedStep1();
          else handleCheckGuidedStep2();
          return;
        }
        if (!guidedStep1Done || activeField === 'step1') {
          appendDigit(setGuidedStep1Input, key);
        } else if (activeField === 'whole') {
          appendDigit(setGuidedWhole, key);
        } else if (activeField === 'num') {
          appendDigit(setGuidedNum, key);
        } else {
          appendDigit(setGuidedDen, key);
        }
      });
      return () => registerKeypadHandler(null);
    }

    if (mode === 'sprint' && !sprintSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleSprintSubmit();
          return;
        }
        if (activeField === 'whole') appendDigit(setSprintWhole, key);
        else if (activeField === 'den') appendDigit(setSprintDen, key);
        else appendDigit(setSprintNum, key);
      });
      return () => registerKeypadHandler(null);
    }

    registerKeypadHandler(null);
  }, [
    mode,
    guidedSolved,
    guidedStep1Done,
    sprintSolved,
    activeField,
    handleCheckGuidedStep1,
    handleCheckGuidedStep2,
    handleSprintSubmit,
    registerKeypadHandler,
  ]);

  // Read aloud speech sync
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') {
      return sprintFeedback?.message ?? sprintProblem.prompt;
    }
    if (mode === 'demo') {
      return currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null;
    }
    if (mode === 'guided') {
      if (guidedFeedback) return guidedFeedback.message;
      if (!guidedStep1Done) return guidedStep1Target.prompt;
      return `Step 2: Enter the final answer as a fraction or mixed number.`;
    }
    if (tab === 'add-sub') {
      return `${addSubSol.equationLabel} equals ${addSubSol.formattedLike}.`;
    }
    if (tab === 'mixed') {
      return `${mixedSol.equationLabel} equals ${mixedSol.formattedLike}.`;
    }
    return `${wholeTimesSol.equationLabel} equals ${wholeTimesSol.totalNum}/${wtDen}, or ${wholeTimesSol.formattedLike}.`;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem,
    currentDemoStep,
    guidedFeedback,
    guidedStep1Done,
    guidedStep1Target.prompt,
    addSubSol,
    mixedSol,
    wholeTimesSol,
    wtDen,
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
    resetGuidedProgress();
    if (nextMode === 'sprint') {
      nextSprintProblem(sprintFilter);
    }
    updateParams({ mode: nextMode });
  };

  const handleTabChange = (nextTab: G4Unit3Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedProgress();
    if (mode === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblem(nextTab);
    }
    updateParams({ tab: nextTab });
  };

  const renderMixedInputBoxes = (
    wholeVal: string,
    setWhole: (v: string) => void,
    numVal: string,
    setNum: (v: string) => void,
    denVal: string,
    setDen: (v: string) => void,
    disabled: boolean,
    onEnter: () => void,
    allowWhole: boolean
  ) => (
    <div className="flex flex-wrap items-center gap-2">
      {allowWhole && (
        <div className="flex flex-col items-center">
          <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
            Whole
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={wholeVal}
            disabled={disabled}
            onFocus={() => setActiveField('whole')}
            onChange={(e) => setWhole(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onEnter();
            }}
            placeholder="0"
            aria-label="Whole number part"
            className={`tabular-nums h-12 w-16 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
              activeField === 'whole' ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-indigo-300'
            }`}
          />
        </div>
      )}
      <div className="flex items-center gap-1.5">
        <div className="flex flex-col items-center">
          <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
            Num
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
            className={`tabular-nums h-12 w-16 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
              activeField === 'num' ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-indigo-300'
            }`}
          />
        </div>
        <span className="pt-4 text-2xl font-black text-[var(--ink-soft)]">/</span>
        <div className="flex flex-col items-center">
          <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
            Den
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={denVal}
            disabled={disabled}
            onFocus={() => setActiveField('den')}
            onChange={(e) => setDen(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onEnter();
            }}
            placeholder="?"
            aria-label="Denominator"
            className={`tabular-nums h-12 w-16 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
              activeField === 'den' ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-indigo-300'
            }`}
          />
        </div>
      </div>
    </div>
  );

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const resetGuidedProgressRef = useRef(resetGuidedProgress);
  resetGuidedProgressRef.current = resetGuidedProgress;
  const nextSprintProblemRef = useRef(nextSprintProblem);
  nextSprintProblemRef.current = nextSprintProblem;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedProgressRef.current();
    if (modeRef.current === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblemRef.current(nextTab);
    }
  }, [params.tab]);

  const storySpec: WordProblemSpec = useMemo(() => {
    if (mode === 'sprint') {
      if (sprintProblem.tab === 'add-sub') {
        return {
          kind: 'g4-fraction-operations',
          sub: 'add-sub',
          op: sprintProblem.op,
          aLabel: `${sprintProblem.aNum}/${sprintProblem.den}`,
          bLabel: `${sprintProblem.bNum}/${sprintProblem.den}`,
        };
      }
      if (sprintProblem.tab === 'mixed') {
        return {
          kind: 'g4-fraction-operations',
          sub: 'mixed',
          op: sprintProblem.op,
          aLabel: fmtMixedLabel(sprintProblem.a),
          bLabel: fmtMixedLabel(sprintProblem.b),
        };
      }
      return {
        kind: 'g4-fraction-operations',
        sub: 'whole-times',
        k: sprintProblem.k,
        fracLabel: `${sprintProblem.num}/${sprintProblem.den}`,
      };
    }
    if (tab === 'add-sub') {
      return {
        kind: 'g4-fraction-operations',
        sub: 'add-sub',
        op: asOp,
        aLabel: `${asA}/${asDen}`,
        bLabel: `${asOp === 'sub' ? Math.min(asB, asA) : asB}/${asDen}`,
      };
    }
    if (tab === 'mixed') {
      return {
        kind: 'g4-fraction-operations',
        sub: 'mixed',
        op: mxOp,
        aLabel: mixedSol.aLabel,
        bLabel: mixedSol.bLabel,
      };
    }
    return {
      kind: 'g4-fraction-operations',
      sub: 'whole-times',
      k: wtK,
      fracLabel: `${Math.max(1, Math.min(wtDen - 1, wtNum))}/${wtDen}`,
    };
  }, [
    mode,
    tab,
    sprintProblem,
    asOp,
    asA,
    asB,
    asDen,
    mxOp,
    mixedSol.aLabel,
    mixedSol.bLabel,
    wtK,
    wtNum,
    wtDen,
  ]);

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 sm:px-5 sm:py-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-indigo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 4 · Unit 3 · 4.NF.B.3–4
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          Fraction Operations Lab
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
          title="How Fraction Operations Work"
          steps={[
            {
              label: 'Keep Like Denominators',
              detail: 'When adding or subtracting fractions with the same denominator, combine only the numerators. Piece size stays 1/d!',
              roleClass: 'role-slate',
            },
            {
              label: 'Borrow or Regroup Wholes',
              detail: 'With mixed numbers, regroup d/d into 1 whole when adding, or borrow 1 whole (d/d) when the first fraction is too small.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Whole × Fraction',
              detail: 'k × a/d means k equal groups of a/d. Multiply only the numerator (k × a) and keep denominator d!',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Never add or subtract like denominators (2/5 + 1/5 is 3/5, NOT 3/10!), and in k × a/d multiply only the numerator, never the denominator."
        />
        <StoryContextCard className="mb-3" problem={buildWordProblem(storySpec)} />
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Fraction operations topics"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-indigo-200/80 bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5"
        >
          {(
            [
              { id: 'add-sub', label: 'Like Denominators', short: 'Add / Sub' },
              { id: 'mixed', label: 'Mixed Numbers', short: 'Mixed' },
              { id: 'whole-times', label: 'Whole × Fraction', short: 'k × a/d' },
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
              <span className="mr-1 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                Topic Filter:
              </span>
              {(
                [
                  { id: 'all', label: 'All Topics' },
                  { id: 'add-sub', label: 'Like Denoms' },
                  { id: 'mixed', label: 'Mixed Numbers' },
                  { id: 'whole-times', label: 'Whole × Fraction' },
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
                  {sprintProblem.tab === 'add-sub'
                    ? 'Like-Denominator Add/Sub'
                    : sprintProblem.tab === 'mixed'
                      ? 'Mixed Number Regroup/Borrow'
                      : 'Whole × Fraction'}
                </span>
                <SpeakButton text={sprintProblem.prompt} />
              </div>

              <h2 className="tabular-nums mb-1 text-2xl font-black text-[var(--ink)] sm:text-3xl">
                {sprintProblem.prompt}
              </h2>
              <p className="mb-4 text-xs font-bold text-[var(--ink-soft)]">
                Write as an improper fraction (e.g. 6/5), mixed number (e.g. 1 1/5), or whole number.
              </p>

              <div className="mb-4 flex flex-wrap items-end gap-3">
                {renderMixedInputBoxes(
                  sprintWhole,
                  setSprintWhole,
                  sprintNum,
                  setSprintNum,
                  sprintDen,
                  setSprintDen,
                  sprintSolved,
                  handleSprintSubmit,
                  true
                )}
                <button
                  type="button"
                  disabled={sprintSolved || (!sprintWhole.trim() && !sprintNum.trim() && !sprintDen.trim())}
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
                <div className="mb-4 min-w-0">
                  {sprintProblem.tab === 'add-sub' ? (
                    <AddSubBarsSvg
                      solution={solveAddSub(
                        sprintProblem.op,
                        sprintProblem.aNum,
                        sprintProblem.bNum,
                        sprintProblem.den
                      )}
                    />
                  ) : sprintProblem.tab === 'mixed' ? (
                    <MixedBarsSvg
                      solution={solveMixed(sprintProblem.op, sprintProblem.a, sprintProblem.b)}
                    />
                  ) : (
                    <WholeTimesBarsSvg
                      solution={solveWholeTimes(sprintProblem.k, sprintProblem.num, sprintProblem.den)}
                    />
                  )}
                </div>
              )}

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
        ) : (
          <div className="space-y-4">
            {/* Presets + Custom Controls */}
            <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {tab === 'add-sub' &&
                  ADD_SUB_PRESETS.map((p) => {
                    const active = asOp === p.op && asA === p.aNum && asB === p.bNum && asDen === p.den;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyAddSub(p.op, p.aNum, p.bNum, p.den);
                        }}
                        className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                          active
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                {tab === 'mixed' &&
                  MIXED_PRESETS.map((p) => {
                    const active =
                      mxOp === p.op &&
                      mxA.whole === p.a.whole &&
                      mxA.num === p.a.num &&
                      mxB.whole === p.b.whole &&
                      mxB.num === p.b.num &&
                      mxDen === p.a.den;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyMixed(p.op, p.a, p.b);
                        }}
                        className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                          active
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                {tab === 'whole-times' &&
                  WHOLE_TIMES_PRESETS.map((p) => {
                    const active = wtK === p.k && wtNum === p.num && wtDen === p.den;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyWholeTimes(p.k, p.num, p.den);
                        }}
                        className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                          active
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
              </div>

              {/* Custom Builder Controls */}
              {tab === 'add-sub' && (
                <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-warm)] pt-2.5">
                  <div className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1">
                    {(['add', 'sub'] as const).map((opChoice) => (
                      <button
                        key={opChoice}
                        type="button"
                        aria-pressed={asOp === opChoice}
                        onClick={() => applyAddSub(opChoice, asA, asB, asDen)}
                        className={`min-h-[44px] rounded-lg px-3 text-xs font-black transition ${
                          asOp === opChoice
                            ? 'bg-indigo-700 text-white'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                        }`}
                      >
                        {opChoice === 'add' ? '+ Add' : '− Subtract'}
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-1.5 text-xs font-black text-[var(--ink-muted)]">
                    <span>Denom:</span>
                    <select
                      aria-label="Select denominator"
                      value={asDen}
                      onChange={(e) => applyAddSub(asOp, asA, asB, Number.parseInt(e.target.value, 10))}
                      className="role-indigo tabular-nums min-h-[44px] rounded-xl border-2 px-2.5 text-sm font-black"
                    >
                      {LIKE_DENOMS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-[var(--ink-muted)]">1st Num:</span>
                    <button
                      type="button"
                      aria-label="Decrease first numerator"
                      onClick={() => applyAddSub(asOp, asA - 1, asB, asDen)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white font-black"
                    >
                      −
                    </button>
                    <span className="role-slate tabular-nums inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-2 text-sm font-black">
                      {asA}/{asDen}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase first numerator"
                      onClick={() => applyAddSub(asOp, asA + 1, asB, asDen)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white font-black"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-[var(--ink-muted)]">2nd Num:</span>
                    <button
                      type="button"
                      aria-label="Decrease second numerator"
                      onClick={() => applyAddSub(asOp, asA, asB - 1, asDen)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white font-black"
                    >
                      −
                    </button>
                    <span className="role-amber tabular-nums inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-2 text-sm font-black">
                      {asB}/{asDen}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase second numerator"
                      onClick={() => applyAddSub(asOp, asA, asB + 1, asDen)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-white font-black"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {tab === 'mixed' && (
                <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-warm)] pt-2.5">
                  <div className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1">
                    {(['add', 'sub'] as const).map((opChoice) => (
                      <button
                        key={opChoice}
                        type="button"
                        aria-pressed={mxOp === opChoice}
                        onClick={() => applyMixed(opChoice, mxA, mxB)}
                        className={`min-h-[44px] rounded-lg px-3 text-xs font-black transition ${
                          mxOp === opChoice
                            ? 'bg-indigo-700 text-white'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                        }`}
                      >
                        {opChoice === 'add' ? '+ Add' : '− Subtract'}
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-1.5 text-xs font-black text-[var(--ink-muted)]">
                    <span>Denom:</span>
                    <select
                      aria-label="Select mixed denominator"
                      value={mxDen}
                      onChange={(e) => {
                        const nextD = Number.parseInt(e.target.value, 10);
                        applyMixed(
                          mxOp,
                          { whole: mxA.whole, num: Math.min(nextD - 1, mxA.num), den: nextD },
                          { whole: mxB.whole, num: Math.min(nextD - 1, mxB.num), den: nextD }
                        );
                      }}
                      className="role-indigo tabular-nums min-h-[44px] rounded-xl border-2 px-2.5 text-sm font-black"
                    >
                      {LIKE_DENOMS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5">
                    <span className="text-xs font-black text-[var(--ink-soft)]">1st:</span>
                    <select
                      aria-label="First whole"
                      value={mxA.whole}
                      onChange={(e) =>
                        applyMixed(mxOp, { ...mxA, whole: Number.parseInt(e.target.value, 10) }, mxB)
                      }
                      className="role-slate tabular-nums min-h-[44px] rounded-lg border px-2 text-xs font-black"
                    >
                      {[0, 1, 2, 3, 4, 5].map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="First numerator"
                      value={mxA.num}
                      onChange={(e) =>
                        applyMixed(mxOp, { ...mxA, num: Number.parseInt(e.target.value, 10) }, mxB)
                      }
                      className="role-slate tabular-nums min-h-[44px] rounded-lg border px-2 text-xs font-black"
                    >
                      {Array.from({ length: mxDen }, (_, n) => (
                        <option key={n} value={n}>
                          {n}/{mxDen}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5">
                    <span className="text-xs font-black text-[var(--ink-soft)]">2nd:</span>
                    <select
                      aria-label="Second whole"
                      value={mxB.whole}
                      onChange={(e) =>
                        applyMixed(mxOp, mxA, { ...mxB, whole: Number.parseInt(e.target.value, 10) })
                      }
                      className="role-amber tabular-nums min-h-[44px] rounded-lg border px-2 text-xs font-black"
                    >
                      {[0, 1, 2, 3, 4, 5].map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Second numerator"
                      value={mxB.num}
                      onChange={(e) =>
                        applyMixed(mxOp, mxA, { ...mxB, num: Number.parseInt(e.target.value, 10) })
                      }
                      className="role-amber tabular-nums min-h-[44px] rounded-lg border px-2 text-xs font-black"
                    >
                      {Array.from({ length: mxDen }, (_, n) => (
                        <option key={n} value={n}>
                          {n}/{mxDen}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {tab === 'whole-times' && (
                <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-warm)] pt-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-[var(--ink-muted)]">Copies (k):</span>
                    {[2, 3, 4, 5, 6].map((kVal) => (
                      <button
                        key={kVal}
                        type="button"
                        aria-pressed={wtK === kVal}
                        onClick={() => applyWholeTimes(kVal, wtNum, wtDen)}
                        className={`tabular-nums min-h-[44px] min-w-[44px] rounded-xl border text-sm font-black transition ${
                          wtK === kVal
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {kVal}
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-1.5 text-xs font-black text-[var(--ink-muted)]">
                    <span>Numerator:</span>
                    <select
                      aria-label="Select fraction numerator"
                      value={wtNum}
                      onChange={(e) => applyWholeTimes(wtK, Number.parseInt(e.target.value, 10), wtDen)}
                      className="role-indigo tabular-nums min-h-[44px] rounded-xl border-2 px-2.5 text-sm font-black"
                    >
                      {Array.from({ length: wtDen - 1 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5 text-xs font-black text-[var(--ink-muted)]">
                    <span>Denom:</span>
                    <select
                      aria-label="Select fraction denominator"
                      value={wtDen}
                      onChange={(e) => {
                        const nextD = Number.parseInt(e.target.value, 10);
                        applyWholeTimes(wtK, Math.min(nextD - 1, wtNum), nextD);
                      }}
                      className="role-indigo tabular-nums min-h-[44px] rounded-xl border-2 px-2.5 text-sm font-black"
                    >
                      {LIKE_DENOMS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>

            {/* DEMO MODE */}
            {mode === 'demo' && (
              <div className="space-y-4">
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

                <div className="min-w-0">
                  {tab === 'add-sub' ? (
                    <AddSubBarsSvg
                      solution={addSubSol}
                      showSecondOperand={Boolean(currentDemoStep.showSecondOperand)}
                      showResult={Boolean(currentDemoStep.showResult)}
                    />
                  ) : tab === 'mixed' ? (
                    <MixedBarsSvg
                      solution={mixedSol}
                      showBorrow={Boolean(currentDemoStep.showBorrow)}
                      showRegroup={Boolean(currentDemoStep.showRegroup)}
                      showSecondOperand={Boolean(currentDemoStep.showSecondOperand)}
                      showResult={Boolean(currentDemoStep.showResult)}
                    />
                  ) : (
                    <WholeTimesBarsSvg
                      solution={wholeTimesSol}
                      revealedCopies={currentDemoStep.revealedCopies ?? wtK}
                      showResult={Boolean(currentDemoStep.showResult)}
                    />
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
                          className={`min-h-[44px] rounded-lg px-2.5 py-1 text-[11px] font-extrabold capitalize transition ${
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
                      Step {demoStep + 1} / {demoSteps.length}
                    </span>
                    <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">
                      Keys: ← →
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* EXPLORE MODE */}
            {mode === 'explore' && (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="tabular-nums text-lg font-black text-[var(--ink)] sm:text-xl">
                      {tab === 'add-sub'
                        ? `${addSubSol.equationLabel} = ${addSubSol.formattedLike}`
                        : tab === 'mixed'
                          ? `${mixedSol.equationLabel} = ${mixedSol.formattedLike}`
                          : `${wholeTimesSol.equationLabel} = ${wholeTimesSol.totalNum}/${wtDen} = ${wholeTimesSol.formattedLike}`}
                    </h2>
                    <SpeakButton text={activeSpeechText ?? ''} />
                  </div>

                  {tab === 'add-sub' ? (
                    <AddSubBarsSvg solution={addSubSol} />
                  ) : tab === 'mixed' ? (
                    <MixedBarsSvg solution={mixedSol} />
                  ) : (
                    <WholeTimesBarsSvg solution={wholeTimesSol} />
                  )}
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                    <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                      {tab === 'add-sub'
                        ? 'Unit Fraction Decomposition'
                        : tab === 'mixed'
                          ? 'Step-by-Step Breakdown'
                          : 'Repeated Addition Model'}
                    </h3>

                    {tab === 'add-sub' && (
                      <div className="space-y-2.5 text-sm font-bold text-[var(--ink)]">
                        <div className="role-slate rounded-xl border p-2.5">
                          <span className="tabular-nums font-black">{asA}/{asDen}</span> ={' '}
                          <span className="tabular-nums">
                            {addSubSol.unitDecompA.length > 0 ? addSubSol.unitDecompA.join(' + ') : '0'}
                          </span>
                        </div>
                        <div className={`${asOp === 'sub' ? 'role-rose' : 'role-amber'} rounded-xl border p-2.5`}>
                          <span className="tabular-nums font-black">
                            {asOp === 'sub' ? '− ' : '+ '}
                            {asB}/{asDen}
                          </span>{' '}
                          ={' '}
                          <span className="tabular-nums">
                            {addSubSol.unitDecompB.length > 0 ? addSubSol.unitDecompB.join(' + ') : '0'}
                          </span>
                        </div>
                        <div className="role-emerald rounded-xl border p-2.5">
                          <span className="tabular-nums font-black">
                            = {addSubSol.resultNum}/{asDen}
                          </span>{' '}
                          ({addSubSol.formattedLike}
                          {addSubSol.formattedSimplified !== addSubSol.formattedLike
                            ? ` = ${addSubSol.formattedSimplified}`
                            : ''}
                          )
                        </div>
                      </div>
                    )}

                    {tab === 'mixed' && (
                      <div className="space-y-2.5 text-sm font-bold text-[var(--ink)]">
                        {mxOp === 'sub' && mixedSol.needsBorrow && (
                          <div className="role-indigo rounded-xl border p-2.5">
                            Borrow 1 whole ({mxDen}/{mxDen}): {mixedSol.aLabel} →{' '}
                            <span className="tabular-nums font-black">
                              {mixedSol.aAfterBorrow.whole} {mixedSol.aAfterBorrow.num}/{mxDen}
                            </span>
                          </div>
                        )}
                        {mxOp === 'add' && mixedSol.needsRegroup && (
                          <div className="role-indigo rounded-xl border p-2.5">
                            Regroup {mxA.num}/{mxDen} + {mxB.num}/{mxDen} = {mixedSol.rawFracSum}/{mxDen} →{' '}
                            <span className="tabular-nums font-black">
                              +1 whole{mixedSol.regroupRem > 0 ? ` and ${mixedSol.regroupRem}/${mxDen}` : ''}
                            </span>
                          </div>
                        )}
                        <div className="role-emerald rounded-xl border p-2.5">
                          Total = <span className="tabular-nums font-black">{mixedSol.formattedLike}</span>
                          {mixedSol.formattedSimplified !== mixedSol.formattedLike && (
                            <span className="tabular-nums"> (simplifies to {mixedSol.formattedSimplified})</span>
                          )}
                        </div>
                      </div>
                    )}

                    {tab === 'whole-times' && (
                      <div className="space-y-2.5 text-sm font-bold text-[var(--ink)]">
                        <div className="role-indigo rounded-xl border p-2.5">
                          <span className="tabular-nums font-black">{wholeTimesSol.equationLabel}</span> ={' '}
                          <span className="tabular-nums">{wholeTimesSol.repeatedTerms.join(' + ')}</span>
                        </div>
                        <div className="role-slate rounded-xl border p-2.5">
                          Unit pieces:{' '}
                          <span className="tabular-nums font-black">
                            ({wtK} × {wtNum}) × 1/{wtDen} = {wholeTimesSol.totalNum}/{wtDen}
                          </span>
                        </div>
                        <div className="role-emerald rounded-xl border p-2.5">
                          Mixed number:{' '}
                          <span className="tabular-nums font-black">{wholeTimesSol.formattedLike}</span>
                          {wholeTimesSol.formattedSimplified !== wholeTimesSol.formattedLike && (
                            <span className="tabular-nums"> ({wholeTimesSol.formattedSimplified})</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* GUIDED MODE */}
            {mode === 'guided' && (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="tabular-nums text-lg font-black text-[var(--ink)] sm:text-xl">
                      Solve:{' '}
                      {tab === 'add-sub'
                        ? addSubSol.equationLabel
                        : tab === 'mixed'
                          ? mixedSol.equationLabel
                          : wholeTimesSol.equationLabel}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        if (tab === 'add-sub') {
                          const next = (guidedPresetIdx + 1) % ADD_SUB_PRESETS.length;
                          setGuidedPresetIdx(next);
                          const p = ADD_SUB_PRESETS[next];
                          applyAddSub(p.op, p.aNum, p.bNum, p.den);
                        } else if (tab === 'mixed') {
                          const next = (guidedPresetIdx + 1) % MIXED_PRESETS.length;
                          setGuidedPresetIdx(next);
                          const p = MIXED_PRESETS[next];
                          applyMixed(p.op, p.a, p.b);
                        } else {
                          const next = (guidedPresetIdx + 1) % WHOLE_TIMES_PRESETS.length;
                          setGuidedPresetIdx(next);
                          const p = WHOLE_TIMES_PRESETS[next];
                          applyWholeTimes(p.k, p.num, p.den);
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 hover:bg-indigo-50"
                    >
                      <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                      New Problem
                    </button>
                  </div>

                  {tab === 'add-sub' ? (
                    <AddSubBarsSvg
                      solution={addSubSol}
                      showSecondOperand={true}
                      showResult={guidedSolved}
                    />
                  ) : tab === 'mixed' ? (
                    <MixedBarsSvg
                      solution={mixedSol}
                      showBorrow={guidedStep1Done || guidedSolved}
                      showRegroup={guidedStep1Done || guidedSolved}
                      showSecondOperand={true}
                      showResult={guidedSolved}
                    />
                  ) : (
                    <WholeTimesBarsSvg
                      solution={wholeTimesSol}
                      revealedCopies={wtK}
                      showResult={guidedSolved}
                    />
                  )}
                </div>

                <div className="min-w-0 space-y-3">
                  {/* Step 1 Card */}
                  <div
                    className={`rounded-2xl border-2 p-4 ${
                      guidedStep1Done ? 'border-emerald-300 bg-emerald-50/40' : 'border-indigo-200 bg-[#fafaff]'
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="role-indigo rounded-full border px-2.5 py-0.5 text-[11px] font-black uppercase">
                        Step 1
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={guidedSolved}
                          onClick={handleShowGuidedStep}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-300 bg-white px-3.5 py-1 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                        >
                          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                          Show Step
                        </button>
                        <SpeakButton text={guidedStep1Target.prompt} />
                      </div>
                    </div>

                    <p className="mb-3 text-sm font-bold text-[var(--ink)]">
                      {guidedStep1Target.prompt}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={guidedStep1Input}
                        disabled={guidedStep1Done}
                        onFocus={() => setActiveField('step1')}
                        onChange={(e) => setGuidedStep1Input(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCheckGuidedStep1();
                        }}
                        placeholder="?"
                        aria-label="Step 1 answer"
                        className={`tabular-nums h-12 w-24 rounded-xl border-2 bg-white px-3 text-center text-lg font-black text-[var(--ink)] ${
                          !guidedStep1Done && activeField === 'step1'
                            ? 'border-indigo-600 ring-2 ring-indigo-200'
                            : 'border-indigo-300'
                        }`}
                      />
                      <button
                        type="button"
                        disabled={guidedStep1Done || !guidedStep1Input.trim()}
                        onClick={handleCheckGuidedStep1}
                        className="min-h-[44px] rounded-xl bg-indigo-700 px-4 py-2 text-sm font-black text-white disabled:opacity-45"
                      >
                        Check Step 1
                      </button>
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

                  {/* Step 2 Card */}
                  <div
                    className={`rounded-2xl border-2 p-4 ${
                      guidedSolved
                        ? 'border-emerald-400 bg-emerald-50/50'
                        : guidedStep1Done
                          ? 'border-indigo-200 bg-white'
                          : 'border-dashed border-indigo-300/80 bg-[var(--surface-strip)]/50'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="role-emerald rounded-full border px-2.5 py-0.5 text-[11px] font-black uppercase">
                        Step 2 · Final Answer
                      </span>
                    </div>
                    <p className="mb-3 text-xs font-bold text-[var(--ink-muted)]">
                      Enter the answer as a mixed number (Whole + Num/Den), improper fraction (Num/Den), or whole number.
                    </p>

                    <div className="flex flex-wrap items-end gap-2.5">
                      {renderMixedInputBoxes(
                        guidedWhole,
                        setGuidedWhole,
                        guidedNum,
                        setGuidedNum,
                        guidedDen,
                        setGuidedDen,
                        guidedSolved,
                        handleCheckGuidedStep2,
                        true
                      )}
                      <button
                        type="button"
                        disabled={
                          guidedSolved || (!guidedWhole.trim() && !guidedNum.trim() && !guidedDen.trim())
                        }
                        onClick={handleCheckGuidedStep2}
                        className="min-h-[48px] rounded-xl bg-emerald-700 px-4 py-2 text-sm font-black text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-45"
                      >
                        Check Answer
                      </button>
                    </div>

                    {guidedFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`animate-step-pop mt-3 flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-xs font-bold sm:text-sm ${
                          guidedFeedback.ok ? 'role-emerald' : 'role-rose'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{guidedFeedback.message}</span>
                        </div>
                        <SpeakButton text={guidedFeedback.message} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
