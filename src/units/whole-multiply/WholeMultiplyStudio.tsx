import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Dices, Eye, EyeOff, Pause, Play, RotateCcw } from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import {
  buildWholeMultiplyAlgoSteps,
  generateRandomWholeMultiply,
  getWholeMultiplyFeedback,
  getWholeMultiplyStepFeedback,
  solveWholeMultiply,
  validateWholeMultiply,
  WHOLE_MULT_PRESETS,
  type WholeMultiplyAlgoPhase,
  type WholeMultiplyAlgoPlan,
  type WholeMultiplyAlgoStep,
} from '../../math/wholeMultiply.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { StandardAlgorithmCard } from './components/StandardAlgorithmCard.tsx';
import { WholeAreaModelBoard } from './components/WholeAreaModelBoard.tsx';
import { buildWholeMultiplyWorksheet } from './worksheet.ts';

type ViewMode = 'both' | 'area' | 'standard';
type SpeedKey = 'slow' | 'normal' | 'fast';

const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2300,
  normal: 1500,
  fast: 850,
};

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Top / Col Factor', swatchClass: 'role-slate' },
  { label: 'Row Factor / Tens Row', swatchClass: 'role-amber' },
  { label: 'Partial / Ones Row', swatchClass: 'role-emerald' },
  { label: 'Zero Hold / Carry', swatchClass: 'role-indigo' },
];

interface WholeMultiplyStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

interface AlgoRevealState {
  revealedOnesCols: Set<number>;
  revealedOnesCarries: Set<number>;
  revealedTensCols: Set<number>;
  revealedTensCarries: Set<number>;
  revealedSumCols: Set<number>;
  revealedAddCarries: Set<number>;
  revealedAreaCells: Set<number>;
  crossOutOnesCarries: boolean;
}

function computeRevealState(
  plan: WholeMultiplyAlgoPlan,
  completedCount: number,
  activeStep: WholeMultiplyAlgoStep | null = null
): AlgoRevealState {
  const revealedOnesCols = new Set<number>();
  const revealedOnesCarries = new Set<number>();
  const revealedTensCols = new Set<number>();
  const revealedTensCarries = new Set<number>();
  const revealedSumCols = new Set<number>();
  const revealedAddCarries = new Set<number>();
  const revealedAreaCells = new Set<number>();

  const limit = Math.max(0, Math.min(completedCount, plan.steps.length));
  for (let i = 0; i < limit; i++) {
    const step = plan.steps[i];
    if (step.phase === 'ones') {
      revealedOnesCols.add(step.writeCol);
      if (step.spillCol !== null) revealedOnesCols.add(step.spillCol);
      if (step.carryOut > 0 && step.carryTargetCol !== null) {
        revealedOnesCarries.add(step.carryTargetCol);
      }
    } else if (step.phase === 'tens') {
      revealedTensCols.add(step.writeCol);
      if (step.spillCol !== null) revealedTensCols.add(step.spillCol);
      if (step.carryOut > 0 && step.carryTargetCol !== null) {
        revealedTensCarries.add(step.carryTargetCol);
      }
    } else {
      revealedSumCols.add(step.writeCol);
      if (step.spillCol !== null) revealedSumCols.add(step.spillCol);
      if (step.carryOut > 0 && step.carryTargetCol !== null) {
        revealedAddCarries.add(step.carryTargetCol);
      }
    }
    if (step.areaCellIdx !== null) {
      revealedAreaCells.add(step.areaCellIdx);
    }
  }

  const latestCompleted = limit > 0 ? plan.steps[limit - 1] : null;
  const crossOutOnesCarries =
    latestCompleted?.phase === 'tens' ||
    latestCompleted?.phase === 'sum' ||
    activeStep?.phase === 'tens' ||
    activeStep?.phase === 'sum';

  return {
    revealedOnesCols,
    revealedOnesCarries,
    revealedTensCols,
    revealedTensCarries,
    revealedSumCols,
    revealedAddCarries,
    revealedAreaCells,
    crossOutOnesCarries,
  };
}

function getActiveCols(step: WholeMultiplyAlgoStep | null): number[] | undefined {
  if (!step) return undefined;
  return step.spillCol !== null ? [step.writeCol, step.spillCol] : [step.writeCol];
}

function getActiveCarryCol(step: WholeMultiplyAlgoStep | null): number | null {
  if (!step || step.carryIn <= 0) return null;
  return step.phase === 'sum' ? step.writeCol : step.aCol;
}

function getActiveAreaRowIdx(
  phase: WholeMultiplyAlgoPhase | null | undefined,
  rowCount: number
): number | null {
  if (!phase) return null;
  if (rowCount === 2) {
    if (phase === 'ones') return 1;
    if (phase === 'tens') return 0;
    return null;
  }
  if (rowCount === 1) {
    return phase === 'tens' ? 0 : null;
  }
  return null;
}

export function WholeMultiplyStudio({ params, updateParams }: WholeMultiplyStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildWholeMultiplyWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [view, setView] = useState<ViewMode>('both');

  const initialPair = useMemo(() => {
    const check = validateWholeMultiply(params.a ?? '', params.b ?? '');
    if (check.valid && check.a !== undefined && check.b !== undefined) return { a: check.a, b: check.b };
    return { a: 34, b: 26 };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [a, setA] = useState(initialPair.a);
  const [b, setB] = useState(initialPair.b);
  const [draftA, setDraftA] = useState(String(initialPair.a));
  const [draftB, setDraftB] = useState(String(initialPair.b));
  const [draftErr, setDraftErr] = useState<string | null>(null);

  const sol = useMemo(() => solveWholeMultiply(a, b), [a, b]);
  const algoPlan = useMemo(() => buildWholeMultiplyAlgoSteps(sol), [sol]);
  const totalSteps = algoPlan.steps.length;

  // Explore
  const [revealedCells, setRevealedCells] = useState<Set<number>>(
    () => new Set(sol.cells.map((_, i) => i))
  );
  // Demo step: 0 = setup, 1..totalSteps = digit-by-digit standard algorithm steps
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');

  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= totalSteps) {
      setDemoPlaying(false);
      return;
    }
    const next = Math.min(totalSteps, demoStep + 1);
    const t = window.setTimeout(() => {
      setDemoStep(next);
      playSound(next === totalSteps ? 'complete' : 'step');
    }, SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, demoSpeed, totalSteps, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        if (demoStep < totalSteps) {
          const next = Math.min(totalSteps, demoStep + 1);
          setDemoStep(next);
          playSound(next === totalSteps ? 'complete' : 'step');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        if (demoStep > 0) {
          setDemoStep(demoStep - 1);
          playSound('click');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStep, totalSteps, playSound]);

  // Guided step: 0..totalSteps-1 (single-input-per-step)
  const [gStep, setGStep] = useState(0);
  const [gInput, setGInput] = useState('');
  const [gFeedback, setGFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [gSolved, setGSolved] = useState(false);
  // Sprint
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintFilter, setSprintFilter] = useState<'2x2' | '3x2'>('2x2');
  const [sprintRevealed, setSprintRevealed] = useState(false);

  const currentDemoStep = useMemo(
    () => (demoStep > 0 ? (algoPlan.steps[demoStep - 1] ?? null) : null),
    [algoPlan, demoStep]
  );

  const currentGuidedStep = useMemo(
    () => (mode === 'guided' && !gSolved ? (algoPlan.steps[gStep] ?? null) : null),
    [mode, gSolved, algoPlan, gStep]
  );

  const demoRevealState = useMemo(
    () => computeRevealState(algoPlan, demoStep),
    [algoPlan, demoStep]
  );

  const guidedRevealState = useMemo(
    () => computeRevealState(algoPlan, gSolved ? totalSteps : gStep, currentGuidedStep),
    [algoPlan, gSolved, totalSteps, gStep, currentGuidedStep]
  );

  const applyCustom = (nextA: string | number, nextB: string | number) => {
    const check = validateWholeMultiply(nextA, nextB);
    if (!check.valid || check.a === undefined || check.b === undefined) {
      setDraftErr(check.error ?? 'Check your numbers.');
      return;
    }
    const nextSol = solveWholeMultiply(check.a, check.b);
    setA(check.a);
    setB(check.b);
    setDraftA(String(check.a));
    setDraftB(String(check.b));
    setDraftErr(null);
    setRevealedCells(mode === 'explore' ? new Set(nextSol.cells.map((_, i) => i)) : new Set());
    setDemoPlaying(false);
    setDemoStep(0);
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
    setSprintRevealed(false);
    updateParams({ a: String(check.a), b: String(check.b) });
  };

  const handleCheck = useCallback(() => {
    if (!gInput.trim()) return;
    const val = Number.parseInt(gInput.replace(/,/g, ''), 10);

    if (mode === 'sprint') {
      if (sprintRevealed) return;
      if (val === sol.product) {
        playSound('correct');
        setSprintRevealed(true);
        setSprintStats((p) => ({
          score: p.score + 30,
          streak: p.streak + 1,
          attempts: p.attempts + 1,
          correct: p.correct + 1,
          solved: p.solved + 1,
        }));
        setGFeedback({ kind: 'ok', text: `Exact! ${a} × ${b} = ${sol.product.toLocaleString('en-US')}` });
      } else {
        playSound('nudge');
        setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
        setGFeedback({ kind: 'err', text: getWholeMultiplyFeedback(sol.product, val, false) });
      }
      return;
    }

    if (gSolved || !currentGuidedStep) return;
    if (val === currentGuidedStep.expectedInput) {
      const isLastStep = gStep + 1 >= totalSteps;
      playSound(isLastStep ? 'complete' : 'correct');
      setGInput('');
      if (isLastStep) {
        setGSolved(true);
        setGFeedback({
          kind: 'ok',
          text: `Solved! ${a} × ${b} = ${sol.product.toLocaleString('en-US')}`,
        });
      } else {
        const nextStep = algoPlan.steps[gStep + 1];
        setGStep(gStep + 1);
        setGFeedback({
          kind: 'ok',
          text: `${currentGuidedStep.narration} Next: ${nextStep.promptTitle}`,
        });
      }
    } else {
      playSound('nudge');
      setGFeedback({
        kind: 'err',
        text: getWholeMultiplyStepFeedback(currentGuidedStep, val),
      });
    }
  }, [gInput, mode, sprintRevealed, sol, a, b, gSolved, currentGuidedStep, gStep, totalSteps, algoPlan, playSound]);

  useEffect(() => {
    if ((mode === 'guided' && !gSolved) || (mode === 'sprint' && !sprintRevealed)) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleCheck();
        else if (key === 'BACKSPACE') setGInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGInput('');
        else if (key !== '.') setGInput((v) => (v.length < 7 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, gSolved, sprintRevealed, handleCheck, registerKeypadHandler]);

  const demoNarration =
    mode === 'demo'
      ? demoStep === 0
        ? `Start with ${sol.a} × ${sol.b}. Click Next to multiply the ones digit (${sol.b % 10}).`
        : (algoPlan.steps[demoStep - 1]?.narration ?? '')
      : null;

  const guidedPrompt =
    mode === 'sprint'
      ? sprintRevealed
        ? `${a} × ${b} = ${sol.product.toLocaleString('en-US')}`
        : `Find ${a} × ${b}`
      : mode === 'guided'
        ? gSolved
          ? `${a} × ${b} = ${sol.product.toLocaleString('en-US')}`
          : (currentGuidedStep?.promptTitle ?? '')
        : null;

  const exploreSummary =
    mode === 'explore'
      ? view === 'standard'
        ? `Standard algorithm for ${a} × ${b}. Use Reveal All or Hide All to show or hide partial products, or switch to Side-by-Side or Area Model to explore each box.`
        : `Area model and standard algorithm for ${a} × ${b}. Click any box to reveal or hide its partial product.`
      : null;

  const exploreOnesRowRevealed = useMemo(() => {
    if (sol.rowParts.length === 2) {
      return sol.cells.every((cell, idx) => cell.rowIdx !== 1 || revealedCells.has(idx));
    }
    return revealedCells.size === sol.cells.length;
  }, [sol, revealedCells]);

  const exploreTensRowRevealed = useMemo(
    () => sol.cells.every((cell, idx) => cell.rowIdx !== 0 || revealedCells.has(idx)),
    [sol, revealedCells]
  );

  const activeFeedbackText =
    mode === 'guided' || mode === 'sprint' ? (gFeedback?.text ?? null) : null;

  const demoActiveRowIdx = useMemo(
    () =>
      demoStep >= totalSteps
        ? null
        : getActiveAreaRowIdx(currentDemoStep?.phase, sol.rowParts.length),
    [demoStep, totalSteps, currentDemoStep, sol.rowParts.length]
  );

  const guidedActiveRowIdx = useMemo(
    () =>
      gSolved
        ? null
        : getActiveAreaRowIdx(currentGuidedStep?.phase, sol.rowParts.length),
    [gSolved, currentGuidedStep, sol.rowParts.length]
  );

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

  const showGuidedArea = mode === 'guided' && (view === 'both' || view === 'area');

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          setDemoPlaying(false);
          setDemoStep(0);
          setGStep(0);
          setGInput('');
          setGFeedback(null);
          setGSolved(false);
          setSprintRevealed(false);
          if (m === 'explore' && revealedCells.size === 0) {
            setRevealedCells(new Set(sol.cells.map((_, i) => i)));
          }
          updateParams({ mode: m });
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card rounded-3xl p-3 sm:p-5">
        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Area Model + Standard Algorithm"
            steps={[
              {
                label: 'Multiply Ones Digit',
                detail: 'Multiply right-to-left by the ones digit, writing ones and carrying tens above.',
                roleClass: 'role-emerald',
              },
              {
                label: 'Zero Hold + Tens Digit',
                detail: 'Place a 0 in the ones spot first, then multiply right-to-left by the tens digit.',
                roleClass: 'role-indigo',
              },
              {
                label: 'Add Right-to-Left',
                detail: 'Add both partial product rows column by column (including any +1 carries).',
                roleClass: 'role-amber',
              },
            ]}
            commonMistake="Watch Out: Don't forget the 0 placeholder in Row 2, and always add carried digits after multiplying — even when a middle digit is 0!"
          />
          <StoryContextCard problem={buildWordProblem({ kind: 'whole-multiply', a, b })} className="mb-3" />
        </div>
        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets */}
        {mode !== 'sprint' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
            {WHOLE_MULT_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyCustom(p.a, p.b)}
                className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                  a === p.a && b === p.b ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Problem setup + View switcher */}
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          {mode !== 'sprint' ? (
            <div className="flex items-center gap-1.5">
              <input type="text" inputMode="numeric" value={draftA} onChange={(e) => setDraftA(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyCustom(draftA, draftB)} aria-label="First factor" className="tabular-nums h-[38px] w-16 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white text-center text-sm font-black" />
              <span className="font-black text-[var(--ink-soft)]">×</span>
              <input type="text" inputMode="numeric" value={draftB} onChange={(e) => setDraftB(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyCustom(draftA, draftB)} aria-label="Second factor" className="tabular-nums h-[38px] w-16 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white text-center text-sm font-black" />
              <button type="button" onClick={() => applyCustom(draftA, draftB)} className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white hover:bg-teal-800">Load</button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                {(['2x2', '3x2'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setSprintFilter(k);
                      const n = generateRandomWholeMultiply(k);
                      applyCustom(n.a, n.b);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1 ${sprintFilter === k ? 'bg-white shadow-xs' : 'text-[var(--ink-soft)]'}`}
                  >
                    {k} Digit
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => { const n = generateRandomWholeMultiply(sprintFilter); applyCustom(n.a, n.b); }} className="min-h-[44px] rounded-xl bg-slate-800 px-3 text-xs font-extrabold text-white">New Problem</button>
            </div>
          )}

          {mode !== 'sprint' && (
            <div className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
              {(
                [
                  { id: 'both', label: 'Side-by-Side' },
                  { id: 'area', label: 'Area Model' },
                  { id: 'standard', label: 'Standard' },
                ] as Array<{ id: ViewMode; label: string }>
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setView(v.id)}
                  className={`min-h-[44px] rounded-lg px-2.5 py-1 ${view === v.id ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'}`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {draftErr && <div role="status" aria-live="polite" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">{draftErr}</div>}

        {/* Explore */}
        {mode === 'explore' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setRevealedCells(new Set(sol.cells.map((_, i) => i)))} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-900"><Eye className="h-3.5 w-3.5" />Reveal All</button>
                <button type="button" onClick={() => setRevealedCells(new Set())} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold"><EyeOff className="h-3.5 w-3.5" />Hide All</button>
              </div>
              <SpeakButton text={exploreSummary} />
            </div>
            <div className={`grid gap-4 ${view === 'both' ? 'lg:grid-cols-[minmax(0,1fr)_minmax(340px,23rem)]' : ''}`}>
              {(view === 'both' || view === 'area') && (
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                  <WholeAreaModelBoard
                    solution={sol}
                    revealedCells={revealedCells}
                    revealAll={revealedCells.size === sol.cells.length}
                    onToggleCell={(idx) =>
                      setRevealedCells((prev) => {
                        const n = new Set(prev);
                        if (n.has(idx)) n.delete(idx);
                        else n.add(idx);
                        return n;
                      })
                    }
                  />
                </div>
              )}
              {(view === 'both' || view === 'standard') && (
                <StandardAlgorithmCard
                  solution={sol}
                  revealOnesRow={exploreOnesRowRevealed}
                  revealTensRow={exploreTensRowRevealed}
                  revealSum={revealedCells.size === sol.cells.length}
                />
              )}
            </div>
          </div>
        )}

        {/* Demo */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    setDemoPlaying(false);
                    if (demoStep > 0) {
                      playSound('click');
                      setDemoStep(demoStep - 1);
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold text-[var(--ink)] disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= totalSteps}
                  onClick={() => {
                    setDemoPlaying(false);
                    if (demoStep < totalSteps) {
                      const next = Math.min(totalSteps, demoStep + 1);
                      setDemoStep(next);
                      playSound(next === totalSteps ? 'complete' : 'step');
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white hover:bg-teal-800 disabled:opacity-40"
                >
                  Next<ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={demoPlaying}
                  onClick={() => {
                    if (demoStep >= totalSteps) setDemoStep(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 text-xs font-bold ${demoPlaying ? 'border-amber-500 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'}`}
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
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />Reset
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as SpeedKey[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={demoSpeed === s}
                      onClick={() => setDemoSpeed(s)}
                      className={`min-h-[44px] rounded-md px-2 py-0.5 capitalize ${demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / {totalSteps}
                </span>
                <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">Keys: ← →</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            <div className={`grid gap-4 ${view === 'both' ? 'lg:grid-cols-[minmax(0,1fr)_minmax(340px,23rem)]' : ''}`}>
              {(view === 'both' || view === 'area') && (
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                  <WholeAreaModelBoard
                    solution={sol}
                    revealedCells={demoRevealState.revealedAreaCells}
                    revealAll={demoStep >= totalSteps}
                    activeRowIdx={demoActiveRowIdx}
                    activeCellIdx={demoStep >= totalSteps ? null : (currentDemoStep?.areaCellIdx ?? null)}
                  />
                </div>
              )}
              {(view === 'both' || view === 'standard') && (
                <StandardAlgorithmCard
                  solution={sol}
                  revealedOnesCols={demoRevealState.revealedOnesCols}
                  revealedOnesCarries={demoRevealState.revealedOnesCarries}
                  revealedTensCols={demoRevealState.revealedTensCols}
                  revealedTensCarries={demoRevealState.revealedTensCarries}
                  revealedSumCols={demoRevealState.revealedSumCols}
                  revealedAddCarries={demoRevealState.revealedAddCarries}
                  revealOnesRow={false}
                  revealTensRow={false}
                  revealSum={demoStep >= totalSteps}
                  crossOutOnesCarries={demoRevealState.crossOutOnesCarries}
                  activePhase={currentDemoStep?.phase ?? null}
                  activeCols={getActiveCols(currentDemoStep)}
                  activeCarryCol={getActiveCarryCol(currentDemoStep)}
                  activeFactorACol={currentDemoStep?.aCol ?? null}
                  activeFactorBCol={currentDemoStep?.bCol ?? null}
                />
              )}
            </div>
          </div>
        )}

        {/* Guided & Sprint */}
        {(mode === 'guided' || mode === 'sprint') && (
          <div className="space-y-4">
            <div className={`grid gap-4 ${showGuidedArea ? 'lg:grid-cols-[minmax(0,1fr)_minmax(340px,23rem)]' : ''}`}>
              {showGuidedArea && (
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
                  <WholeAreaModelBoard
                    solution={sol}
                    revealedCells={guidedRevealState.revealedAreaCells}
                    revealAll={gSolved}
                    activeRowIdx={guidedActiveRowIdx}
                    activeCellIdx={gSolved ? null : (currentGuidedStep?.areaCellIdx ?? null)}
                  />
                </div>
              )}
              {mode === 'guided' ? (
                <StandardAlgorithmCard
                  solution={sol}
                  revealedOnesCols={guidedRevealState.revealedOnesCols}
                  revealedOnesCarries={guidedRevealState.revealedOnesCarries}
                  revealedTensCols={guidedRevealState.revealedTensCols}
                  revealedTensCarries={guidedRevealState.revealedTensCarries}
                  revealedSumCols={guidedRevealState.revealedSumCols}
                  revealedAddCarries={guidedRevealState.revealedAddCarries}
                  revealOnesRow={false}
                  revealTensRow={false}
                  revealSum={gSolved}
                  crossOutOnesCarries={guidedRevealState.crossOutOnesCarries}
                  activePhase={currentGuidedStep?.phase ?? null}
                  activeCols={getActiveCols(currentGuidedStep)}
                  activeCarryCol={getActiveCarryCol(currentGuidedStep)}
                  activeFactorACol={currentGuidedStep?.aCol ?? null}
                  activeFactorBCol={currentGuidedStep?.bCol ?? null}
                />
              ) : (
                <StandardAlgorithmCard
                  solution={sol}
                  revealOnesRow={sprintRevealed}
                  revealTensRow={sprintRevealed}
                  revealSum={sprintRevealed}
                />
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-[var(--ink)] sm:text-base">
                    {mode === 'guided' && !gSolved && (
                      <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[var(--ink-soft)]">
                        Step {gStep + 1} / {totalSteps}
                      </span>
                    )}
                    <span>{guidedPrompt}</span>
                    <SpeakButton text={guidedPrompt} />
                  </div>
                  {mode === 'guided' && !gSolved && currentGuidedStep && (
                    <p className="text-xs font-semibold text-[var(--ink-soft)]">
                      {currentGuidedStep.promptTip}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!(mode === 'guided' ? gSolved : sprintRevealed) ? (
                    <>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={gInput}
                        onChange={(e) => setGInput(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
                        placeholder="?"
                        aria-label={guidedPrompt ?? 'Multiplication answer'}
                        className="tabular-nums h-11 w-24 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                      />
                      <button type="button" onClick={handleCheck} className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-extrabold text-white">Check</button>
                      {mode === 'guided' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentGuidedStep) return;
                            const isLastStep = gStep + 1 >= totalSteps;
                            playSound(isLastStep ? 'complete' : 'step');
                            setGInput('');
                            if (isLastStep) {
                              setGSolved(true);
                            } else {
                              setGStep(gStep + 1);
                            }
                            setGFeedback({ kind: 'info', text: currentGuidedStep.narration });
                          }}
                          className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-50"
                        >
                          Show Step
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const n = generateRandomWholeMultiply(sprintFilter);
                        applyCustom(n.a, n.b);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-sm font-extrabold text-white"
                    >
                      <Dices className="h-4 w-4" />
                      Next Problem →
                    </button>
                  )}
                </div>
              </div>
              {gFeedback && (
                <div role="status" aria-live="polite" className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${gFeedback.kind === 'ok' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : gFeedback.kind === 'info' ? 'border-indigo-200 bg-indigo-50 text-indigo-900' : 'border-rose-300 bg-rose-50 text-rose-900'}`}>
                  <span>
                    {gFeedback.kind === 'ok' && <CheckCircle2 className="mr-1 inline h-4 w-4" />}
                    {gFeedback.text}
                  </span>
                  <SpeakButton text={gFeedback.text} />
                </div>
              )}
            </div>
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
