import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CornerUpRight,
  Dices,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { buildDecimalsDivideWorksheet } from './worksheet.ts';
import {
  DECIMAL_DIV_PRESETS,
  generateDecimalDivisionProblem,
  getDecimalDivisionFeedback,
  solveDecimalDivision,
  validateDecimalDivision,
  type DecimalDivisionSolution,
} from '../../math/decimalsDivide.ts';
import { decimalsEqual } from '../../math/decimalsPlaceValue.ts';
import { MultiplesHelper } from '../box-division/MultiplesHelper.tsx';
import { DecimalBoxBoard, type DecBoxVis } from './components/DecimalBoxBoard.tsx';
import { DivisorShiftBanner } from './components/DivisorShiftBanner.tsx';
import { EqualShareGrid } from './components/EqualShareGrid.tsx';

const DIV_COLOR_KEY: ColorKeyItem[] = [
  { label: 'Dividend', swatchClass: 'role-slate' },
  { label: 'Divisor', swatchClass: 'role-amber' },
  { label: 'Quotient', swatchClass: 'role-emerald' },
  { label: 'Product', swatchClass: 'role-rose' },
  { label: 'Carry / Annex 0', swatchClass: 'role-indigo' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = { slow: 2300, normal: 1500, fast: 850 };

interface DecimalsDivideStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function buildVisibility(solution: DecimalDivisionSolution, count: number): DecBoxVis[] {
  const vis: DecBoxVis[] = solution.boxes.map(() => ({
    showQuotient: false,
    showCarryIn: false,
    showProduct: false,
    showRemainder: false,
    showCarryOutArrow: false,
  }));
  for (let i = 0; i < Math.min(count, solution.steps.length); i++) {
    const s = solution.steps[i];
    if (s.phase === 'shift' || s.boxIndex < 0) continue;
    const col = vis[s.boxIndex];
    if (s.phase === 'divide') col.showQuotient = true;
    if (s.phase === 'multiply') col.showProduct = true;
    if (s.phase === 'subtract') col.showRemainder = true;
    if (s.phase === 'bringUp') {
      col.showCarryOutArrow = true;
      if (vis[s.boxIndex + 1]) vis[s.boxIndex + 1].showCarryIn = true;
    }
  }
  return vis;
}

function isValidMode(raw?: string): raw is StudioMode {
  return raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint';
}

function parseMode(raw?: string): StudioMode {
  return isValidMode(raw) ? raw : 'guided';
}

export function DecimalsDivideStudio({ params, updateParams }: DecimalsDivideStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildDecimalsDivideWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));

  const initSol = useMemo(() => {
    if (params.a && params.b && validateDecimalDivision(params.a, params.b).valid) {
      return solveDecimalDivision(params.a, params.b);
    }
    return null;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [dividendStr, setDividendStr] = useState(initSol ? initSol.originalDividendStr : '7.68');
  const [divisorStr, setDivisorStr] = useState(initSol ? initSol.originalDivisorStr : '4');
  const [draftA, setDraftA] = useState(dividendStr);
  const [draftB, setDraftB] = useState(divisorStr);
  const [draftErr, setDraftErr] = useState<string | null>(null);
  const [showMultiples, setShowMultiples] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  );
  const [showShareGrid, setShowShareGrid] = useState(true);

  const solution = useMemo(() => solveDecimalDivision(dividendStr, divisorStr), [dividendStr, divisorStr]);

  // Explore state
  const [exploreVis, setExploreVis] = useState<DecBoxVis[]>(() =>
    solution.boxes.map(() => ({
      showQuotient: false,
      showCarryIn: false,
      showProduct: false,
      showRemainder: false,
      showCarryOutArrow: false,
    }))
  );
  const [spotlightFactor, setSpotlightFactor] = useState<number | null>(null);

  // Demo state
  const [demoStepIdx, setDemoStepIdx] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');

  // Guided state
  const [guidedStepIdx, setGuidedStepIdx] = useState(0);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [guidedFinalShown, setGuidedFinalShown] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintKind, setSprintKind] = useState<'mixed' | 'whole' | 'decimal'>('mixed');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState(() => {
    if (parseMode(params.mode) === 'sprint' && initSol) {
      return {
        key: `${initSol.originalDividendStr}|${initSol.originalDivisorStr}`,
        dividend: initSol.originalDividendStr,
        divisor: initSol.originalDivisorStr,
        kind: (initSol.needsShift ? 'decimal' : 'whole') as 'whole' | 'decimal',
      };
    }
    return generateDecimalDivisionProblem({ kind: 'mixed' });
  });
  const sprintSol = useMemo(
    () => solveDecimalDivision(sprintProblem.dividend, sprintProblem.divisor),
    [sprintProblem]
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintStatus, setSprintStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintRevealed, setSprintRevealed] = useState(false);
  const [sprintPeek, setSprintPeek] = useState(false);

  const modeRef = useRef<StudioMode>(mode);
  const dividendRef = useRef(dividendStr);
  const divisorRef = useRef(divisorStr);
  const sprintProblemRef = useRef(sprintProblem);

  modeRef.current = mode;
  dividendRef.current = dividendStr;
  divisorRef.current = divisorStr;
  sprintProblemRef.current = sprintProblem;

  const resetProgress = useCallback((sol: DecimalDivisionSolution) => {
    setExploreVis(
      sol.boxes.map(() => ({
        showQuotient: false,
        showCarryIn: false,
        showProduct: false,
        showRemainder: false,
        showCarryOutArrow: false,
      }))
    );
    setSpotlightFactor(null);
    setDemoStepIdx(0);
    setDemoPlaying(false);
    setGuidedStepIdx(0);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedFinalShown(false);
  }, []);

  const applyProblem = useCallback(
    (a: string, b: string) => {
      const check = validateDecimalDivision(a, b);
      if (!check.valid) {
        playSound('nudge');
        setDraftErr(check.error ?? 'Check your numbers.');
        return;
      }
      const sol = solveDecimalDivision(a, b);
      const normA = sol.originalDividendStr;
      const normB = sol.originalDivisorStr;
      dividendRef.current = normA;
      divisorRef.current = normB;
      setDividendStr(normA);
      setDivisorStr(normB);
      setDraftA(normA);
      setDraftB(normB);
      setDraftErr(null);
      resetProgress(sol);
      updateParams({ a: normA, b: normB });
    },
    [playSound, resetProgress, updateParams]
  );

  // Demo playback & keyboard arrows
  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStepIdx >= solution.steps.length) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      setDemoStepIdx((p) => {
        const next = Math.min(solution.steps.length, p + 1);
        playSound(next === solution.steps.length ? 'complete' : 'step');
        return next;
      });
    }, SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStepIdx, solution.steps.length, demoSpeed, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKey = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStepIdx((p) => Math.min(solution.steps.length, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStepIdx((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, solution.steps.length]);

  const guidedComplete = guidedStepIdx >= solution.steps.length;
  const activeGuidedStep = !guidedComplete ? solution.steps[guidedStepIdx] : null;
  const demoActiveStep =
    demoStepIdx > 0 && demoStepIdx < solution.steps.length ? solution.steps[demoStepIdx - 1] : null;
  const demoAwaitingShift = solution.needsShift && demoStepIdx === 0;
  const guidedAwaitingShift = solution.needsShift && activeGuidedStep?.phase === 'shift';

  const handleGuidedCheck = useCallback(
    (overrideShift?: number) => {
      if (!activeGuidedStep) return;

      if (activeGuidedStep.phase === 'shift') {
        if (overrideShift === activeGuidedStep.expectedValue) {
          playSound('correct');
          setGuidedFeedback({ kind: 'success', text: activeGuidedStep.narration });
          setGuidedStepIdx((p) => p + 1);
        } else {
          playSound('nudge');
          setGuidedFeedback({
            kind: 'error',
            text: getDecimalDivisionFeedback(activeGuidedStep, overrideShift ?? 0),
          });
        }
        return;
      }

      if (activeGuidedStep.phase === 'bringUp') {
        playSound('step');
        setGuidedFeedback({
          kind: 'success',
          text:
            activeGuidedStep.remainder === 0
              ? `No leftover (0) to carry — moved straight to ${activeGuidedStep.targetPlaceLabel} (${activeGuidedStep.nextWorkingValue}).`
              : `Carried ${activeGuidedStep.remainder} up to ${activeGuidedStep.targetPlaceLabel} to make ${activeGuidedStep.nextWorkingValue}!`,
        });
        setGuidedStepIdx((p) => p + 1);
        setGuidedInput('');
        return;
      }

      if (!guidedInput.trim()) return;
      const val = Number.parseInt(guidedInput.trim(), 10);
      if (val === activeGuidedStep.expectedValue) {
        playSound(guidedStepIdx + 1 === solution.steps.length ? 'complete' : 'correct');
        setGuidedFeedback({ kind: 'success', text: activeGuidedStep.narration });
        setGuidedStepIdx((p) => p + 1);
        setGuidedInput('');
        window.setTimeout(() => guidedInputRef.current?.focus(), 40);
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'error', text: getDecimalDivisionFeedback(activeGuidedStep, val) });
      }
    },
    [activeGuidedStep, guidedInput, guidedStepIdx, solution.steps.length, playSound]
  );

  const handleGuidedMultipleClick = (factor: number, product: number) => {
    if (!activeGuidedStep) return;
    playSound('click');
    if (activeGuidedStep.phase === 'divide') {
      setGuidedInput(String(factor));
      setGuidedFeedback({
        kind: 'info',
        text: `Selected ${solution.shiftedDivisor} × ${factor} = ${product}. Press Check!`,
      });
      guidedInputRef.current?.focus();
    } else if (activeGuidedStep.phase === 'multiply') {
      setGuidedInput(String(product));
      setGuidedFeedback({
        kind: 'info',
        text: `Selected ${solution.shiftedDivisor} × ${factor} = ${product}. Press Check!`,
      });
      guidedInputRef.current?.focus();
    } else {
      setSpotlightFactor((prev) => (prev === factor ? null : factor));
    }
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintRevealed || !sprintInput.trim()) return;
    if (decimalsEqual(sprintInput, sprintSol.quotientCompact)) {
      playSound('correct');
      setSprintStats((prev) => ({
        score: prev.score + 30,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
      setSprintStatus({ kind: 'ok', text: `Exact! Check: ${sprintSol.multiplicationCheck} ✓` });
      setSprintRevealed(true);
    } else {
      playSound('nudge');
      setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
      setSprintStatus({
        kind: 'err',
        text: sprintSol.needsShift
          ? `Shift both numbers ×${sprintSol.shiftFactor} first (${sprintSol.shiftedDividendStr} ÷ ${sprintSol.shiftedDivisor}), then check decimal placement!`
          : `Float the decimal point straight up above ${sprintSol.originalDividendStr} and check ${sprintSol.shiftedDivisor} × your answer.`,
      });
    }
  }, [sprintRevealed, sprintInput, sprintSol, playSound]);

  const nextSprintProblem = (kind: 'mixed' | 'whole' | 'decimal' = sprintKind) => {
    playSound('click');
    const next = generateDecimalDivisionProblem({ kind, prevKey: sprintProblemRef.current.key });
    sprintProblemRef.current = next;
    setSprintProblem(next);
    setSprintInput('');
    setSprintStatus(null);
    setSprintRevealed(false);
    updateParams({ mode: 'sprint', a: next.dividend, b: next.divisor });
  };

  useEffect(() => {
    if (mode === 'guided' && activeGuidedStep && activeGuidedStep.phase !== 'shift' && activeGuidedStep.phase !== 'bringUp') {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 4 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'sprint' && !sprintRevealed) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key === '.') setSprintInput((v) => (v.includes('.') ? v : v + '.'));
        else setSprintInput((v) => (v.length < 7 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, activeGuidedStep, sprintRevealed, handleGuidedCheck, handleSprintCheck, registerKeypadHandler]);

  const demoVis = useMemo(() => buildVisibility(solution, demoStepIdx), [solution, demoStepIdx]);
  const guidedVis = useMemo(() => buildVisibility(solution, guidedStepIdx), [solution, guidedStepIdx]);
  const allShownVis = useMemo(
    () =>
      solution.boxes.map(() => ({
        showQuotient: true,
        showCarryIn: true,
        showProduct: true,
        showRemainder: true,
        showCarryOutArrow: true,
      })),
    [solution.boxes]
  );

  // Mount-once initialization check to populate missing URL params without clobbering external navigation
  const didInitSyncRef = useRef(false);
  useEffect(() => {
    if (didInitSyncRef.current) return;
    didInitSyncRef.current = true;
    const validMode = isValidMode(params.mode);
    const validProblem = Boolean(params.a && params.b && validateDecimalDivision(params.a, params.b).valid);

    if (modeRef.current === 'sprint') {
      if (!validMode || !validProblem) {
        const sp = sprintProblemRef.current;
        updateParams({ mode: 'sprint', a: sp.dividend, b: sp.divisor });
      }
    } else if (!validMode || !validProblem) {
      updateParams({ mode: modeRef.current, a: dividendRef.current, b: divisorRef.current });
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
    }

    const hasValidParams = Boolean(params.a && params.b && validateDecimalDivision(params.a, params.b).valid);
    if (nextMode === 'sprint') {
      if (hasValidParams) {
        const sol = solveDecimalDivision(params.a!, params.b!);
        const normA = sol.originalDividendStr;
        const normB = sol.originalDivisorStr;
        if (
          !decimalsEqual(normA, sprintProblemRef.current.dividend) ||
          !decimalsEqual(normB, sprintProblemRef.current.divisor)
        ) {
          const nextSprint = {
            key: `${normA}|${normB}`,
            dividend: normA,
            divisor: normB,
            kind: (sol.needsShift ? 'decimal' : 'whole') as 'whole' | 'decimal',
          };
          sprintProblemRef.current = nextSprint;
          setSprintProblem(nextSprint);
          setSprintInput('');
          setSprintStatus(null);
          setSprintRevealed(false);
        }
      }
      return;
    }

    if (hasValidParams) {
      const sol = solveDecimalDivision(params.a!, params.b!);
      const normA = sol.originalDividendStr;
      const normB = sol.originalDivisorStr;
      if (!decimalsEqual(normA, dividendRef.current) || !decimalsEqual(normB, divisorRef.current)) {
        dividendRef.current = normA;
        divisorRef.current = normB;
        setDividendStr(normA);
        setDivisorStr(normB);
        setDraftA(normA);
        setDraftB(normB);
        setDraftErr(null);
        resetProgress(sol);
      }
    } else if (params.a === undefined && params.b === undefined) {
      if (!decimalsEqual('7.68', dividendRef.current) || !decimalsEqual('4', divisorRef.current)) {
        const sol = solveDecimalDivision('7.68', '4');
        dividendRef.current = '7.68';
        divisorRef.current = '4';
        setDividendStr('7.68');
        setDivisorStr('4');
        setDraftA('7.68');
        setDraftB('4');
        setDraftErr(null);
        resetProgress(sol);
      }
    }
  }, [params.mode, params.a, params.b, resetProgress]);

  // Read Aloud speech registration (priority: feedback > demoNarration > guidedPrompt > exploreSummary)
  const feedbackSpeech =
    mode === 'guided' ? (guidedFeedback?.text ?? null) : mode === 'sprint' ? (sprintStatus?.text ?? null) : null;
  const demoNarration =
    mode === 'demo'
      ? demoStepIdx >= solution.steps.length
        ? `Complete! Check: ${solution.multiplicationCheck}`
        : demoStepIdx === 0
          ? solution.needsShift
            ? `First we'll multiply both numbers by ${solution.shiftFactor} so the divisor is a whole number.`
            : `Float the decimal point straight up into the quotient! Click Next Step (or →) to start.`
          : solution.steps[demoStepIdx - 1].narration
      : null;
  const guidedOrSprintPrompt =
    mode === 'guided'
      ? !guidedComplete && activeGuidedStep
        ? activeGuidedStep.promptTitle
        : guidedComplete && guidedFinalShown
          ? `${solution.originalDividendStr} ÷ ${solution.originalDivisorStr} = ${solution.quotientCompact}`
          : guidedComplete
            ? 'All decimal boxes complete! Click See Final Answer.'
            : null
      : mode === 'sprint'
        ? `${sprintSol.originalDividendStr} ÷ ${sprintSol.originalDivisorStr} = ?`
        : null;
  const exploreSummary =
    mode === 'explore'
      ? `Exploring ${solution.originalDividendStr} ÷ ${solution.originalDivisorStr}${
          solution.needsShift
            ? ` (shift ×${solution.shiftFactor} to ${solution.shiftedDividendStr} ÷ ${solution.shiftedDivisor})`
            : ''
        }.`
      : null;

  const activeSpeechText = feedbackSpeech ?? demoNarration ?? guidedOrSprintPrompt ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const renderPresetsAndInputs = () => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-0.5 shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)] sm:text-xs">
          Presets:
        </span>
        {DECIMAL_DIV_PRESETS.map((p) => {
          const active = dividendStr === p.dividend && divisorStr === p.divisor;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                playSound('click');
                applyProblem(p.dividend, p.divisor);
              }}
              className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                active
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
              }`}
            >
              {p.label}{' '}
              <span className={`text-[10px] ${active ? 'text-teal-100' : 'text-[var(--ink-soft)]'}`}>
                ({p.tag})
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <input
            type="text"
            inputMode="decimal"
            value={draftA}
            onChange={(e) => setDraftA(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyProblem(draftA, draftB)}
            aria-label="Decimal dividend"
            className="tabular-nums h-10 w-20 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black sm:h-9"
          />
          <span className="font-black text-[var(--ink-soft)]">÷</span>
          <input
            type="text"
            inputMode="decimal"
            value={draftB}
            onChange={(e) => setDraftB(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyProblem(draftA, draftB)}
            aria-label="Whole or decimal divisor"
            className="tabular-nums h-10 w-20 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black sm:h-9"
          />
          <button
            type="button"
            onClick={() => applyProblem(draftA, draftB)}
            className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
          >
            Load
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = generateDecimalDivisionProblem({ kind: 'mixed', prevKey: `${dividendStr}|${divisorStr}` });
              applyProblem(next.dividend, next.divisor);
            }}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold"
          >
            <Dices className="h-3.5 w-3.5 text-indigo-600" />
            Random
          </button>
          <button
            type="button"
            onClick={() => setShowMultiples((v) => !v)}
            className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
              showMultiples ? 'border-amber-400 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
            }`}
          >
            Easy Multiples
          </button>
        </div>
      </div>

      {draftErr && (
        <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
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
          if (m === 'sprint') {
            const sp = sprintProblemRef.current;
            updateParams({ mode: m, a: sp.dividend, b: sp.divisor });
          } else {
            updateParams({ mode: m, a: dividendRef.current, b: divisorRef.current });
          }
        }}
        colorKey={DIV_COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card rounded-3xl p-3 sm:p-5">
        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="How Decimal Box Division Works"
            steps={[
              {
                label: 'Make Divisor Whole',
                detail: 'If the divisor is a decimal, multiply BOTH numbers by 10 or 100 first.',
                roleClass: 'role-amber',
              },
              {
                label: 'Float the Decimal Up',
                detail: 'Line up the quotient decimal point straight above the shifted dividend.',
                roleClass: 'role-emerald',
              },
              {
                label: 'Divide & Annex Zeros',
                detail: 'Divide, multiply, subtract, and annex .00 if a remainder needs sharing.',
                roleClass: 'role-indigo',
              },
            ]}
            commonMistake="Don't shift only the divisor — always multiply both dividend and divisor by the same power of 10!"
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem({
              kind: 'decimals-divide',
              dividend: mode === 'sprint' ? sprintProblem.dividend : dividendStr,
              divisor: mode === 'sprint' ? sprintProblem.divisor : divisorStr,
            })}
          />
        </div>

        {/* ==================== MODE 1: EXPLORE ==================== */}
        {mode === 'explore' && (
          <div className="space-y-4">
            {renderPresetsAndInputs()}

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setExploreVis(allShownVis)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900"
              >
                <Eye className="h-3.5 w-3.5" />
                Reveal All
              </button>
              <button
                type="button"
                onClick={() => resetProgress(solution)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold"
              >
                <EyeOff className="h-3.5 w-3.5" />
                Hide All
              </button>
              {solution.equalShareEligible && (
                <button
                  type="button"
                  onClick={() => setShowShareGrid((v) => !v)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    showShareGrid ? 'border-teal-400 bg-teal-50 text-teal-900' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  Equal-Share Grid
                </button>
              )}
            </div>

            {solution.needsShift && <DivisorShiftBanner solution={solution} shifted={true} />}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-semibold text-[var(--ink-muted)]">
              <span>{exploreSummary}</span>
              <SpeakButton text={exploreSummary} />
            </div>

            <div className={`grid gap-4 ${showMultiples ? 'lg:grid-cols-[minmax(0,1fr)_220px]' : ''}`}>
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 sm:p-6">
                <DecimalBoxBoard
                  solution={solution}
                  visibility={exploreVis}
                  onToggleCell={(boxIdx, cell) => {
                    playSound('click');
                    setExploreVis((prev) =>
                      prev.map((c, i) => {
                        if (i !== boxIdx) return c;
                        if (cell === 'quotient') return { ...c, showQuotient: !c.showQuotient };
                        if (cell === 'product') return { ...c, showProduct: !c.showProduct };
                        if (cell === 'remainder') return { ...c, showRemainder: !c.showRemainder };
                        return { ...c, showCarryIn: !c.showCarryIn };
                      })
                    );
                  }}
                />
              </div>
              {showMultiples && (
                <MultiplesHelper
                  divisor={solution.shiftedDivisor}
                  mode="demo"
                  spotlightFactor={spotlightFactor}
                  onSelectRow={(f) => setSpotlightFactor((p) => (p === f ? null : f))}
                  onHide={() => setShowMultiples(false)}
                />
              )}
            </div>

            {showShareGrid && solution.equalShareEligible && <EqualShareGrid solution={solution} />}
          </div>
        )}

        {/* ==================== MODE 2: DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            {renderPresetsAndInputs()}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStepIdx === 0}
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStepIdx((p) => Math.max(0, p - 1));
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={demoStepIdx >= solution.steps.length}
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStepIdx((p) => Math.min(solution.steps.length, p + 1));
                    playSound('step');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (demoStepIdx >= solution.steps.length) setDemoStepIdx(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    demoPlaying ? 'border-amber-500 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {demoPlaying ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStepIdx(0);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as SpeedKey[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDemoSpeed(s)}
                      className={`min-h-[44px] rounded-md px-2.5 py-1 capitalize ${demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStepIdx} / {solution.steps.length}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>
                {demoStepIdx >= solution.steps.length
                  ? `Complete! Check: ${solution.multiplicationCheck} ✓`
                  : demoNarration}
              </span>
              <SpeakButton text={demoNarration} />
            </div>

            {solution.needsShift && (
              <DivisorShiftBanner solution={solution} shifted={demoStepIdx >= 1} />
            )}

            <div className={`grid gap-4 ${showMultiples && !demoAwaitingShift ? 'lg:grid-cols-[minmax(0,1fr)_220px]' : ''}`}>
              <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 sm:p-6">
                {demoAwaitingShift ? (
                  <div className="flex min-h-[160px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-8 text-center">
                    <div className="text-sm font-extrabold text-indigo-950 sm:text-base">
                      Shift both numbers first to make the divisor a whole number!
                    </div>
                    <p className="mt-1 text-xs font-medium text-indigo-900">
                      Click <strong>Next Step</strong> to see the shifted division boxes.
                    </p>
                  </div>
                ) : (
                  <DecimalBoxBoard
                    solution={solution}
                    visibility={demoVis}
                    activeBoxIndex={demoActiveStep && demoActiveStep.boxIndex >= 0 ? demoActiveStep.boxIndex : null}
                    activePhase={demoActiveStep ? demoActiveStep.phase : null}
                  />
                )}
              </div>
              {showMultiples && !demoAwaitingShift && (
                <MultiplesHelper
                  divisor={solution.shiftedDivisor}
                  mode="demo"
                  spotlightFactor={spotlightFactor}
                  onSelectRow={(f) => setSpotlightFactor((p) => (p === f ? null : f))}
                  onHide={() => setShowMultiples(false)}
                />
              )}
            </div>

            {demoStepIdx >= solution.steps.length && solution.equalShareEligible && (
              <EqualShareGrid solution={solution} />
            )}
          </div>
        )}

        {/* ==================== MODE 3: GUIDED BUILDER ==================== */}
        {mode === 'guided' && (
          <div className="space-y-4">
            {renderPresetsAndInputs()}

            {solution.needsShift && (
              <DivisorShiftBanner
                solution={solution}
                shifted={activeGuidedStep?.phase !== 'shift'}
              />
            )}

            <div className={`grid gap-3 sm:gap-4 ${showMultiples && !guidedAwaitingShift ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
              <div className="min-w-0 space-y-3">
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-2.5 sm:p-6">
                  {guidedAwaitingShift ? (
                    <div className="flex min-h-[160px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-8 text-center">
                      <div className="text-sm font-extrabold text-indigo-950 sm:text-base">
                        First, multiply both numbers by 10 or 100 below!
                      </div>
                      <p className="mt-1 text-xs font-medium text-indigo-900">
                        The division boxes will appear once the divisor is a whole number.
                      </p>
                    </div>
                  ) : (
                    <DecimalBoxBoard
                      solution={solution}
                      visibility={guidedVis}
                      activeBoxIndex={activeGuidedStep && activeGuidedStep.boxIndex >= 0 ? activeGuidedStep.boxIndex : null}
                      activePhase={activeGuidedStep ? activeGuidedStep.phase : null}
                    />
                  )}
                </div>

                {!guidedComplete && activeGuidedStep && (
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-[var(--ink)] sm:text-base">
                          <span>{activeGuidedStep.promptTitle}</span>
                          <SpeakButton text={activeGuidedStep.promptTitle} />
                        </div>
                        <div className="text-xs font-medium text-[var(--ink-muted)]">{activeGuidedStep.promptTip}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {activeGuidedStep.phase === 'shift' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleGuidedCheck(10)}
                              className="min-h-[44px] flex-1 rounded-xl border-2 border-indigo-500 bg-white px-4 py-2 text-sm font-black text-indigo-900 hover:bg-indigo-50 sm:flex-none"
                            >
                              ×10 both
                            </button>
                            <button
                              type="button"
                              onClick={() => handleGuidedCheck(100)}
                              className="min-h-[44px] flex-1 rounded-xl border-2 border-indigo-500 bg-white px-4 py-2 text-sm font-black text-indigo-900 hover:bg-indigo-50 sm:flex-none"
                            >
                              ×100 both
                            </button>
                          </>
                        ) : activeGuidedStep.phase === 'bringUp' ? (
                          <button
                            type="button"
                            onClick={() => handleGuidedCheck()}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-700 sm:w-auto"
                          >
                            <CornerUpRight className="h-4 w-4" />
                            {activeGuidedStep.remainder === 0
                              ? `Move to ${activeGuidedStep.targetPlaceLabel}`
                              : `Bring Up ${activeGuidedStep.remainder}`}
                          </button>
                        ) : (
                          <>
                            <input
                              ref={guidedInputRef}
                              type="text"
                              inputMode="numeric"
                              value={guidedInput}
                              onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                              onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                              placeholder="?"
                              aria-label={activeGuidedStep.promptTitle}
                              className="tabular-nums h-11 w-20 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                            />
                            <button
                              type="button"
                              onClick={() => handleGuidedCheck()}
                              className="min-h-[44px] flex-1 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white sm:flex-none"
                            >
                              Check
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playSound('step');
                                setGuidedFeedback({ kind: 'info', text: activeGuidedStep.narration });
                                setGuidedStepIdx((p) => p + 1);
                                setGuidedInput('');
                              }}
                              className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2.5 text-xs font-bold"
                            >
                              Show Step
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {guidedFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                          guidedFeedback.kind === 'error'
                            ? 'border-rose-300 bg-rose-50 text-rose-900'
                            : guidedFeedback.kind === 'success'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                              : 'border-indigo-200 bg-indigo-50 text-indigo-900'
                        }`}
                      >
                        <span>{guidedFeedback.text}</span>
                        <SpeakButton text={guidedFeedback.text} />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {showMultiples && !guidedAwaitingShift && (
                <MultiplesHelper
                  divisor={solution.shiftedDivisor}
                  mode="guided"
                  workingValue={activeGuidedStep && activeGuidedStep.boxIndex >= 0 ? activeGuidedStep.workingValue : null}
                  spotlightFactor={spotlightFactor}
                  onSelectRow={handleGuidedMultipleClick}
                  onHide={() => setShowMultiples(false)}
                />
              )}
            </div>

            {guidedComplete && !guidedFinalShown && (
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50/80 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="text-base font-extrabold text-emerald-950">All decimal boxes complete!</div>
                  <div className="text-xs font-medium text-emerald-900">
                    Click <strong>See Final Answer</strong> to view the full quotient and multiplication check.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('complete');
                    setGuidedFinalShown(true);
                  }}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  See Final Answer ✓
                </button>
              </div>
            )}

            {guidedComplete && guidedFinalShown && (
              <div className="space-y-4">
                <div className="animate-step-pop flex flex-col gap-3 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                      <Sparkles className="h-4 w-4" />
                      Solved & Checked!
                    </div>
                    <div className="tabular-nums mt-1 text-2xl font-black text-emerald-950">
                      {solution.originalDividendStr} ÷ {solution.originalDivisorStr} = {solution.quotientCompact}
                    </div>
                    <div className="tabular-nums text-sm font-bold text-emerald-900">
                      Multiplication Check: {solution.multiplicationCheck} ✓
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <SpeakButton text={`${solution.originalDividendStr} ÷ ${solution.originalDivisorStr} = ${solution.quotientCompact}`} />
                    <button
                      type="button"
                      onClick={() => {
                        const next = generateDecimalDivisionProblem({ kind: 'mixed', prevKey: `${dividendStr}|${divisorStr}` });
                        applyProblem(next.dividend, next.divisor);
                      }}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white"
                    >
                      <Dices className="h-4 w-4" />
                      Next Random Problem
                    </button>
                  </div>
                </div>
                {solution.equalShareEligible && <EqualShareGrid solution={solution} />}
              </div>
            )}
          </div>
        )}

        {/* ==================== MODE 4: SPRINT ==================== */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                {(
                  [
                    { id: 'mixed', label: 'Mixed' },
                    { id: 'whole', label: '÷ Whole' },
                    { id: 'decimal', label: '÷ Decimal' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSprintKind(item.id);
                      nextSprintProblem(item.id);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1 ${
                      sprintKind === item.id ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setSprintPeek((v) => !v)}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    sprintPeek ? 'border-amber-400 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  Multiples Peek
                </button>
                <button
                  type="button"
                  onClick={() => nextSprintProblem()}
                  className="min-h-[44px] rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-extrabold text-white"
                >
                  New Problem
                </button>
              </div>
            </div>

            <div className={`grid gap-4 ${sprintPeek ? 'lg:grid-cols-[minmax(0,1fr)_210px]' : ''}`}>
              <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 sm:p-6">
                <div className="text-center">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                    {sprintSol.needsShift ? 'Decimal ÷ Decimal' : 'Decimal ÷ Whole'}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 text-3xl font-black text-[var(--ink)] sm:text-4xl">
                    <span className="tabular-nums">
                      {sprintSol.originalDividendStr} ÷ {sprintSol.originalDivisorStr} = ?
                    </span>
                    <SpeakButton text={`${sprintSol.originalDividendStr} ÷ ${sprintSol.originalDivisorStr} = ?`} />
                  </div>
                </div>

                {!sprintRevealed && (
                  <div className="flex justify-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={sprintInput}
                      onChange={(e) => setSprintInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                      placeholder="Quotient"
                      aria-label="Decimal quotient answer"
                      autoFocus
                      className="tabular-nums h-12 w-32 rounded-xl border-2 border-teal-600 bg-white text-center text-xl font-black"
                    />
                    <button
                      type="button"
                      onClick={handleSprintCheck}
                      className="h-12 rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white"
                    >
                      Check
                    </button>
                  </div>
                )}

                {sprintRevealed && (
                  <div className="space-y-3">
                    {sprintSol.needsShift && <DivisorShiftBanner solution={sprintSol} shifted={true} />}
                    <DecimalBoxBoard
                      solution={sprintSol}
                      visibility={sprintSol.boxes.map(() => ({
                        showQuotient: true,
                        showCarryIn: true,
                        showProduct: true,
                        showRemainder: true,
                        showCarryOutArrow: true,
                      }))}
                    />
                  </div>
                )}

                {sprintStatus && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                      sprintStatus.kind === 'ok'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {sprintStatus.kind === 'ok' && <CheckCircle2 className="h-4 w-4 text-emerald-700" />}
                      {sprintStatus.text}
                    </span>
                    <div className="flex items-center gap-2">
                      <SpeakButton text={sprintStatus.text} />
                      {sprintRevealed && (
                        <button
                          type="button"
                          onClick={() => nextSprintProblem()}
                          className="min-h-[44px] rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-extrabold text-white"
                        >
                          Next Problem →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {sprintPeek && (
                <MultiplesHelper
                  divisor={sprintSol.shiftedDivisor}
                  mode="peek"
                  onHide={() => setSprintPeek(false)}
                />
              )}
            </div>
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
