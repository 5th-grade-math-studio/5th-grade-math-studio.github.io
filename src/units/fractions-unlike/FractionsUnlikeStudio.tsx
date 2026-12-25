import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Dices,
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
import { buildWordProblem } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { fractionsEqual, type Fraction } from '../../math/fractions.ts';
import {
  generateRandomUnlikeProblem,
  getUnlikeDiagnosticFeedback,
  makeUnlikeProblemKey,
  solveUnlikeFractions,
  UNLIKE_PRESETS,
  UNLIKE_WORD_PROBLEMS,
  validateUnlikeProblem,
  type MixedOperand,
  type UnlikeOp,
  type UnlikeWordProblem,
} from '../../math/fractionsUnlike.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { FractionSplitterBarsSvg } from './components/FractionSplitterBarsSvg.tsx';
import { buildFractionsUnlikeWorksheet } from './worksheet.ts';

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = { slow: 2400, normal: 1500, fast: 850 };

const COLOR_KEY: ColorKeyItem[] = [
  { label: '1st Fraction', swatchClass: 'role-slate' },
  { label: '2nd Fraction', swatchClass: 'role-amber' },
  { label: 'Sum / Kept', swatchClass: 'role-emerald' },
  { label: 'Removed', swatchClass: 'role-rose' },
  { label: 'Regroup / Split', swatchClass: 'role-indigo' },
];

interface FractionsUnlikeStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function isValidMode(raw?: string): raw is StudioMode {
  return raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint';
}

function parseMode(raw?: string): StudioMode {
  return isValidMode(raw) ? raw : 'explore';
}

const DEFAULT_UNLIKE_OP: UnlikeOp = 'add';
const DEFAULT_UNLIKE_A: MixedOperand = { whole: 0, num: 1, den: 2 };
const DEFAULT_UNLIKE_B: MixedOperand = { whole: 0, num: 1, den: 3 };

function parseStrictNonNegInt(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number.parseInt(trimmed, 10);
  return Number.isInteger(n) ? n : null;
}

function sameOperand(x: MixedOperand, y: MixedOperand): boolean {
  return x.whole === y.whole && x.num === y.num && x.den === y.den;
}

interface ParsedUnlikeParams {
  hasExplicitProblem: boolean;
  op: UnlikeOp;
  a: MixedOperand;
  b: MixedOperand;
  wordProblem: UnlikeWordProblem | null;
}

function parseUnlikeFromParams(params: Record<string, string>): ParsedUnlikeParams {
  const matchedWp = params.wp
    ? UNLIKE_WORD_PROBLEMS.find((w) => w.id === params.wp) ?? null
    : null;

  const hasOp = params.op === 'add' || params.op === 'sub';
  const w1 = params.w1 === undefined ? 0 : parseStrictNonNegInt(params.w1);
  const n1 = parseStrictNonNegInt(params.n1);
  const d1 = parseStrictNonNegInt(params.d1);
  const w2 = params.w2 === undefined ? 0 : parseStrictNonNegInt(params.w2);
  const n2 = parseStrictNonNegInt(params.n2);
  const d2 = parseStrictNonNegInt(params.d2);

  if (hasOp && w1 !== null && n1 !== null && d1 !== null && w2 !== null && n2 !== null && d2 !== null) {
    const op: UnlikeOp = params.op === 'sub' ? 'sub' : 'add';
    const a: MixedOperand = { whole: w1, num: n1, den: d1 };
    const b: MixedOperand = { whole: w2, num: n2, den: d2 };
    const check = validateUnlikeProblem(op, a, b);
    if (check.valid && check.a && check.b) {
      const wpMatches =
        matchedWp !== null &&
        matchedWp.op === op &&
        sameOperand(matchedWp.a, check.a) &&
        sameOperand(matchedWp.b, check.b);
      return {
        hasExplicitProblem: true,
        op,
        a: check.a,
        b: check.b,
        wordProblem: wpMatches ? matchedWp : null,
      };
    }
  }

  if (matchedWp) {
    return {
      hasExplicitProblem: false,
      op: matchedWp.op,
      a: matchedWp.a,
      b: matchedWp.b,
      wordProblem: matchedWp,
    };
  }

  return {
    hasExplicitProblem: false,
    op: DEFAULT_UNLIKE_OP,
    a: DEFAULT_UNLIKE_A,
    b: DEFAULT_UNLIKE_B,
    wordProblem: null,
  };
}

function parseMixedFields(
  wholeRaw: string,
  numRaw: string,
  denRaw: string
): {
  valid: boolean;
  whole: number;
  num?: number;
  den?: number;
  fraction?: Fraction;
} {
  const wStr = wholeRaw.trim();
  const nStr = numRaw.trim();
  const dStr = denRaw.trim();

  if (!wStr && !nStr && !dStr) return { valid: false, whole: 0 };

  const w = wStr ? Number.parseInt(wStr, 10) : 0;
  if (wStr && (!Number.isInteger(w) || w < 0)) return { valid: false, whole: 0 };

  if (wStr && !nStr && !dStr) {
    return { valid: true, whole: w, num: 0, den: 1, fraction: { num: w, den: 1 } };
  }

  if (!nStr || !dStr) return { valid: false, whole: w };
  const n = Number.parseInt(nStr, 10);
  const d = Number.parseInt(dStr, 10);
  if (!Number.isInteger(n) || !Number.isInteger(d) || n < 0 || d <= 0) {
    return { valid: false, whole: w };
  }

  return {
    valid: true,
    whole: w,
    num: n,
    den: d,
    fraction: { num: w * d + n, den: d },
  };
}

export function FractionsUnlikeStudio({ params, updateParams }: FractionsUnlikeStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildFractionsUnlikeWorksheet);

  const initial = useMemo(() => parseUnlikeFromParams(params), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));

  const [op, setOp] = useState<UnlikeOp>(initial.op);
  const [a, setA] = useState<MixedOperand>(initial.a);
  const [b, setB] = useState<MixedOperand>(initial.b);
  const [activeWordProblem, setActiveWordProblem] = useState<UnlikeWordProblem | null>(initial.wordProblem);

  // Draft custom problem inputs (Explore & Demo)
  const [draftOp, setDraftOp] = useState<UnlikeOp>(initial.op);
  const [draftW1, setDraftW1] = useState(String(initial.a.whole));
  const [draftN1, setDraftN1] = useState(String(initial.a.num));
  const [draftD1, setDraftD1] = useState(String(initial.a.den));
  const [draftW2, setDraftW2] = useState(String(initial.b.whole));
  const [draftN2, setDraftN2] = useState(String(initial.b.num));
  const [draftD2, setDraftD2] = useState(String(initial.b.den));
  const [draftErr, setDraftErr] = useState<string | null>(null);

  const solution = useMemo(() => solveUnlikeFractions(op, a, b), [op, a, b]);

  // Explore interactive split state
  const [splitA, setSplitA] = useState(1);
  const [splitB, setSplitB] = useState(1);

  // Demo state
  const [demoStep, setDemoStep] = useState(0); // 0 = unsplit start, 1..solution.steps.length
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');

  // Guided state
  const [guidedStepIdx, setGuidedStepIdx] = useState(0);
  const [stepInput, setStepInput] = useState('');
  const [wholeIn, setWholeIn] = useState('');
  const [numIn, setNumIn] = useState('');
  const [denIn, setDenIn] = useState('');
  const [activeField, setActiveField] = useState<'whole' | 'num' | 'den'>('num');
  const [gFeedback, setGFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [gSolved, setGSolved] = useState(false);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | 'proper' | 'mixed'>('all');
  const [sprintProblem, setSprintProblem] = useState(() => {
    if (parseMode(params.mode) === 'sprint' && initial.hasExplicitProblem) {
      return {
        key: makeUnlikeProblemKey(initial.op, initial.a, initial.b),
        op: initial.op,
        a: initial.a,
        b: initial.b,
      };
    }
    return generateRandomUnlikeProblem('all');
  });
  const sprintSol = useMemo(
    () => solveUnlikeFractions(sprintProblem.op, sprintProblem.a, sprintProblem.b),
    [sprintProblem]
  );
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintWholeIn, setSprintWholeIn] = useState('');
  const [sprintNumIn, setSprintNumIn] = useState('');
  const [sprintDenIn, setSprintDenIn] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintRevealed, setSprintRevealed] = useState(false);

  const modeRef = useRef<StudioMode>(mode);
  const opRef = useRef<UnlikeOp>(op);
  const aRef = useRef<MixedOperand>(a);
  const bRef = useRef<MixedOperand>(b);
  const wpIdRef = useRef<string | null>(activeWordProblem?.id ?? null);
  const sprintProblemRef = useRef(sprintProblem);

  modeRef.current = mode;
  opRef.current = op;
  aRef.current = a;
  bRef.current = b;
  wpIdRef.current = activeWordProblem?.id ?? null;
  sprintProblemRef.current = sprintProblem;

  const resetInteractiveProgress = useCallback(() => {
    setSplitA(1);
    setSplitB(1);
    setDemoStep(0);
    setDemoPlaying(false);
    setGuidedStepIdx(0);
    setStepInput('');
    setWholeIn('');
    setNumIn('');
    setDenIn('');
    setActiveField('num');
    setGFeedback(null);
    setGSolved(false);
  }, []);

  const applyProblem = useCallback(
    (
      nextOp: UnlikeOp,
      nextA: MixedOperand,
      nextB: MixedOperand,
      wordProblem: UnlikeWordProblem | null = null
    ) => {
      const check = validateUnlikeProblem(nextOp, nextA, nextB);
      if (!check.valid || !check.a || !check.b) {
        playSound('nudge');
        setDraftErr(check.error ?? 'Check your fractions and denominators.');
        return false;
      }

      opRef.current = nextOp;
      aRef.current = check.a;
      bRef.current = check.b;
      wpIdRef.current = wordProblem?.id ?? null;

      setOp(nextOp);
      setA(check.a);
      setB(check.b);
      setDraftOp(nextOp);
      setDraftW1(String(check.a.whole));
      setDraftN1(String(check.a.num));
      setDraftD1(String(check.a.den));
      setDraftW2(String(check.b.whole));
      setDraftN2(String(check.b.num));
      setDraftD2(String(check.b.den));
      setDraftErr(null);
      setActiveWordProblem(wordProblem);
      resetInteractiveProgress();
      updateParams({
        op: nextOp,
        w1: String(check.a.whole),
        n1: String(check.a.num),
        d1: String(check.a.den),
        w2: String(check.b.whole),
        n2: String(check.b.num),
        d2: String(check.b.den),
        wp: wordProblem?.id ?? undefined,
      });
      return true;
    },
    [playSound, resetInteractiveProgress, updateParams]
  );

  const handleLoadDraft = () => {
    const parsedA: MixedOperand = {
      whole: Number.parseInt(draftW1.trim() || '0', 10),
      num: Number.parseInt(draftN1.trim(), 10),
      den: Number.parseInt(draftD1.trim(), 10),
    };
    const parsedB: MixedOperand = {
      whole: Number.parseInt(draftW2.trim() || '0', 10),
      num: Number.parseInt(draftN2.trim(), 10),
      den: Number.parseInt(draftD2.trim(), 10),
    };
    if (applyProblem(draftOp, parsedA, parsedB, null)) {
      playSound('click');
    }
  };

  // Demo Auto-Play
  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= solution.steps.length) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      setDemoStep((prev) => {
        const next = Math.min(solution.steps.length, prev + 1);
        playSound(next === solution.steps.length ? 'complete' : 'step');
        return next;
      });
    }, SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, solution.steps.length, demoSpeed, playSound]);

  // Demo keyboard arrows
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.min(solution.steps.length, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, solution.steps.length]);

  const currentGuidedStep = solution.steps[Math.min(guidedStepIdx, solution.steps.length - 1)];

  const handleCheckGuidedStep = useCallback(() => {
    if (gSolved) return;

    if (currentGuidedStep.phase !== 'combine') {
      const trimmed = stepInput.trim();
      if (!trimmed) return;
      const val = Number.parseInt(trimmed, 10);
      if (Number.isInteger(val) && val === currentGuidedStep.expectedValue) {
        playSound('correct');
        const nextIdx = guidedStepIdx + 1;
        setGuidedStepIdx(nextIdx);
        setStepInput('');
        setActiveField('num');
        setGFeedback({ kind: 'ok', text: currentGuidedStep.narration });
      } else {
        playSound('nudge');
        setGFeedback({
          kind: 'err',
          text: getUnlikeDiagnosticFeedback(solution, currentGuidedStep.phase, {
            stepValue: Number.isInteger(val) ? val : null,
          }),
        });
      }
      return;
    }

    // Final combine step (Whole optional + Numerator + Denominator)
    const parsed = parseMixedFields(wholeIn, numIn, denIn);
    if (!parsed.valid || !parsed.fraction) {
      playSound('nudge');
      setGFeedback({
        kind: 'err',
        text: 'Enter a numerator and denominator (plus a whole number if your answer is a mixed number).',
      });
      return;
    }

    if (fractionsEqual(parsed.fraction, solution.simplified)) {
      playSound('complete');
      setGSolved(true);
      setGFeedback({ kind: 'ok', text: solution.narration });
    } else {
      playSound('nudge');
      setGFeedback({
        kind: 'err',
        text: getUnlikeDiagnosticFeedback(solution, 'combine', {
          whole: parsed.whole,
          num: parsed.num,
          den: parsed.den,
          fraction: parsed.fraction,
        }),
      });
    }
  }, [gSolved, currentGuidedStep, stepInput, guidedStepIdx, solution, wholeIn, numIn, denIn, playSound]);

  const handleShowGuidedStep = () => {
    if (gSolved) return;
    playSound('step');
    if (currentGuidedStep.phase !== 'combine') {
      setStepInput(String(currentGuidedStep.expectedValue));
      setGFeedback({ kind: 'info', text: `Tip: ${currentGuidedStep.narration}` });
    } else {
      const m = solution.mixedResult;
      setWholeIn(m.whole > 0 ? String(m.whole) : '');
      setNumIn(m.num > 0 ? String(m.num) : '');
      setDenIn(m.num > 0 ? String(m.den) : '');
      setGFeedback({ kind: 'info', text: `Answer: ${solution.formattedAnswer}. ${solution.narration}` });
    }
  };

  const handleNextGuidedProblem = () => {
    playSound('click');
    const next = generateRandomUnlikeProblem('all');
    applyProblem(next.op, next.a, next.b, null);
  };

  const handleCheckSprint = useCallback(() => {
    if (sprintRevealed) return;
    const parsed = parseMixedFields(sprintWholeIn, sprintNumIn, sprintDenIn);
    if (!parsed.valid || !parsed.fraction) {
      playSound('nudge');
      setSprintFeedback({
        kind: 'err',
        text: 'Enter a numerator and denominator (or whole number) before checking.',
      });
      return;
    }

    if (fractionsEqual(parsed.fraction, sprintSol.simplified)) {
      playSound('correct');
      setSprintRevealed(true);
      setSprintFeedback({ kind: 'ok', text: `Spot on! ${sprintSol.narration}` });
      setSprintStats((prev) => ({
        score: prev.score + 25,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
    } else {
      playSound('nudge');
      setSprintStats((prev) => ({
        ...prev,
        streak: 0,
        attempts: prev.attempts + 1,
      }));
      setSprintFeedback({
        kind: 'err',
        text: getUnlikeDiagnosticFeedback(sprintSol, 'combine', {
          whole: parsed.whole,
          num: parsed.num,
          den: parsed.den,
          fraction: parsed.fraction,
        }),
      });
    }
  }, [sprintRevealed, sprintWholeIn, sprintNumIn, sprintDenIn, sprintSol, playSound]);

  const handleNextSprintProblem = (nextFilter: 'all' | 'proper' | 'mixed' = sprintFilter) => {
    playSound('click');
    const next = generateRandomUnlikeProblem(nextFilter, sprintProblemRef.current.key);
    sprintProblemRef.current = next;
    setSprintProblem(next);
    setSprintWholeIn('');
    setSprintNumIn('');
    setSprintDenIn('');
    setSprintFeedback(null);
    setSprintRevealed(false);
    setActiveField('num');
    updateParams({
      mode: 'sprint',
      op: next.op,
      w1: String(next.a.whole),
      n1: String(next.a.num),
      d1: String(next.a.den),
      w2: String(next.b.whole),
      n2: String(next.b.num),
      d2: String(next.b.den),
      wp: undefined,
    });
  };

  // Mount-once initialization check to populate missing URL params without clobbering external navigation
  const didInitSyncRef = useRef(false);
  useEffect(() => {
    if (didInitSyncRef.current) return;
    didInitSyncRef.current = true;
    const validMode = isValidMode(params.mode);
    const parsed = parseUnlikeFromParams(params);
    const hasAllFields =
      parsed.hasExplicitProblem &&
      params.w1 !== undefined &&
      params.w2 !== undefined;

    if (modeRef.current === 'sprint') {
      if (!validMode || !hasAllFields || params.wp !== undefined) {
        const sp = sprintProblemRef.current;
        updateParams({
          mode: 'sprint',
          op: sp.op,
          w1: String(sp.a.whole),
          n1: String(sp.a.num),
          d1: String(sp.a.den),
          w2: String(sp.b.whole),
          n2: String(sp.b.num),
          d2: String(sp.b.den),
          wp: undefined,
        });
      }
    } else if (!validMode || !hasAllFields || params.wp !== (wpIdRef.current ?? undefined)) {
      updateParams({
        mode: modeRef.current,
        op: opRef.current,
        w1: String(aRef.current.whole),
        n1: String(aRef.current.num),
        d1: String(aRef.current.den),
        w2: String(bRef.current.whole),
        n2: String(bRef.current.num),
        d2: String(bRef.current.den),
        wp: wpIdRef.current ?? undefined,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external URL hash parameter changes cleanly without calling updateParams or playSound
  useEffect(() => {
    const nextMode = parseMode(params.mode);
    if (nextMode !== modeRef.current) {
      modeRef.current = nextMode;
      setMode(nextMode);
      setDemoPlaying(false);
      setGFeedback(null);
      setSprintFeedback(null);
    }

    const parsed = parseUnlikeFromParams(params);
    if (nextMode === 'sprint') {
      if (parsed.hasExplicitProblem) {
        const nextKey = makeUnlikeProblemKey(parsed.op, parsed.a, parsed.b);
        if (nextKey !== sprintProblemRef.current.key) {
          const nextSprint = { key: nextKey, op: parsed.op, a: parsed.a, b: parsed.b };
          sprintProblemRef.current = nextSprint;
          setSprintProblem(nextSprint);
          setSprintWholeIn('');
          setSprintNumIn('');
          setSprintDenIn('');
          setSprintFeedback(null);
          setSprintRevealed(false);
          setActiveField('num');
        }
      }
      return;
    }

    const hasAnyProblemParam =
      params.op !== undefined ||
      params.w1 !== undefined ||
      params.n1 !== undefined ||
      params.d1 !== undefined ||
      params.w2 !== undefined ||
      params.n2 !== undefined ||
      params.d2 !== undefined ||
      params.wp !== undefined;

    if (!parsed.hasExplicitProblem && !parsed.wordProblem && hasAnyProblemParam) {
      return;
    }

    const nextKey = makeUnlikeProblemKey(parsed.op, parsed.a, parsed.b);
    const curKey = makeUnlikeProblemKey(opRef.current, aRef.current, bRef.current);
    const nextWpId = parsed.wordProblem?.id ?? null;

    if (nextKey !== curKey || nextWpId !== wpIdRef.current) {
      opRef.current = parsed.op;
      aRef.current = parsed.a;
      bRef.current = parsed.b;
      wpIdRef.current = nextWpId;
      setOp(parsed.op);
      setA(parsed.a);
      setB(parsed.b);
      setDraftOp(parsed.op);
      setDraftW1(String(parsed.a.whole));
      setDraftN1(String(parsed.a.num));
      setDraftD1(String(parsed.a.den));
      setDraftW2(String(parsed.b.whole));
      setDraftN2(String(parsed.b.num));
      setDraftD2(String(parsed.b.den));
      setDraftErr(null);
      setActiveWordProblem(parsed.wordProblem);
      resetInteractiveProgress();
    }
  }, [
    params.mode,
    params.op,
    params.w1,
    params.n1,
    params.d1,
    params.w2,
    params.n2,
    params.d2,
    params.wp,
    resetInteractiveProgress,
  ]);

  // Register floating Touch Keypad handler for Guided and Sprint
  useEffect(() => {
    if (mode === 'guided' && !gSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleCheckGuidedStep();
          return;
        }
        if (currentGuidedStep.phase !== 'combine') {
          if (key === 'BACKSPACE') setStepInput((v) => v.slice(0, -1));
          else if (key === 'CLEAR') setStepInput('');
          else if (key !== '.') setStepInput((v) => (v.length < 3 ? v + key : v));
          return;
        }
        const updateTarget = (setter: (fn: (v: string) => string) => void) => {
          if (key === 'BACKSPACE') setter((v) => v.slice(0, -1));
          else if (key === 'CLEAR') setter(() => '');
          else if (key !== '.') setter((v) => (v.length < 3 ? v + key : v));
        };
        if (activeField === 'whole') updateTarget(setWholeIn);
        else if (activeField === 'num') updateTarget(setNumIn);
        else updateTarget(setDenIn);
      });
      return () => registerKeypadHandler(null);
    }

    if (mode === 'sprint' && !sprintRevealed) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleCheckSprint();
          return;
        }
        const updateTarget = (setter: (fn: (v: string) => string) => void) => {
          if (key === 'BACKSPACE') setter((v) => v.slice(0, -1));
          else if (key === 'CLEAR') setter(() => '');
          else if (key !== '.') setter((v) => (v.length < 3 ? v + key : v));
        };
        if (activeField === 'whole') updateTarget(setSprintWholeIn);
        else if (activeField === 'num') updateTarget(setSprintNumIn);
        else updateTarget(setSprintDenIn);
      });
      return () => registerKeypadHandler(null);
    }

    registerKeypadHandler(null);
  }, [
    mode,
    gSolved,
    sprintRevealed,
    currentGuidedStep.phase,
    activeField,
    handleCheckGuidedStep,
    handleCheckSprint,
    registerKeypadHandler,
  ]);

  // Speech text synthesis registration (strict priority)
  const exploreSummary = activeWordProblem
    ? `${activeWordProblem.title}: ${activeWordProblem.story} ${solution.narration}`
    : solution.narration;

  const demoNarration =
    demoStep === 0
      ? `Start with ${solution.equationLabel}. The denominators ${solution.a.den} and ${solution.b.den} are unlike, so the pieces are different sizes.`
      : solution.steps[demoStep - 1]?.narration ?? solution.narration;

  const guidedPrompt = gSolved
    ? solution.narration
    : `${currentGuidedStep.promptTitle}. ${currentGuidedStep.promptTip}`;

  const sprintPrompt = `Solve ${sprintSol.equationLabel}. Convert to a common denominator before combining.`;

  const activeSpeechText = useMemo(() => {
    if (mode === 'explore') return exploreSummary;
    if (mode === 'demo') return demoNarration;
    if (mode === 'guided') return gFeedback?.text ?? guidedPrompt;
    return sprintFeedback?.text ?? sprintPrompt;
  }, [mode, exploreSummary, demoNarration, gFeedback, guidedPrompt, sprintFeedback, sprintPrompt]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  // Demo visual props derived from demoStep
  const demoConvertAIndex = solution.steps.findIndex((s) => s.phase === 'convertA') + 1;
  const demoConvertBIndex = solution.steps.findIndex((s) => s.phase === 'convertB') + 1;
  const demoBorrowIndex = solution.steps.findIndex((s) => s.phase === 'borrow') + 1;
  const demoCombineIndex = solution.steps.findIndex((s) => s.phase === 'combine') + 1;

  // Guided visual props derived from guidedStepIdx
  const guidedConvertADone = guidedStepIdx > solution.steps.findIndex((s) => s.phase === 'convertA') || gSolved;
  const guidedConvertBDone = guidedStepIdx > solution.steps.findIndex((s) => s.phase === 'convertB') || gSolved;
  const guidedBorrowIdx = solution.steps.findIndex((s) => s.phase === 'borrow');
  const guidedBorrowDone =
    solution.needsBorrow && ((guidedBorrowIdx >= 0 && guidedStepIdx > guidedBorrowIdx) || gSolved);

  const renderMixedInputGroup = (
    wVal: string,
    nVal: string,
    dVal: string,
    setW: (v: string) => void,
    setN: (v: string) => void,
    setD: (v: string) => void,
    onSubmit: () => void,
    submitLabel: string,
    extraAction?: ReactNode
  ) => (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2">
        <div className="flex flex-col items-center">
          <span className="mb-1 text-[10px] font-bold uppercase text-[var(--ink-soft)]">Whole</span>
          <input
            type="text"
            inputMode="numeric"
            value={wVal}
            onFocus={() => setActiveField('whole')}
            onChange={(e) => setW(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
            placeholder="opt"
            aria-label="Whole number part (optional)"
            className={`tabular-nums h-12 w-14 rounded-xl border-2 bg-white text-center text-lg font-black ${
              activeField === 'whole' ? 'border-teal-700 ring-2 ring-teal-600/20' : 'border-[var(--border-warm)]'
            }`}
          />
        </div>

        <div className="flex flex-col items-center">
          <input
            type="text"
            inputMode="numeric"
            value={nVal}
            onFocus={() => setActiveField('num')}
            onChange={(e) => setN(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
            placeholder="top"
            aria-label="Numerator"
            className={`tabular-nums h-11 w-16 rounded-xl border-2 bg-white text-center text-lg font-black ${
              activeField === 'num' ? 'border-teal-700 ring-2 ring-teal-600/20' : 'border-teal-600/60'
            }`}
          />
          <div className="my-1 h-[3px] w-16 rounded-full bg-slate-800" />
          <input
            type="text"
            inputMode="numeric"
            value={dVal}
            onFocus={() => setActiveField('den')}
            onChange={(e) => setD(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
            placeholder="bot"
            aria-label="Denominator"
            className={`tabular-nums h-11 w-16 rounded-xl border-2 bg-white text-center text-lg font-black ${
              activeField === 'den' ? 'border-teal-700 ring-2 ring-teal-600/20' : 'border-teal-600/60'
            }`}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={onSubmit}
        className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-teal-800"
      >
        {submitLabel}
      </button>
      {extraAction}
    </div>
  );

  const renderProblemBuilderBar = () => (
    <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5">
          {(
            [
              { id: 'add', label: '+ Add' },
              { id: 'sub', label: '− Subtract' },
            ] as Array<{ id: UnlikeOp; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDraftOp(item.id);
                setDraftErr(null);
              }}
              className={`min-h-[44px] rounded-lg px-3 text-xs font-extrabold transition ${
                draftOp === item.id ? 'bg-slate-800 text-white' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 1st Operand */}
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2 py-1">
            <span className="text-[10px] font-extrabold uppercase text-indigo-700">1st</span>
            <input
              type="text"
              inputMode="numeric"
              value={draftW1}
              onChange={(e) => setDraftW1(e.target.value.replace(/[^\d]/g, '').slice(0, 1))}
              aria-label="First whole number"
              placeholder="0"
              className="tabular-nums h-8 w-8 rounded-lg border border-slate-300 text-center text-xs font-black"
            />
            <input
              type="text"
              inputMode="numeric"
              value={draftN1}
              onChange={(e) => setDraftN1(e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
              aria-label="First numerator"
              placeholder="n"
              className="tabular-nums h-8 w-9 rounded-lg border border-indigo-300 text-center text-xs font-black"
            />
            <span className="text-xs font-black text-slate-600">/</span>
            <input
              type="text"
              inputMode="numeric"
              value={draftD1}
              onChange={(e) => setDraftD1(e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
              aria-label="First denominator"
              placeholder="d"
              className="tabular-nums h-8 w-9 rounded-lg border border-indigo-300 text-center text-xs font-black"
            />
          </div>

          <span className="text-sm font-black text-slate-600">{draftOp === 'add' ? '+' : '−'}</span>

          {/* 2nd Operand */}
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2 py-1">
            <span className="text-[10px] font-extrabold uppercase text-amber-700">2nd</span>
            <input
              type="text"
              inputMode="numeric"
              value={draftW2}
              onChange={(e) => setDraftW2(e.target.value.replace(/[^\d]/g, '').slice(0, 1))}
              aria-label="Second whole number"
              placeholder="0"
              className="tabular-nums h-8 w-8 rounded-lg border border-slate-300 text-center text-xs font-black"
            />
            <input
              type="text"
              inputMode="numeric"
              value={draftN2}
              onChange={(e) => setDraftN2(e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
              aria-label="Second numerator"
              placeholder="n"
              className="tabular-nums h-8 w-9 rounded-lg border border-amber-300 text-center text-xs font-black"
            />
            <span className="text-xs font-black text-slate-600">/</span>
            <input
              type="text"
              inputMode="numeric"
              value={draftD2}
              onChange={(e) => setDraftD2(e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
              aria-label="Second denominator"
              placeholder="d"
              className="tabular-nums h-8 w-9 rounded-lg border border-amber-300 text-center text-xs font-black"
            />
          </div>

          <button
            type="button"
            onClick={handleLoadDraft}
            className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white transition hover:bg-teal-800"
          >
            Load Problem
          </button>
        </div>
      </div>

      {draftErr && (
        <div role="status" aria-live="polite" className="mt-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-900">
          {draftErr}
        </div>
      )}
    </div>
  );

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          modeRef.current = m;
          setMode(m);
          setDemoPlaying(false);
          setGFeedback(null);
          setSprintFeedback(null);
          if (m === 'sprint') {
            const sp = sprintProblemRef.current;
            updateParams({
              mode: m,
              op: sp.op,
              w1: String(sp.a.whole),
              n1: String(sp.a.num),
              d1: String(sp.a.den),
              w2: String(sp.b.whole),
              n2: String(sp.b.num),
              d2: String(sp.b.den),
              wp: undefined,
            });
          } else {
            updateParams({
              mode: m,
              op: opRef.current,
              w1: String(aRef.current.whole),
              n1: String(aRef.current.num),
              d1: String(aRef.current.den),
              w2: String(bRef.current.whole),
              n2: String(bRef.current.num),
              d2: String(bRef.current.den),
              wp: wpIdRef.current ?? undefined,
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
        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Add & Subtract Unlike Fractions"
            steps={[
              {
                label: 'Find a Common Denominator',
                detail: 'Split both bars into equal-size pieces using the Least Common Multiple (LCD).',
                roleClass: 'role-indigo',
              },
              {
                label: 'Rewrite Equivalent Fractions',
                detail: 'Multiply top and bottom of each fraction by the same factor so denominators match.',
                roleClass: 'role-amber',
              },
              {
                label: 'Combine & Simplify',
                detail: 'Add or subtract the numerators (regroup 1 whole if needed) and simplify.',
                roleClass: 'role-emerald',
              },
            ]}
            commonMistake="Never add or subtract denominators straight across! Only combine numerators after the pieces are the same size."
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              mode === 'sprint'
                ? {
                    kind: 'fractions-unlike',
                    op: sprintProblem.op,
                    aLabel: sprintSol.aLabel,
                    bLabel: sprintSol.bLabel,
                  }
                : {
                    kind: 'fractions-unlike',
                    op,
                    aLabel: solution.aLabel,
                    bLabel: solution.bLabel,
                  }
            )}
          />
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets & Word Problem Quick Strip (Explore, Demo, Guided) */}
        {mode !== 'sprint' && (
          <div className="mb-3 space-y-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
              {UNLIKE_PRESETS.map((p) => {
                const isSelected =
                  !activeWordProblem &&
                  op === p.op &&
                  a.whole === p.a.whole &&
                  a.num === p.a.num &&
                  a.den === p.a.den &&
                  b.whole === p.b.whole &&
                  b.num === p.b.num &&
                  b.den === p.b.den;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      applyProblem(p.op, p.a, p.b, null);
                    }}
                    className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold transition ${
                      isSelected
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:border-teal-600/40'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-extrabold uppercase text-indigo-800">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                5.NF.A.2 Stories:
              </span>
              {UNLIKE_WORD_PROBLEMS.map((wp) => {
                const isSelected = activeWordProblem?.id === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      applyProblem(wp.op, wp.a, wp.b, wp);
                    }}
                    className={`min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold transition ${
                      isSelected
                        ? 'border-indigo-700 bg-indigo-700 text-white'
                        : 'border-indigo-200 bg-indigo-50/70 text-indigo-900 hover:bg-indigo-100'
                    }`}
                  >
                    {wp.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Word Problem Story Banner */}
        {mode !== 'sprint' && activeWordProblem && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs font-semibold text-indigo-950 sm:text-sm">
            <div className="min-w-0 flex-1">
              <span className="mr-1.5 font-black text-indigo-800">{activeWordProblem.title}:</span>
              {activeWordProblem.story}
            </div>
            <SpeakButton text={activeWordProblem.story} />
          </div>
        )}

        {/* EXPLORE MODE */}
        {mode === 'explore' && (
          <div className="space-y-4">
            {renderProblemBuilderBar()}

            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
              <div className="min-w-0">
                <FractionSplitterBarsSvg
                  solution={solution}
                  splitA={splitA}
                  splitB={splitB}
                  showConversion={true}
                  showBorrow={splitA * a.den === splitB * b.den}
                  showResult={splitA * a.den === splitB * b.den}
                  interactive={true}
                  onSplitAChange={setSplitA}
                  onSplitBChange={setSplitB}
                  onSnapToLcd={() => {
                    playSound('step');
                    setSplitA(solution.aScale);
                    setSplitB(solution.bScale);
                  }}
                />
              </div>

              <div className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5">
                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                    Equivalent Equation Bridge
                  </div>
                  <div className="tabular-nums rounded-xl border border-[var(--border-warm)] bg-white p-3 text-center">
                    <div className="text-sm font-bold text-[var(--ink-soft)]">{solution.equationLabel}</div>
                    <div className="mt-1 text-lg font-black text-[var(--ink)] sm:text-xl">
                      {solution.a.whole > 0 ? `${solution.a.whole} ` : ''}
                      <span className="text-indigo-700">
                        {solution.aEquivNum}/{solution.lcd}
                      </span>{' '}
                      {op === 'add' ? '+' : '−'}{' '}
                      {solution.b.whole > 0 ? `${solution.b.whole} ` : ''}
                      <span className="text-amber-700">
                        {solution.bEquivNum}/{solution.lcd}
                      </span>{' '}
                      = <span className="text-emerald-700">{solution.formattedAnswer}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                    <div className="rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2">
                      <span className="font-black text-indigo-800">1. Common Denominator:</span>{' '}
                      LCM({a.den}, {b.den}) = <span className="tabular-nums font-black">{solution.lcd}</span>
                    </div>
                    <div className="rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2">
                      <span className="font-black text-slate-800">2. Equivalent Parts:</span>{' '}
                      <span className="tabular-nums">
                        {a.num}/{a.den} × {solution.aScale}/{solution.aScale} = {solution.aEquivNum}/{solution.lcd}
                      </span>{' '}
                      and{' '}
                      <span className="tabular-nums">
                        {b.num}/{b.den} × {solution.bScale}/{solution.bScale} = {solution.bEquivNum}/{solution.lcd}
                      </span>
                    </div>
                    {solution.needsBorrow && (
                      <div className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-indigo-950">
                        <span className="font-black">3. Regroup (Borrow):</span> Trade 1 whole = {solution.lcd}/
                        {solution.lcd} so {a.whole} {solution.aEquivNum}/{solution.lcd} becomes{' '}
                        {solution.aAfterBorrowWhole} {solution.aAfterBorrowNum}/{solution.lcd}.
                      </div>
                    )}
                    {solution.needsCarry && (
                      <div className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-indigo-950">
                        <span className="font-black">3. Regroup (Carry):</span> {solution.rawFracNumResult}/
                        {solution.lcd} ≥ 1 whole, so carry {solution.lcd}/{solution.lcd} = +1 into wholes.
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-950 sm:text-sm">
                  <span>{exploreSummary}</span>
                  <SpeakButton text={exploreSummary} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DEMO MODE */}
        {mode === 'demo' && (
          <div className="space-y-4">
            {renderProblemBuilderBar()}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep((p) => Math.max(0, p - 1));
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= solution.steps.length}
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep((p) => Math.min(solution.steps.length, p + 1));
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (demoStep >= solution.steps.length) setDemoStep(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold"
                >
                  {demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {demoPlaying ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  aria-label="Reset demo steps"
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep(0);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as SpeedKey[]).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setDemoSpeed(spd)}
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 capitalize ${
                        demoSpeed === spd ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {spd}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / {solution.steps.length}
                </span>
              </div>
            </div>

            <div className="flex items-start justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-semibold text-teal-950 sm:text-sm">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            <FractionSplitterBarsSvg
              solution={solution}
              splitA={demoStep >= demoConvertAIndex ? solution.aScale : 1}
              splitB={demoStep >= demoConvertBIndex ? solution.bScale : 1}
              showConversion={demoStep >= demoConvertAIndex}
              showBorrow={solution.needsBorrow && demoStep >= demoBorrowIndex}
              showResult={demoStep >= demoCombineIndex}
            />
          </div>
        )}

        {/* GUIDED BUILDER MODE */}
        {mode === 'guided' && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                Step {Math.min(guidedStepIdx + 1, solution.steps.length)} of {solution.steps.length} ·{' '}
                {currentGuidedStep.label}
              </div>
              <div className="tabular-nums mt-1 text-3xl font-black text-[var(--ink)] sm:text-4xl">
                {solution.equationLabel} ={' '}
                <span className="text-emerald-700">{gSolved ? solution.formattedAnswer : '?'}</span>
              </div>
            </div>

            <FractionSplitterBarsSvg
              solution={solution}
              splitA={guidedConvertADone ? solution.aScale : 1}
              splitB={guidedConvertBDone ? solution.bScale : 1}
              showConversion={guidedConvertADone}
              showBorrow={guidedBorrowDone}
              showResult={gSolved}
            />

            {!gSolved ? (
              <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-black text-teal-950">{currentGuidedStep.promptTitle}</div>
                    <div className="mt-0.5 text-xs font-semibold text-teal-900">{currentGuidedStep.promptTip}</div>
                  </div>
                  <SpeakButton text={guidedPrompt} />
                </div>

                {currentGuidedStep.phase !== 'combine' ? (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {currentGuidedStep.phase === 'convertA' && (
                      <span className="tabular-nums text-base font-black text-indigo-800">
                        {a.num}/{a.den} = ?/{solution.lcd}
                      </span>
                    )}
                    {currentGuidedStep.phase === 'convertB' && (
                      <span className="tabular-nums text-base font-black text-amber-800">
                        {b.num}/{b.den} = ?/{solution.lcd}
                      </span>
                    )}
                    {currentGuidedStep.phase === 'borrow' && (
                      <span className="tabular-nums text-base font-black text-indigo-800">
                        {a.whole} {solution.aEquivNum}/{solution.lcd} = {solution.aAfterBorrowWhole} ?/{solution.lcd}
                      </span>
                    )}
                    <input
                      type="text"
                      inputMode="numeric"
                      value={stepInput}
                      onChange={(e) => setStepInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleCheckGuidedStep()}
                      placeholder="?"
                      aria-label={currentGuidedStep.promptTitle}
                      className="tabular-nums h-11 w-24 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                    />
                    <button
                      type="button"
                      onClick={handleCheckGuidedStep}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white transition hover:bg-teal-800"
                    >
                      Check Step
                    </button>
                    <button
                      type="button"
                      onClick={handleShowGuidedStep}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 text-xs font-extrabold text-[var(--ink)] hover:bg-amber-50"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                      Show Step
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {renderMixedInputGroup(
                      wholeIn,
                      numIn,
                      denIn,
                      setWholeIn,
                      setNumIn,
                      setDenIn,
                      handleCheckGuidedStep,
                      'Check Answer'
                    )}
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={handleShowGuidedStep}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 text-xs font-extrabold text-[var(--ink)] hover:bg-amber-50"
                      >
                        <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                        Show Step
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleNextGuidedProblem}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-800"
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
                className={`flex items-start justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                  gFeedback.kind === 'ok'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : gFeedback.kind === 'info'
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-950'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <div className="min-w-0 flex-1">
                  {gFeedback.kind === 'ok' && <CheckCircle2 className="mr-1.5 inline h-4 w-4 text-emerald-700" />}
                  {gFeedback.text}
                </div>
                <SpeakButton text={gFeedback.text} />
              </div>
            )}
          </div>
        )}

        {/* SPRINT MODE */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'proper', label: 'Proper Fractions' },
                  { id: 'mixed', label: 'Mixed Numbers' },
                ] as Array<{ id: 'all' | 'proper' | 'mixed'; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setSprintFilter(f.id);
                    handleNextSprintProblem(f.id);
                  }}
                  className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                    sprintFilter === f.id
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="text-center">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-800">
                <span>Solve with a common denominator</span>
                <SpeakButton text={sprintPrompt} />
              </div>
              <div className="tabular-nums mt-1 text-3xl font-black text-[var(--ink)] sm:text-4xl">
                {sprintSol.equationLabel} ={' '}
                <span className="text-emerald-700">{sprintRevealed ? sprintSol.formattedAnswer : '?'}</span>
              </div>
            </div>

            {(sprintRevealed || sprintFeedback?.kind === 'err') && (
              <FractionSplitterBarsSvg
                solution={sprintSol}
                splitA={sprintSol.aScale}
                splitB={sprintSol.bScale}
                showConversion={true}
                showBorrow={sprintSol.needsBorrow}
                showResult={sprintRevealed}
              />
            )}

            {!sprintRevealed ? (
              renderMixedInputGroup(
                sprintWholeIn,
                sprintNumIn,
                sprintDenIn,
                setSprintWholeIn,
                setSprintNumIn,
                setSprintDenIn,
                handleCheckSprint,
                'Check',
                <button
                  type="button"
                  onClick={() => handleNextSprintProblem()}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
                >
                  New Problem
                </button>
              )
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => handleNextSprintProblem()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-800"
                >
                  <Dices className="h-4 w-4" />
                  Next Problem →
                </button>
              </div>
            )}

            {sprintFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-start justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                  sprintFeedback.kind === 'ok'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <div className="min-w-0 flex-1">
                  {sprintFeedback.kind === 'ok' && <CheckCircle2 className="mr-1.5 inline h-4 w-4 text-emerald-700" />}
                  {sprintFeedback.text}
                </div>
                <SpeakButton text={sprintFeedback.text} />
              </div>
            )}
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
