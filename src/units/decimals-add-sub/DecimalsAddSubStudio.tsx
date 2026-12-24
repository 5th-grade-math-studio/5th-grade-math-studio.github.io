import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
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
import { buildWordProblem } from '../../math/wordProblems.ts';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { buildDecimalsAddSubWorksheet } from './worksheet.ts';
import {
  ADD_SUB_PRESETS,
  generateAddSubProblem,
  getAddSubDiagnosticFeedback,
  solveDecimalAddSub,
  validateAddSub,
  type AddSubOp,
  type AddSubPlaceKey,
} from '../../math/decimalsAddSub.ts';
import { decimalsEqual } from '../../math/decimalsPlaceValue.ts';
import { AlignedColumnGrid } from './components/AlignedColumnGrid.tsx';
import { HundredthsAddSubGrid } from './components/HundredthsAddSubGrid.tsx';

const ADD_SUB_COLOR_KEY: ColorKeyItem[] = [
  { label: 'Input', swatchClass: 'role-slate' },
  { label: 'Active', swatchClass: 'role-amber' },
  { label: 'Result', swatchClass: 'role-emerald' },
  { label: 'Removed', swatchClass: 'role-rose' },
  { label: 'Regroup / 0', swatchClass: 'role-indigo' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = { slow: 2300, normal: 1500, fast: 850 };

interface DecimalsAddSubStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

export function DecimalsAddSubStudio({ params, updateParams }: DecimalsAddSubStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildDecimalsAddSubWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));

  const [aStr, setAStr] = useState(params.a && validateAddSub(params.a, params.b ?? '0', params.op === 'sub' ? 'sub' : 'add').valid ? params.a : '0.45');
  const [bStr, setBStr] = useState(params.b && validateAddSub(params.a ?? '0.45', params.b, params.op === 'sub' ? 'sub' : 'add').valid ? params.b : '0.38');
  const [op, setOp] = useState<AddSubOp>(params.op === 'sub' ? 'sub' : 'add');
  const [draftA, setDraftA] = useState(aStr);
  const [draftB, setDraftB] = useState(bStr);
  const [draftErr, setDraftErr] = useState<string | null>(null);

  const solution = useMemo(() => solveDecimalAddSub(aStr, bStr, op), [aStr, bStr, op]);

  // Sandbox toggles
  const [annexZeros, setAnnexZeros] = useState(true);
  const [showRegrouping, setShowRegrouping] = useState(true);
  const [revealExplore, setRevealExplore] = useState(true);
  const [showGridModel, setShowGridModel] = useState(true);

  // Demo state
  const [demoStepIdx, setDemoStepIdx] = useState(0); // 0 = aligned start, 1..steps.length
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');

  // Guided state
  const [guidedStepIdx, setGuidedStepIdx] = useState(0);
  const [guidedAnnexed, setGuidedAnnexed] = useState(false);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintOpFilter, setSprintOpFilter] = useState<'mixed' | AddSubOp>('mixed');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState(() => generateAddSubProblem({ op: 'mixed' }));
  const sprintSol = useMemo(() => solveDecimalAddSub(sprintProblem.a, sprintProblem.b, sprintProblem.op), [sprintProblem]);
  const [sprintInput, setSprintInput] = useState('');
  const [sprintStatus, setSprintStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintRevealed, setSprintRevealed] = useState(false);

  const applyProblem = useCallback(
    (nextA: string, nextB: string, nextOp: AddSubOp) => {
      const check = validateAddSub(nextA, nextB, nextOp);
      if (!check.valid) {
        playSound('nudge');
        setDraftErr(check.error ?? 'Check your numbers.');
        return;
      }
      setAStr(nextA);
      setBStr(nextB);
      setOp(nextOp);
      setDraftA(nextA);
      setDraftB(nextB);
      setDraftErr(null);
      setDemoStepIdx(0);
      setDemoPlaying(false);
      setGuidedStepIdx(0);
      setGuidedAnnexed(false);
      setGuidedInput('');
      setGuidedFeedback(null);
      updateParams({ a: nextA, b: nextB, op: nextOp });
    },
    [playSound, updateParams]
  );

  // Demo Auto-play & keyboard arrows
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

  const computeSets = (count: number) => {
    const revealedPlaces = new Set<AddSubPlaceKey>();
    const revealedCarries = new Set<AddSubPlaceKey>();
    const revealedBorrows = new Set<AddSubPlaceKey>();
    for (let i = 0; i < Math.min(count, solution.steps.length); i++) {
      const s = solution.steps[i];
      revealedPlaces.add(s.place);
      if (s.op === 'add' && s.carryOut > 0) {
        const colIdx = solution.columns.findIndex((c) => c.place === s.place);
        if (colIdx > 0) revealedCarries.add(solution.columns[colIdx - 1].place);
      }
      if (s.op === 'sub' && s.borrowChainPlaces && s.borrowChainPlaces.length > 0) {
        for (const p of s.borrowChainPlaces) revealedBorrows.add(p);
      }
    }
    return { revealedPlaces, revealedCarries, revealedBorrows };
  };

  const demoSets = useMemo(() => computeSets(demoStepIdx), [demoStepIdx, solution]); // eslint-disable-line react-hooks/exhaustive-deps
  const guidedSets = useMemo(() => computeSets(guidedStepIdx), [guidedStepIdx, solution]); // eslint-disable-line react-hooks/exhaustive-deps
  const guidedDone = guidedStepIdx >= solution.steps.length;
  const activeGuidedStep = !guidedDone ? solution.steps[guidedStepIdx] : null;
  const needsAnnexStep = solution.isRagged && !guidedAnnexed && guidedStepIdx === 0;

  const exploreCarries = useMemo(() => {
    const s = new Set<AddSubPlaceKey>();
    for (const c of solution.columns) {
      if (c.carryIn > 0) s.add(c.place);
    }
    return s;
  }, [solution]);

  const exploreBorrows = useMemo(() => {
    const s = new Set<AddSubPlaceKey>();
    for (const c of solution.columns) {
      if (c.effectiveTop !== c.originalTop) s.add(c.place);
    }
    return s;
  }, [solution]);

  const guidedBorrows = useMemo(() => {
    const next = new Set(guidedSets.revealedBorrows);
    if (!needsAnnexStep && activeGuidedStep?.op === 'sub' && activeGuidedStep.borrowChainPlaces) {
      for (const p of activeGuidedStep.borrowChainPlaces) next.add(p);
    }
    return next;
  }, [guidedSets.revealedBorrows, needsAnnexStep, activeGuidedStep]);

  const guidedOverrideTops = useMemo(() => {
    if (solution.op !== 'sub') return undefined;
    if (needsAnnexStep) return {};
    if (activeGuidedStep) return activeGuidedStep.topSnapshotAfterStep;
    return solution.steps[solution.steps.length - 1]?.topSnapshotAfterStep;
  }, [solution, needsAnnexStep, activeGuidedStep]);

  const demoOverrideTops = useMemo(() => {
    if (solution.op !== 'sub') return undefined;
    if (demoStepIdx === 0) return {};
    return solution.steps[demoStepIdx - 1]?.topSnapshotAfterStep;
  }, [solution, demoStepIdx]);

  const handleGuidedCheck = useCallback(() => {
    if (!activeGuidedStep || !guidedInput.trim()) return;
    const digit = Number.parseInt(guidedInput.trim(), 10);
    if (digit === activeGuidedStep.expectedDigit) {
      playSound(guidedStepIdx + 1 === solution.steps.length ? 'complete' : 'correct');
      setGuidedFeedback({ kind: 'success', text: activeGuidedStep.narration });
      setGuidedStepIdx((p) => p + 1);
      setGuidedInput('');
      window.setTimeout(() => guidedInputRef.current?.focus(), 40);
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'error', text: getAddSubDiagnosticFeedback(activeGuidedStep, digit) });
    }
  }, [activeGuidedStep, guidedInput, guidedStepIdx, solution.steps.length, playSound]);

  const handleSprintCheck = useCallback(() => {
    if (sprintRevealed || !sprintInput.trim()) return;
    if (decimalsEqual(sprintInput, sprintSol.resultStr)) {
      playSound('correct');
      setSprintStats((prev) => ({
        score: prev.score + 25,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
      setSprintStatus({ kind: 'ok', text: `Exact! ${sprintSol.equationLabel}` });
      setSprintRevealed(true);
    } else {
      playSound('nudge');
      setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
      setSprintStatus({
        kind: 'err',
        text: `Check alignment and regrouping! Line up decimal points (${sprintSol.aAligned} ${sprintSol.op === 'add' ? '+' : '−'} ${sprintSol.bAligned}).`,
      });
    }
  }, [sprintRevealed, sprintInput, sprintSol, playSound]);

  const nextSprintProblem = (filter: 'mixed' | AddSubOp = sprintOpFilter) => {
    playSound('click');
    setSprintProblem((p) => generateAddSubProblem({ op: filter, prevKey: p.key }));
    setSprintInput('');
    setSprintStatus(null);
    setSprintRevealed(false);
  };

  useEffect(() => {
    if (mode === 'guided' && !guidedDone && !needsAnnexStep) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput(key);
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
  }, [mode, guidedDone, needsAnnexStep, sprintRevealed, handleGuidedCheck, handleSprintCheck, registerKeypadHandler]);

  const handleModeChange = (m: StudioMode) => {
    setMode(m);
    setDemoPlaying(false);
    updateParams({ mode: m });
  };

  // Read Aloud speech registration (priority: feedback > demoNarration > guidedPrompt > exploreSummary)
  const feedbackSpeech =
    mode === 'guided' ? (guidedFeedback?.text ?? null) : mode === 'sprint' ? (sprintStatus?.text ?? null) : null;
  const demoNarration =
    mode === 'demo'
      ? demoStepIdx === 0
        ? `Line up the decimal points${solution.isRagged ? ' and annex trailing zeros' : ''}. Press Next Step (or →) to start in the rightmost column.`
        : solution.steps[demoStepIdx - 1].narration
      : null;
  const guidedOrSprintPrompt =
    mode === 'guided'
      ? needsAnnexStep
        ? 'Step 0: Line up place values by annexing trailing zeros!'
        : activeGuidedStep
          ? activeGuidedStep.promptTitle
          : guidedDone
            ? `Complete! ${solution.equationLabel}`
            : null
      : mode === 'sprint'
        ? `${sprintSol.aRaw} ${sprintSol.op === 'add' ? '+' : '−'} ${sprintSol.bRaw} = ?`
        : null;
  const exploreSummary =
    mode === 'explore'
      ? revealExplore
        ? solution.equationLabel
        : `Exploring ${solution.aRaw} ${solution.op === 'add' ? '+' : '−'} ${solution.bRaw} aligned by decimal point.`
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

  const renderProblemControls = (compact = false) => (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex items-center gap-1.5">
        <div className="flex shrink-0 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
          {(['add', 'sub'] as AddSubOp[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                const candidateA = k === 'sub' && Number(draftA) < Number(draftB) ? draftB : draftA;
                const candidateB = k === 'sub' && Number(draftA) < Number(draftB) ? draftA : draftB;
                applyProblem(candidateA, candidateB, k);
              }}
              className={`min-h-[44px] rounded-lg px-2.5 py-1 ${
                op === k ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
              }`}
            >
              {k === 'add' ? '+ Add' : '− Sub'}
            </button>
          ))}
        </div>

        <input
          type="text"
          inputMode="decimal"
          value={draftA}
          onChange={(e) => setDraftA(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyProblem(draftA, draftB, op)}
          aria-label="First decimal"
          className="tabular-nums h-10 w-[68px] rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-1.5 text-center text-sm font-black sm:h-9 sm:w-20"
        />
        <span className="font-black text-amber-700">{op === 'add' ? '+' : '−'}</span>
        <input
          type="text"
          inputMode="decimal"
          value={draftB}
          onChange={(e) => setDraftB(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyProblem(draftA, draftB, op)}
          aria-label="Second decimal"
          className="tabular-nums h-10 w-[68px] rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-1.5 text-center text-sm font-black sm:h-9 sm:w-20"
        />
        <button
          type="button"
          onClick={() => applyProblem(draftA, draftB, op)}
          className="min-h-[44px] shrink-0 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
        >
          Load
        </button>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const p = generateAddSubProblem({ op });
              applyProblem(p.a, p.b, p.op);
            }}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold hover:bg-[var(--surface-strip)]"
          >
            <Dices className="h-3.5 w-3.5 text-indigo-600" />
            Random
          </button>
        </div>
      )}
    </div>
  );

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={handleModeChange}
        colorKey={ADD_SUB_COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card rounded-3xl p-3 sm:p-5">
        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="How Decimal Add & Subtract Works"
            steps={[
              {
                label: 'Line Up Decimals',
                detail: 'Stack numbers so ones, tenths, and hundredths line up vertically.',
                roleClass: 'role-slate',
              },
              {
                label: 'Annex Zeros',
                detail: 'Add trailing indigo 0s to shorter decimals so every column has a partner.',
                roleClass: 'role-indigo',
              },
              {
                label: 'Go Right to Left',
                detail: 'Add or subtract from the smallest place up, regrouping tens when needed.',
                roleClass: 'role-emerald',
              },
            ]}
            commonMistake="Never align the rightmost digits when decimals have different lengths — always line up the decimal points!"
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem({
              kind: 'decimals-add-sub',
              op: mode === 'sprint' ? sprintSol.op : op,
              a: mode === 'sprint' ? sprintSol.aRaw : aStr,
              b: mode === 'sprint' ? sprintSol.bRaw : bStr,
            })}
          />
        </div>

        {/* Preset strip for Explore / Demo / Guided */}
        {mode !== 'sprint' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)] sm:text-xs">
              Presets:
            </span>
            {ADD_SUB_PRESETS.map((p) => {
              const active = aStr === p.a && bStr === p.b && op === p.op;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    applyProblem(p.a, p.b, p.op);
                  }}
                  className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold transition ${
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
        )}

        {/* ==================== MODE 1: EXPLORE ==================== */}
        {mode === 'explore' && (
          <div className="space-y-4">
            {renderProblemControls()}
            {draftErr && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {draftErr}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAnnexZeros((v) => !v)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  annexZeros ? 'border-indigo-400 bg-indigo-100 text-indigo-950' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                Annex Zeros
              </button>
              <button
                type="button"
                onClick={() => setShowRegrouping((v) => !v)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  showRegrouping ? 'border-amber-400 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                Regrouping
              </button>
              <button
                type="button"
                onClick={() => setRevealExplore((v) => !v)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  revealExplore ? 'border-emerald-400 bg-emerald-50 text-emerald-900' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                {revealExplore ? 'Answer Shown' : 'Reveal'}
              </button>
              {solution.hundredthsGridEligible && (
                <button
                  type="button"
                  onClick={() => setShowGridModel((v) => !v)}
                  className={`min-h-[44px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    showGridModel ? 'border-teal-400 bg-teal-50 text-teal-900' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  10×10 Grid
                </button>
              )}
            </div>

            <AlignedColumnGrid
              solution={solution}
              annexZeros={annexZeros}
              showRegrouping={showRegrouping}
              revealedPlaces={new Set()}
              revealedCarries={showRegrouping ? exploreCarries : undefined}
              revealedBorrows={showRegrouping ? exploreBorrows : undefined}
              revealAllResult={revealExplore}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-semibold text-[var(--ink-muted)]">
              <span className="tabular-nums">{exploreSummary}</span>
              <SpeakButton text={exploreSummary} />
            </div>

            {showGridModel && solution.hundredthsGridEligible && (
              <HundredthsAddSubGrid solution={solution} revealAnswer={revealExplore} />
            )}
          </div>
        )}

        {/* ==================== MODE 2: DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            {renderProblemControls(true)}
            {draftErr && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {draftErr}
              </div>
            )}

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
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--ink-muted)]"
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
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            <AlignedColumnGrid
              solution={solution}
              annexZeros={true}
              showRegrouping={true}
              revealedPlaces={demoSets.revealedPlaces}
              revealedCarries={demoSets.revealedCarries}
              revealedBorrows={demoSets.revealedBorrows}
              overrideTops={demoOverrideTops}
              activePlace={demoStepIdx > 0 ? solution.steps[demoStepIdx - 1].place : null}
            />

            {demoStepIdx >= solution.steps.length && solution.hundredthsGridEligible && (
              <HundredthsAddSubGrid solution={solution} />
            )}
          </div>
        )}

        {/* ==================== MODE 3: GUIDED BUILDER ==================== */}
        {mode === 'guided' && (
          <div className="space-y-4">
            {renderProblemControls()}
            {draftErr && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {draftErr}
              </div>
            )}

            <AlignedColumnGrid
              solution={solution}
              annexZeros={!solution.isRagged || guidedAnnexed}
              showRegrouping={true}
              revealedPlaces={guidedSets.revealedPlaces}
              revealedCarries={guidedSets.revealedCarries}
              revealedBorrows={guidedBorrows}
              overrideTops={guidedOverrideTops}
              activePlace={activeGuidedStep && !needsAnnexStep ? activeGuidedStep.place : null}
            />

            {needsAnnexStep && (
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-indigo-200 bg-indigo-50/80 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-indigo-950">
                    <span>Step 0: Line up place values by annexing trailing zeros!</span>
                    <SpeakButton text="Step 0: Line up place values by annexing trailing zeros!" />
                  </div>
                  <div className="text-xs font-medium text-indigo-900">
                    These decimals have different lengths ({solution.aRaw} and {solution.bRaw}). Fill the empty place with a dashed 0.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('step');
                    setGuidedAnnexed(true);
                    setGuidedFeedback({ kind: 'info', text: `Aligned! Now solve column by column from right to left.` });
                  }}
                  className="min-h-[44px] shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-extrabold text-white hover:bg-indigo-700"
                >
                  Annex Zeros
                </button>
              </div>
            )}

            {!needsAnnexStep && activeGuidedStep && (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-base font-extrabold text-[var(--ink)]">
                      <span>{activeGuidedStep.promptTitle}</span>
                      <SpeakButton text={activeGuidedStep.promptTitle} />
                    </div>
                    <div className="text-xs font-medium text-[var(--ink-muted)]">{activeGuidedStep.promptTip}</div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <input
                      ref={guidedInputRef}
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      value={guidedInput}
                      onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                      placeholder="?"
                      aria-label={`Digit for ${activeGuidedStep.label}`}
                      className="tabular-nums h-11 w-16 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                    />
                    <button
                      type="button"
                      onClick={handleGuidedCheck}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800"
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
                      className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2.5 text-xs font-bold text-[var(--ink-muted)]"
                    >
                      Show Step
                    </button>
                  </div>
                </div>

                {guidedFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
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

            {guidedDone && (
              <div className="space-y-4">
                <div className="animate-step-pop flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">Complete!</div>
                    <div className="tabular-nums text-2xl font-black text-emerald-950">{solution.equationLabel}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <SpeakButton text={`Complete! ${solution.equationLabel}`} />
                    <button
                      type="button"
                      onClick={() => {
                        const next = generateAddSubProblem({ op });
                        applyProblem(next.a, next.b, next.op);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white"
                    >
                      <Dices className="h-4 w-4" />
                      Next Random Problem
                    </button>
                  </div>
                </div>
                {solution.hundredthsGridEligible && <HundredthsAddSubGrid solution={solution} />}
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
                    { id: 'add', label: 'Add' },
                    { id: 'sub', label: 'Subtract' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSprintOpFilter(item.id);
                      nextSprintProblem(item.id);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1 ${
                      sprintOpFilter === item.id ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => nextSprintProblem()}
                className="min-h-[44px] rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-extrabold text-white"
              >
                New Problem
              </button>
            </div>

            <div className="space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 sm:p-6">
              <div className="flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-800">
                <span className="tabular-nums">Solve: {sprintSol.aRaw} {sprintSol.op === 'add' ? '+' : '−'} {sprintSol.bRaw}</span>
                <SpeakButton text={`${sprintSol.aRaw} ${sprintSol.op === 'add' ? '+' : '−'} ${sprintSol.bRaw} = ?`} />
              </div>
              <AlignedColumnGrid
                solution={sprintSol}
                annexZeros={sprintRevealed}
                showRegrouping={sprintRevealed}
                revealedPlaces={new Set()}
                revealAllResult={sprintRevealed}
              />

              {!sprintRevealed && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={sprintInput}
                    onChange={(e) => setSprintInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                    placeholder="Answer"
                    aria-label="Decimal sum or difference answer"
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
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
