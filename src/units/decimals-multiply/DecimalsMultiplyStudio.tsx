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
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import { buildDecimalsMultiplyWorksheet } from './worksheet.ts';
import {
  generateMultiplyProblem,
  getMultiplyDiagnosticFeedback,
  MULTIPLY_PRESETS,
  solveAreaModelMultiply,
  solveOverlapMultiply,
  validateMultiplyProblem,
} from '../../math/decimalsMultiply.ts';
import { decimalsEqual } from '../../math/decimalsPlaceValue.ts';
import { DecimalAreaModelBoard } from './components/DecimalAreaModelBoard.tsx';
import { OverlapHundredthsGrid } from './components/OverlapHundredthsGrid.tsx';

type ModelTab = 'overlap' | 'area';

const MULT_COLOR_KEY: ColorKeyItem[] = [
  { label: 'Row Factor', swatchClass: 'role-slate' },
  { label: 'Rows / Col Factor', swatchClass: 'role-amber' },
  { label: 'Product / Overlap', swatchClass: 'role-emerald' },
  { label: 'Columns / Check', swatchClass: 'role-indigo' },
];

interface DecimalsMultiplyStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseTab(raw?: string): ModelTab {
  return raw === 'area' ? 'area' : 'overlap';
}

export function DecimalsMultiplyStudio({ params, updateParams }: DecimalsMultiplyStudioProps) {
  const { setActiveSpeechText } = useClassroom();

  const [demoPresetIdx, setDemoPresetIdx] = useState(0);
  const activePreset = MULTIPLY_PRESETS[demoPresetIdx];
  const demoAreaSol = useMemo(() => solveAreaModelMultiply(activePreset.a, activePreset.b), [activePreset]);
  const demoMaxSteps = activePreset.model === 'overlap' ? 3 : demoAreaSol.cells.length + 1;

  const resolvedParamMode: StudioMode =
    params.mode === 'explore' || params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';
  const keypadActionRef = useRef<((key: KeypadKey) => void) | null>(null);
  const stableKeypadHandler = useCallback((key: KeypadKey) => {
    keypadActionRef.current?.(key);
  }, []);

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
    triggerPrint,
    triggerDownloadPdf,
    pdfLoading,
    pdfNotice,
    printOverlay,
    playSound,
  } = useStudioShell<ModelTab>({
    grade: 5,
    params,
    updateParams,
    buildWorksheet: buildDecimalsMultiplyWorksheet,
    defaultMode: 'explore',
    defaultTab: 'overlap',
    parseTab,
    demoStepCount: demoMaxSteps + 1,
    keypadHandler:
      resolvedParamMode === 'guided' || resolvedParamMode === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  // Overlap state
  const [ovA, setOvA] = useState(4);
  const [ovB, setOvB] = useState(6);
  const [ovShowRows, setOvShowRows] = useState(true);
  const [ovShowCols, setOvShowCols] = useState(true);
  const [ovShowCount, setOvShowCount] = useState(true);

  // Area model state
  const initAreaA = params.a && validateMultiplyProblem(params.a, params.b ?? '1.3').valid ? params.a : '2.4';
  const initAreaB = params.b && validateMultiplyProblem(params.a ?? '2.4', params.b).valid ? params.b : '1.3';
  const initialAreaSol = useMemo(() => solveAreaModelMultiply(initAreaA, initAreaB), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [aStr, setAStr] = useState(initAreaA);
  const [bStr, setBStr] = useState(initAreaB);
  const [draftA, setDraftA] = useState(initAreaA);
  const [draftB, setDraftB] = useState(initAreaB);
  const [draftErr, setDraftErr] = useState<string | null>(null);
  const [exploreCells, setExploreCells] = useState<Set<number>>(
    () => new Set(initialAreaSol.cells.map((_, i) => i))
  );

  const areaSol = useMemo(() => solveAreaModelMultiply(aStr, bStr), [aStr, bStr]);
  const overlapSol = useMemo(() => solveOverlapMultiply(ovA, ovB), [ovA, ovB]);

  // Guided state
  const [gStep, setGStep] = useState(0); // overlap: 0=count, 1=decimal; area: 0..cells.length-1 = cells, cells.length = total sum
  const [gInput, setGInput] = useState('');
  const [gFeedback, setGFeedback] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [gSolved, setGSolved] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  const prevTabRef = useRef(tab);
  useEffect(() => {
    if (prevTabRef.current === tab) return;
    prevTabRef.current = tab;
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
  }, [tab]);

  const resetGuided = (nextTab: ModelTab = tab) => {
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
    if (nextTab === 'overlap') {
      const q = generateMultiplyProblem({ model: 'overlap', prevKey: `o|0.${ovA}|0.${ovB}` });
      setOvA(Number(q.a.split('.')[1]));
      setOvB(Number(q.b.split('.')[1]));
    } else {
      const q = generateMultiplyProblem({ model: 'area', prevKey: `a|${aStr}|${bStr}` });
      const nextSol = solveAreaModelMultiply(q.a, q.b);
      setAStr(q.a);
      setBStr(q.b);
      setDraftA(q.a);
      setDraftB(q.b);
      setExploreCells(mode === 'explore' ? new Set(nextSol.cells.map((_, i) => i)) : new Set());
    }
  };

  const applyAreaCustom = (nextA: string, nextB: string) => {
    const check = validateMultiplyProblem(nextA, nextB);
    if (!check.valid) {
      playSound('nudge');
      setDraftErr(check.error ?? 'Check your factors.');
      return;
    }
    const nextSol = solveAreaModelMultiply(nextA, nextB);
    setAStr(nextA);
    setBStr(nextB);
    setDraftA(nextA);
    setDraftB(nextB);
    setDraftErr(null);
    setExploreCells(mode === 'explore' ? new Set(nextSol.cells.map((_, i) => i)) : new Set());
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
    updateParams({ a: nextA, b: nextB });
  };

  const handleGuidedCheck = useCallback(() => {
    if (gSolved || !gInput.trim()) return;

    if (tab === 'overlap') {
      if (gStep === 0) {
        const trimmed = gInput.trim();
        if (!/^\d+$/.test(trimmed)) {
          playSound('nudge');
          setGFeedback({
            kind: 'error',
            text: `Enter a whole number for the green overlapping grid squares (${overlapSol.aTenths} rows × ${overlapSol.bTenths} columns).`,
          });
          return;
        }
        const n = Number.parseInt(trimmed, 10);
        if (n === overlapSol.overlapSquares) {
          playSound('correct');
          setGStep(1);
          setGInput('');
          setGFeedback({
            kind: 'success',
            text: `Yes! ${overlapSol.aTenths} × ${overlapSol.bTenths} = ${overlapSol.overlapSquares} hundredths squares. Now write ${overlapSol.overlapSquares} hundredths as a decimal.`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 40);
        } else {
          playSound('nudge');
          setGFeedback({
            kind: 'error',
            text: `Count the green overlapping grid squares: ${overlapSol.aTenths} rows × ${overlapSol.bTenths} columns.`,
          });
        }
      } else {
        if (decimalsEqual(gInput, overlapSol.productStr)) {
          playSound('complete');
          setGSolved(true);
          setGFeedback({ kind: 'success', text: overlapSol.narration });
        } else {
          playSound('nudge');
          setGFeedback({ kind: 'error', text: getMultiplyDiagnosticFeedback(overlapSol.productStr, gInput, 2, 'overlap') });
        }
      }
      return;
    }

    // Area model guided
    if (gStep < areaSol.cells.length) {
      const cell = areaSol.cells[gStep];
      if (decimalsEqual(gInput, cell.productStr)) {
        playSound('correct');
        setGFeedback({ kind: 'success', text: `Nice! ${cell.explanation}` });
        setGStep((p) => p + 1);
        setGInput('');
        window.setTimeout(() => guidedInputRef.current?.focus(), 40);
      } else {
        playSound('nudge');
        setGFeedback({ kind: 'error', text: getMultiplyDiagnosticFeedback(cell.productStr, gInput, undefined, 'partial') });
      }
    } else {
      if (decimalsEqual(gInput, areaSol.productCompact)) {
        playSound('complete');
        setGSolved(true);
        setGFeedback({
          kind: 'success',
          text: `Awesome! ${areaSol.aStr} × ${areaSol.bStr} = ${areaSol.productCompact} (Check: ${areaSol.aInt} × ${areaSol.bInt} = ${areaSol.wholeShortcutProduct}, ${areaSol.totalPlaces} dec. places).`,
        });
      } else {
        playSound('nudge');
        setGFeedback({ kind: 'error', text: getMultiplyDiagnosticFeedback(areaSol.productCompact, gInput, areaSol.totalPlaces, 'sum') });
      }
    }
  }, [gSolved, gInput, tab, gStep, overlapSol, areaSol, playSound]);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'mixed' | 'overlap' | 'area'>('mixed');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintQ, setSprintQ] = useState(() => generateMultiplyProblem({ model: 'mixed' }));
  const sprintSol = useMemo(() => solveAreaModelMultiply(sprintQ.a, sprintQ.b), [sprintQ]);
  const [sprintInput, setSprintInput] = useState('');
  const [sprintStatus, setSprintStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintRevealed, setSprintRevealed] = useState(false);
  const sprintCheckLockRef = useRef(false);

  const handleSprintCheck = useCallback(() => {
    if (sprintCheckLockRef.current || sprintRevealed || !sprintInput.trim()) return;
    if (decimalsEqual(sprintInput, sprintSol.productCompact)) {
      sprintCheckLockRef.current = true;
      playSound('correct');
      setSprintStats((prev) => ({
        score: prev.score + 25,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
      setSprintStatus({
        kind: 'ok',
        text: `Exact! ${sprintSol.aStr} × ${sprintSol.bStr} = ${sprintSol.productCompact}`,
      });
      setSprintRevealed(true);
    } else {
      playSound('nudge');
      setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
      setSprintStatus({
        kind: 'err',
        text: getMultiplyDiagnosticFeedback(
          sprintSol.productCompact,
          sprintInput,
          sprintSol.totalPlaces,
          sprintQ.model === 'overlap' ? 'overlap' : 'partial'
        ),
      });
    }
  }, [sprintRevealed, sprintInput, sprintSol, playSound]);

  const nextSprintQuestion = (filter: 'mixed' | 'overlap' | 'area' = sprintFilter) => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintQ((p) => generateMultiplyProblem({ model: filter, prevKey: p.key }));
    setSprintInput('');
    setSprintStatus(null);
    setSprintRevealed(false);
  };

  useEffect(() => {
    if (mode === 'guided' && !gSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGInput('');
        else if (key === '.') setGInput((v) => (v.includes('.') ? v : v + '.'));
        else setGInput((v) => (v.length < 7 ? v + key : v));
      };
      return;
    }
    if (mode === 'sprint' && !sprintRevealed) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key === '.') setSprintInput((v) => (v.includes('.') ? v : v + '.'));
        else setSprintInput((v) => (v.length < 7 ? v + key : v));
      };
      return;
    }
    keypadActionRef.current = null;
  }, [mode, gSolved, sprintRevealed, handleGuidedCheck, handleSprintCheck]);

  const renderTabs = () => (
    <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
      {(
        [
          { id: 'overlap', label: '10×10 Overlap Grid' },
          { id: 'area', label: 'Box / Area Model' },
        ] as Array<{ id: ModelTab; label: string }>
      ).map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => {
            playSound('click');
            setTab(item.id);
            setGStep(0);
            setGInput('');
            setGFeedback(null);
            setGSolved(false);
          }}
          className={`min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-extrabold transition @min-[640px]:flex-none @min-[640px]:text-sm ${
            tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  const guidedAreaSet = useMemo(() => {
    const s = new Set<number>();
    for (let i = 0; i < Math.min(gStep, areaSol.cells.length); i++) s.add(i);
    return s;
  }, [gStep, areaSol.cells.length]);

  const demoAreaSet = useMemo(() => {
    const s = new Set<number>();
    for (let i = 0; i < Math.min(demoStep, demoAreaSol.cells.length); i++) s.add(i);
    return s;
  }, [demoStep, demoAreaSol.cells.length]);

  // Read Aloud speech registration (priority: feedback > demoNarration > guidedPrompt > exploreSummary)
  const feedbackSpeech =
    mode === 'guided' ? (gFeedback?.text ?? null) : mode === 'sprint' ? (sprintStatus?.text ?? null) : null;
  const demoNarration =
    mode === 'demo'
      ? activePreset.model === 'overlap'
        ? demoStep === 0
          ? `Step 0: Start with a 10×10 whole flat (100 hundredths). Click Next Step to shade ${activePreset.a}.`
          : demoStep === 1
            ? `Step 1: Shade ${activePreset.a} horizontally across the rows.`
            : demoStep === 2
              ? `Step 2: Shade ${activePreset.b} vertically down the columns.`
              : solveOverlapMultiply(demoAreaSol.aTenths ?? 4, demoAreaSol.bTenths ?? 6).narration
        : demoStep === 0
          ? `Break ${demoAreaSol.aStr} and ${demoAreaSol.bStr} into place-value parts. Click Next Step to fill each partial product box.`
          : demoStep <= demoAreaSol.cells.length
            ? demoAreaSol.cells[demoStep - 1].explanation
            : `Add all partial products together: ${demoAreaSol.aStr} × ${demoAreaSol.bStr} = ${demoAreaSol.productCompact}!`
      : null;

  const guidedOrSprintPrompt =
    mode === 'guided'
      ? tab === 'overlap'
        ? gSolved
          ? 'Great job!'
          : gStep === 0
            ? 'Step 1: How many green hundredths squares overlap?'
            : `Step 2: Write ${overlapSol.overlapSquares} hundredths as a decimal.`
        : gSolved
          ? `${areaSol.aStr} × ${areaSol.bStr} = ${areaSol.productCompact}`
          : gStep < areaSol.cells.length
            ? `Partial Product ${gStep + 1}: ${areaSol.cells[gStep].rowLabel} × ${areaSol.cells[gStep].colLabel}`
            : 'Final Step: Add all partial products together!'
      : mode === 'sprint'
        ? `${sprintSol.aStr} × ${sprintSol.bStr} = ?`
        : null;

  const exploreSummary =
    mode === 'explore'
      ? tab === 'overlap'
        ? ovShowCount
          ? overlapSol.narration
          : `Exploring ${overlapSol.aStr} × ${overlapSol.bStr} on the 10×10 grid.`
        : exploreCells.size === areaSol.cells.length
          ? `${areaSol.aStr} × ${areaSol.bStr} = ${areaSol.productCompact}`
          : `Exploring the area model for ${areaSol.aStr} × ${areaSol.bStr}.`
      : null;

  const activeSpeechText = feedbackSpeech ?? demoNarration ?? guidedOrSprintPrompt ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  const storyTarget =
    mode === 'sprint'
      ? { a: sprintSol.aStr, b: sprintSol.bStr }
      : mode === 'demo'
        ? { a: demoAreaSol.aStr, b: demoAreaSol.bStr }
        : tab === 'overlap'
          ? { a: overlapSol.aStr, b: overlapSol.bStr }
          : { a: areaSol.aStr, b: areaSol.bStr };

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <h1 className="sr-only">Grade 5 Unit 6: Multiplying Decimals Studio</h1>
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          if (
            m === 'explore' &&
            (exploreCells.size === 0 ||
              exploreCells.size !== areaSol.cells.length ||
              Array.from(exploreCells).some((i) => i >= areaSol.cells.length))
          ) {
            setExploreCells(new Set(areaSol.cells.map((_, i) => i)));
          }
        }}
        colorKey={MULT_COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card rounded-3xl p-3 sm:p-5">
        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="How Decimal Multiplication Works"
            steps={[
              {
                label: 'Split Place Values',
                detail: 'Break each factor into whole, tenths, and hundredths parts (or shade the 10×10 grid).',
                roleClass: 'role-slate',
              },
              {
                label: 'Find Partial Products',
                detail: 'Multiply each part: tenths × tenths = hundredths (0.1 × 0.1 = 0.01).',
                roleClass: 'role-emerald',
              },
              {
                label: 'Place the Decimal',
                detail: 'Add partial products and check: total decimal places in factors = places in product.',
                roleClass: 'role-indigo',
              },
            ]}
            commonMistake="0.2 × 0.3 is 0.06 (6 hundredths), NOT 0.6 — count the decimal places in both factors!"
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem({ kind: 'decimals-multiply', a: storyTarget.a, b: storyTarget.b })}
          />
        </div>

        {/* ==================== MODE 1: EXPLORE ==================== */}
        {mode === 'explore' && (
          <div>
            {renderTabs()}

            {tab === 'overlap' ? (
              <div className="space-y-4">
                <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5 @min-[640px]:grid-cols-2">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold text-amber-900">
                      <span>Rows (Factor A)</span>
                      <span className="tabular-nums">0.{ovA}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={9}
                      value={ovA}
                      onChange={(e) => setOvA(Number(e.target.value))}
                      aria-label="Rows factor in tenths"
                      className="w-full accent-amber-500"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold text-indigo-900">
                      <span>Columns (Factor B)</span>
                      <span className="tabular-nums">0.{ovB}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={9}
                      value={ovB}
                      onChange={(e) => setOvB(Number(e.target.value))}
                      aria-label="Columns factor in tenths"
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOvShowRows((v) => !v)}
                    className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold ${ovShowRows ? 'border-amber-400 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'}`}
                  >
                    Rows ({overlapSol.aStr})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOvShowCols((v) => !v)}
                    className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold ${ovShowCols ? 'border-indigo-400 bg-indigo-100 text-indigo-950' : 'border-[var(--border-warm)] bg-white'}`}
                  >
                    Columns ({overlapSol.bStr})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOvShowCount((v) => !v)}
                    className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold ${ovShowCount ? 'border-emerald-400 bg-emerald-100 text-emerald-950' : 'border-[var(--border-warm)] bg-white'}`}
                  >
                    Show Overlap
                  </button>
                </div>

                <OverlapHundredthsGrid
                  aTenths={ovA}
                  bTenths={ovB}
                  showRows={ovShowRows}
                  showCols={ovShowCols}
                  showOverlapCount={ovShowCount}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-bold text-teal-950 @min-[640px]:text-sm">
                  <span>{ovShowCount ? overlapSol.narration : exploreSummary}</span>
                  <SpeakButton text={ovShowCount ? overlapSol.narration : exploreSummary} />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draftA}
                      onChange={(e) => setDraftA(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && applyAreaCustom(draftA, draftB)}
                      aria-label="Factor A"
                      className="tabular-nums h-10 w-20 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <span className="font-black text-[var(--ink-soft)]">×</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draftB}
                      onChange={(e) => setDraftB(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && applyAreaCustom(draftA, draftB)}
                      aria-label="Factor B"
                      className="tabular-nums h-10 w-20 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <button
                      type="button"
                      onClick={() => applyAreaCustom(draftA, draftB)}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-extrabold text-white"
                    >
                      Build
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setExploreCells(new Set(areaSol.cells.map((_, i) => i)))}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Reveal All
                    </button>
                    <button
                      type="button"
                      onClick={() => setExploreCells(new Set())}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      Hide All
                    </button>
                  </div>
                </div>

                {draftErr && (
                  <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                    {draftErr}
                  </div>
                )}

                <DecimalAreaModelBoard
                  solution={areaSol}
                  revealedCells={exploreCells}
                  revealTotal={exploreCells.size === areaSol.cells.length}
                  onToggleCell={(idx) => {
                    playSound('click');
                    setExploreCells((prev) => {
                      const next = new Set(prev);
                      if (next.has(idx)) next.delete(idx);
                      else next.add(idx);
                      return next;
                    });
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-semibold text-[var(--ink-muted)]">
                  <span>{exploreSummary}</span>
                  <SpeakButton text={exploreSummary} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== MODE 2: DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)] @min-[640px]:text-xs">
                Presets:
              </span>
              {MULTIPLY_PRESETS.map((p, idx) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setDemoPresetIdx(idx);
                    resetDemo();
                  }}
                  className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                    idx === demoPresetIdx
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {p.label}{' '}
                  <span className={`text-[10px] ${idx === demoPresetIdx ? 'text-teal-100' : 'text-[var(--ink-soft)]'}`}>
                    ({p.tag})
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={stepDemoPrev}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoMaxSteps}
                  onClick={stepDemoNext}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={autoPlay}
                  onClick={() => {
                    if (demoStep >= demoMaxSteps) {
                      setDemoStep(0);
                      setAutoPlay(true);
                    } else {
                      setAutoPlay((p) => !p);
                    }
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    autoPlay ? 'border-amber-500 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoPlay ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetDemo();
                    playSound('click');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={`min-h-[44px] min-w-[44px] rounded-md px-2.5 py-1 capitalize ${speed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / {demoMaxSteps}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 @min-[640px]:p-6">
              {activePreset.model === 'overlap' ? (
                <OverlapHundredthsGrid
                  aTenths={demoAreaSol.aTenths ?? 4}
                  bTenths={demoAreaSol.bTenths ?? 6}
                  showRows={demoStep >= 1}
                  showCols={demoStep >= 2}
                  showOverlapCount={demoStep >= 3}
                />
              ) : (
                <DecimalAreaModelBoard
                  solution={demoAreaSol}
                  revealedCells={demoAreaSet}
                  activeCellIndex={demoStep > 0 && demoStep <= demoAreaSol.cells.length ? demoStep - 1 : null}
                  revealTotal={demoStep >= demoAreaSol.cells.length + 1}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== MODE 3: GUIDED BUILDER ==================== */}
        {mode === 'guided' && (
          <div className="space-y-4">
            {renderTabs()}

            {tab === 'overlap' ? (
              <>
                <OverlapHundredthsGrid
                  aTenths={ovA}
                  bTenths={ovB}
                  showRows={true}
                  showCols={true}
                  showOverlapCount={gSolved}
                />

                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                  <div className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-base font-extrabold text-[var(--ink)]">
                        <span>
                          {gSolved
                            ? 'Great job!'
                            : gStep === 0
                              ? `Step 1: How many green hundredths squares overlap?`
                              : `Step 2: Write ${overlapSol.overlapSquares} hundredths as a decimal.`}
                        </span>
                        <SpeakButton text={guidedOrSprintPrompt} />
                      </div>
                      <div className="text-xs font-medium text-[var(--ink-muted)]">
                        {gStep === 0
                          ? `Count ${overlapSol.aTenths} rows × ${overlapSol.bTenths} columns.`
                          : `Watch for a zero placeholder if there are fewer than 10 hundredths!`}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!gSolved ? (
                        <>
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="decimal"
                            value={gInput}
                            onChange={(e) => setGInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                            placeholder={gStep === 0 ? 'Count' : '0.xx'}
                            aria-label={gStep === 0 ? 'Overlapping hundredths count' : 'Decimal product'}
                            className="tabular-nums h-11 w-24 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                          />
                          <button
                            type="button"
                            onClick={handleGuidedCheck}
                            className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white"
                          >
                            Check
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              playSound('step');
                              if (gStep === 0) {
                                setGStep(1);
                                setGFeedback({ kind: 'info', text: `${overlapSol.overlapSquares} squares overlap. Now write it as a decimal!` });
                              } else {
                                setGSolved(true);
                                setGFeedback({ kind: 'info', text: overlapSol.narration });
                              }
                              setGInput('');
                            }}
                            className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2.5 text-xs font-bold"
                          >
                            Show Step
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => resetGuided('overlap')}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white"
                        >
                          <Dices className="h-4 w-4" />
                          Next Problem
                        </button>
                      )}
                    </div>
                  </div>
                  {gFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold @min-[640px]:text-sm ${
                        gFeedback.kind === 'error'
                          ? 'border-rose-300 bg-rose-50 text-rose-900'
                          : gFeedback.kind === 'success'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-900'
                      }`}
                    >
                      <span>{gFeedback.text}</span>
                      <SpeakButton text={gFeedback.text} />
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <DecimalAreaModelBoard
                  solution={areaSol}
                  revealedCells={guidedAreaSet}
                  activeCellIndex={!gSolved && gStep < areaSol.cells.length ? gStep : null}
                  revealTotal={gSolved}
                />

                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                  <div className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-base font-extrabold text-[var(--ink)]">
                        <span>
                          {gSolved
                            ? `${areaSol.aStr} × ${areaSol.bStr} = ${areaSol.productCompact}`
                            : gStep < areaSol.cells.length
                              ? `Partial Product ${gStep + 1}: ${areaSol.cells[gStep].rowLabel} × ${areaSol.cells[gStep].colLabel}`
                              : `Final Step: Add all partial products together!`}
                        </span>
                        <SpeakButton text={guidedOrSprintPrompt} />
                      </div>
                      <div className="text-xs font-medium text-[var(--ink-muted)]">
                        {gStep < areaSol.cells.length
                          ? 'Multiply the row part and column part, watching the decimal point.'
                          : `Sum: ${areaSol.cells.map((c) => c.productStr).join(' + ')}`}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!gSolved ? (
                        <>
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="decimal"
                            value={gInput}
                            onChange={(e) => setGInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                            placeholder="?"
                            aria-label={gStep < areaSol.cells.length ? 'Partial product' : 'Total decimal product'}
                            className="tabular-nums h-11 w-24 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                          />
                          <button
                            type="button"
                            onClick={handleGuidedCheck}
                            className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white"
                          >
                            Check
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              playSound('step');
                              if (gStep < areaSol.cells.length) {
                                setGFeedback({ kind: 'info', text: areaSol.cells[gStep].explanation });
                                setGStep((p) => p + 1);
                              } else {
                                setGSolved(true);
                                setGFeedback({ kind: 'info', text: `Total = ${areaSol.productCompact}.` });
                              }
                              setGInput('');
                            }}
                            className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2.5 text-xs font-bold"
                          >
                            Show Step
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => resetGuided('area')}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white"
                        >
                          <Dices className="h-4 w-4" />
                          Next Problem
                        </button>
                      )}
                    </div>
                  </div>
                  {gFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold @min-[640px]:text-sm ${
                        gFeedback.kind === 'error'
                          ? 'border-rose-300 bg-rose-50 text-rose-900'
                          : gFeedback.kind === 'success'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-900'
                      }`}
                    >
                      <span>{gFeedback.text}</span>
                      <SpeakButton text={gFeedback.text} />
                    </div>
                  )}
                </div>
              </>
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
                    { id: 'overlap', label: 'Overlap Grid' },
                    { id: 'area', label: 'Area Model' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSprintFilter(item.id);
                      nextSprintQuestion(item.id);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1 ${
                      sprintFilter === item.id ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => nextSprintQuestion()}
                className="min-h-[44px] rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-extrabold text-white"
              >
                New Problem
              </button>
            </div>

            <div className="space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 @min-[640px]:p-6">
              <div className="text-center">
                <div className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                  {sprintQ.model === 'overlap' ? 'Tenths × Tenths' : 'Decimal Area Model'}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 text-3xl font-black text-[var(--ink)] @min-[640px]:text-4xl">
                  <span className="tabular-nums">
                    {sprintSol.aStr} × {sprintSol.bStr} = ?
                  </span>
                  <SpeakButton text={`${sprintSol.aStr} × ${sprintSol.bStr} = ?`} />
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
                    placeholder="Product"
                    aria-label="Decimal product answer"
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

              {sprintRevealed &&
                (sprintQ.model === 'overlap' && sprintSol.isOverlapEligible ? (
                  <OverlapHundredthsGrid aTenths={sprintSol.aTenths!} bTenths={sprintSol.bTenths!} />
                ) : (
                  <DecimalAreaModelBoard
                    solution={sprintSol}
                    revealedCells={new Set()}
                    revealAll={true}
                    revealTotal={true}
                  />
                ))}

              {sprintStatus && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold @min-[640px]:text-sm ${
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
                        onClick={() => nextSprintQuestion()}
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
