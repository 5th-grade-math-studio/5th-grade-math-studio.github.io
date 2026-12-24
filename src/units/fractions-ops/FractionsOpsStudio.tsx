import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Dices, Lightbulb, Pause, Play, RotateCcw } from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { fractionsEqual, parseFractionInput } from '../../math/fractions.ts';
import {
  AREA_FRAC_PRESETS,
  generateRandomAreaFraction,
  generateRandomScaling,
  generateRandomUnitDiv,
  getAreaFractionFeedback,
  getScalingFeedback,
  getUnitDivFeedback,
  SCALING_PRESETS,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
  UNIT_DIV_PRESETS,
} from '../../math/fractionsOps.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { FractionAreaGridSvg } from './components/FractionAreaGridSvg.tsx';
import { ScalingNumberLineSvg } from './components/ScalingNumberLineSvg.tsx';
import { UnitFractionDivSvg } from './components/UnitFractionDivSvg.tsx';
import { buildFractionsOpsWorksheet } from './worksheet.ts';

type SubTab = 'area' | 'scaling' | 'unit-div';
type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = { slow: 2300, normal: 1500, fast: 850 };

function parseTab(raw?: string): SubTab {
  if (raw === 'scaling' || raw === 'unit-div' || raw === 'area') return raw;
  return 'area';
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Factor A', swatchClass: 'role-indigo' },
  { label: 'Factor B', swatchClass: 'role-amber' },
  { label: 'Overlap / Result', swatchClass: 'role-emerald' },
  { label: 'Shrink (<1)', swatchClass: 'role-rose' },
];

interface FractionsOpsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

export function FractionsOpsStudio({ params, updateParams }: FractionsOpsStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildFractionsOpsWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<SubTab>(() => parseTab(params.tab));
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Area multiply state (supports custom fractions too!)
  const [areaA, setAreaA] = useState(AREA_FRAC_PRESETS[0].a);
  const [areaB, setAreaB] = useState(AREA_FRAC_PRESETS[0].b);
  const areaSol = useMemo(() => solveAreaFractionMultiply(areaA, areaB), [areaA, areaB]);

  // Scaling state
  const [scaleStart, setScaleStart] = useState(SCALING_PRESETS[0].startValue);
  const [scaleFactor, setScaleFactor] = useState(SCALING_PRESETS[0].factor);
  const scaleSol = useMemo(() => solveScaling(scaleStart, scaleFactor), [scaleStart, scaleFactor]);

  // Unit fraction div state
  const [divKind, setDivKind] = useState<'whole-by-unit' | 'unit-by-whole'>(UNIT_DIV_PRESETS[0].kind);
  const [divWhole, setDivWhole] = useState(UNIT_DIV_PRESETS[0].whole);
  const [divUnitDen, setDivUnitDen] = useState(UNIT_DIV_PRESETS[0].unitDen);
  const divSol = useMemo(
    () => solveUnitFractionDivision(divKind, divWhole, divUnitDen),
    [divKind, divWhole, divUnitDen]
  );

  // Demo step (0..demoMax)
  const demoMax = tab === 'area' ? 3 : 2;
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStep(0);
    setAnsInput('');
    setFeedback(null);
    setSolved(false);
  }, [params.tab]);

  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= demoMax) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      const next = Math.min(demoMax, demoStep + 1);
      setDemoStep(next);
      playSound(next === demoMax ? 'complete' : 'step');
    }, SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, demoMax, demoSpeed, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.min(demoMax, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoMax]);

  // Guided / Sprint shared state
  const [ansInput, setAnsInput] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);

  const resetFeedback = () => {
    setAnsInput('');
    setFeedback(null);
    setSolved(false);
  };

  const recordOutcome = useCallback(
    (ok: boolean, text: string) => {
      playSound(ok ? 'correct' : 'nudge');
      setFeedback({ kind: ok ? 'ok' : 'err', text });
      if (ok) {
        setSolved(true);
        if (mode === 'sprint') {
          setSprintStats((p) => ({
            score: p.score + 25,
            streak: p.streak + 1,
            attempts: p.attempts + 1,
            correct: p.correct + 1,
            solved: p.solved + 1,
          }));
        }
      } else if (mode === 'sprint') {
        setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      }
    },
    [mode, playSound]
  );

  const handleCheckText = useCallback(() => {
    if (solved || !ansInput.trim()) return;
    const parsed = parseFractionInput(ansInput);
    if (tab === 'area') {
      const ok = Boolean(parsed && fractionsEqual(parsed, areaSol.simplified));
      recordOutcome(ok, ok ? areaSol.narration : getAreaFractionFeedback(areaSol, parsed));
    } else if (tab === 'unit-div') {
      const ok = Boolean(parsed && fractionsEqual(parsed, divSol.answer));
      recordOutcome(ok, ok ? divSol.narration : getUnitDivFeedback(divSol, parsed));
    }
  }, [solved, ansInput, tab, areaSol, divSol, recordOutcome]);

  const nextPreset = () => {
    playSound('click');
    resetFeedback();
    if (tab === 'area') {
      const next = generateRandomAreaFraction();
      setAreaA(next.a);
      setAreaB(next.b);
    }
    if (tab === 'scaling') {
      const next = generateRandomScaling();
      setScaleStart(next.startValue);
      setScaleFactor(next.factor);
    }
    if (tab === 'unit-div') {
      const next = generateRandomUnitDiv();
      setDivKind(next.kind);
      setDivWhole(next.whole);
      setDivUnitDen(next.unitDen);
    }
  };

  useEffect(() => {
    if ((mode === 'guided' || mode === 'sprint') && !solved && tab !== 'scaling') {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleCheckText();
        else if (key === 'BACKSPACE') setAnsInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setAnsInput('');
        else if (key !== '.') setAnsInput((v) => (v.length < 7 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, solved, tab, handleCheckText, registerKeypadHandler]);

  const totalWholes = areaSol.aWhole * areaSol.bWhole;
  const demoNarration =
    mode === 'demo'
      ? tab === 'area'
        ? demoStep === 0
          ? `Start with ${totalWholes} whole square${totalWholes === 1 ? '' : 's'} for ${areaSol.aLabel} × ${areaSol.bLabel}. Click Next to shade the columns.`
          : demoStep === 1
            ? `Shade ${areaSol.aLabel} across the columns.`
            : demoStep === 2
              ? `Shade ${areaSol.bLabel} across the rows.`
              : areaSol.narration
        : tab === 'scaling'
          ? demoStep === 0
            ? `Start at ${scaleSol.startValue} and scale by ${scaleSol.factorLabel}. Click Next to compare ${scaleSol.factorLabel} to 1.`
            : demoStep === 1
              ? `Compare numerator (${scaleSol.factor.num}) and denominator (${scaleSol.factor.den}): ${scaleSol.factorLabel} is ${scaleSol.relation === 'less' ? 'LESS than' : scaleSol.relation === 'greater' ? 'GREATER than' : 'EQUAL to'} 1. Click Next to plot the result.`
              : scaleSol.explanation
          : demoStep === 0
            ? divSol.kind === 'whole-by-unit'
              ? `Start with ${divSol.whole} uncut whole bars for ${divSol.whole} ÷ 1/${divSol.unitDen}. Click Next to slice each whole.`
              : `Start with 1 whole showing 1/${divSol.unitDen} shaded amber for 1/${divSol.unitDen} ÷ ${divSol.whole}. Click Next to slice it.`
            : demoStep === 1
              ? divSol.kind === 'whole-by-unit'
                ? `Slice each whole bar into ${divSol.unitDen} equal pieces of size 1/${divSol.unitDen}. Click Next to count them all.`
                : `Slice that 1/${divSol.unitDen} amber piece into ${divSol.whole} equal smaller slices. Click Next to highlight one green slice.`
              : divSol.narration
      : null;

  const guidedPrompt =
    mode === 'guided' || mode === 'sprint'
      ? tab === 'area'
        ? `Multiply ${areaSol.aLabel} × ${areaSol.bLabel}`
        : tab === 'scaling'
          ? `Compare ${scaleSol.startValue} × ${scaleSol.factorLabel} to ${scaleSol.startValue}`
          : divSol.kind === 'whole-by-unit'
            ? `Divide ${divSol.whole} ÷ 1/${divSol.unitDen}`
            : `Divide 1/${divSol.unitDen} ÷ ${divSol.whole}`
      : null;

  const exploreSummary =
    mode === 'explore'
      ? tab === 'area'
        ? areaSol.narration
        : tab === 'scaling'
          ? scaleSol.explanation
          : divSol.narration
      : null;

  const activeFeedbackText =
    mode === 'guided' || mode === 'sprint' ? (feedback?.text ?? null) : null;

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

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          setDemoPlaying(false);
          setDemoStep(0);
          resetFeedback();
          updateParams({ mode: m });
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {/* Sub-topic tabs */}
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5">
          {(
            [
              { id: 'area', label: 'Area Multiply', short: 'Area ×' },
              { id: 'scaling', label: 'Scaling (< = >)', short: 'Scaling' },
              { id: 'unit-div', label: 'Unit Fraction ÷', short: 'Unit ÷' },
            ] as Array<{ id: SubTab; label: string; short: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playSound('click');
                setTab(item.id);
                setDemoPlaying(false);
                setDemoStep(0);
                resetFeedback();
                updateParams({ tab: item.id });
              }}
              className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-extrabold sm:px-3 sm:text-sm ${
                tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
              }`}
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Multiply, Scale & Unit-Fraction Divide"
            steps={[
              { label: 'Area Overlap', detail: 'Shade columns for A and rows for B — overlap ÷ squares in 1 whole gives A × B.', roleClass: 'role-indigo' },
              { label: 'Scaling Check', detail: 'Factor < 1 shrinks, = 1 stays equal, and > 1 grows the start value.', roleClass: 'role-amber' },
              { label: 'Watch Division Order', detail: 'Whole ÷ 1/d makes a big whole number; 1/d ÷ whole makes a tiny fraction.', roleClass: 'role-emerald' },
            ]}
            commonMistake="When multiplying fractions, multiply top × top and bottom × bottom — do NOT add!"
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              tab === 'area'
                ? { kind: 'fractions-ops', sub: 'area', aLabel: areaSol.aLabel, bLabel: areaSol.bLabel }
                : tab === 'scaling'
                  ? { kind: 'fractions-ops', sub: 'scaling', startValue: scaleSol.startValue, factorLabel: scaleSol.factorLabel }
                  : { kind: 'fractions-ops', sub: 'unit-div', divKind: divSol.kind, whole: divSol.whole, unitDen: divSol.unitDen }
            )}
          />
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets */}
        {mode !== 'sprint' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
            {tab === 'area' &&
              AREA_FRAC_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setAreaA(p.a);
                    setAreaB(p.b);
                    setDemoPlaying(false);
                    setDemoStep(0);
                    resetFeedback();
                  }}
                  className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                    areaA.num === p.a.num && areaA.den === p.a.den && areaB.num === p.b.num && areaB.den === p.b.den
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            {tab === 'scaling' &&
              SCALING_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setScaleStart(p.startValue);
                    setScaleFactor(p.factor);
                    setDemoPlaying(false);
                    setDemoStep(0);
                    resetFeedback();
                  }}
                  className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                    scaleStart === p.startValue && scaleFactor.num === p.factor.num && scaleFactor.den === p.factor.den
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            {tab === 'unit-div' &&
              UNIT_DIV_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setDivKind(p.kind);
                    setDivWhole(p.whole);
                    setDivUnitDen(p.unitDen);
                    setDemoPlaying(false);
                    setDemoStep(0);
                    resetFeedback();
                  }}
                  className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                    divKind === p.kind && divWhole === p.whole && divUnitDen === p.unitDen
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
          </div>
        )}

        {/* Demo controls */}
        {mode === 'demo' && (
          <div className="mb-3 space-y-2.5">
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
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoMax}
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep((p) => Math.min(demoMax, p + 1));
                    playSound('step');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={demoPlaying}
                  onClick={() => {
                    if (demoStep >= demoMax) setDemoStep(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 text-xs font-bold ${
                    demoPlaying ? 'border-amber-500 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {demoPlaying ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  {demoPlaying ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep(0);
                  }}
                  aria-label="Reset demo steps"
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as SpeedKey[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={demoSpeed === s}
                      onClick={() => setDemoSpeed(s)}
                      className={`min-h-[44px] rounded-md px-2.5 py-1 capitalize ${
                        demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / {demoMax}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-bold text-teal-950 sm:text-sm">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>
          </div>
        )}

        {/* TAB 1: AREA MULTIPLY */}
        {tab === 'area' && (
          <div className="space-y-4">
            <div className="tabular-nums flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
              <span>
                {areaSol.aLabel} × {areaSol.bLabel} ={' '}
                <span className="text-emerald-700">
                  {mode === 'explore' || (mode === 'demo' && demoStep >= 3) || solved ? areaSol.mixedLabel : '?'}
                </span>
              </span>
              {(mode === 'guided' || mode === 'sprint') && <SpeakButton text={guidedPrompt} />}
            </div>

            <FractionAreaGridSvg
              solution={areaSol}
              showCols={mode !== 'demo' || demoStep >= 1}
              showRows={mode !== 'demo' || demoStep >= 2}
              showOverlap={mode === 'explore' || (mode === 'demo' && demoStep >= 3) || solved}
            />

            {mode === 'explore' && (
              <div className="space-y-2.5">
                <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold"><span>Columns (Factor A)</span><span className="tabular-nums text-indigo-800">{areaA.num}/{areaA.den}</span></div>
                    <div className="flex gap-2">
                      <input type="range" min={1} max={5} value={areaA.num} onChange={(e) => setAreaA((p) => ({ ...p, num: Number(e.target.value) }))} aria-label="Factor A numerator" className="w-full accent-indigo-600" />
                      <input type="range" min={2} max={5} value={areaA.den} onChange={(e) => setAreaA((p) => ({ ...p, den: Number(e.target.value) }))} aria-label="Factor A denominator" className="w-full accent-slate-600" />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold"><span>Rows (Factor B)</span><span className="tabular-nums text-amber-800">{areaB.num}/{areaB.den}</span></div>
                    <div className="flex gap-2">
                      <input type="range" min={1} max={5} value={areaB.num} onChange={(e) => setAreaB((p) => ({ ...p, num: Number(e.target.value) }))} aria-label="Factor B numerator" className="w-full accent-amber-500" />
                      <input type="range" min={2} max={5} value={areaB.den} onChange={(e) => setAreaB((p) => ({ ...p, den: Number(e.target.value) }))} aria-label="Factor B denominator" className="w-full accent-slate-600" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                  <span>{areaSol.narration}</span>
                  <SpeakButton text={areaSol.narration} />
                </div>
              </div>
            )}

            {(mode === 'guided' || mode === 'sprint') && !solved && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  type="text"
                  value={ansInput}
                  onChange={(e) => setAnsInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCheckText()}
                  placeholder="e.g. 1/2"
                  aria-label="Fraction product answer"
                  className="tabular-nums h-11 w-28 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                />
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setAnsInput((v) => (v.length < 7 && !v.includes('/') ? v + '/' : v));
                  }}
                  aria-label="Insert fraction slash"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-lg font-black text-[var(--ink)] hover:bg-teal-50"
                >
                  /
                </button>
                <button type="button" onClick={handleCheckText} className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white">
                  Check
                </button>
                {mode === 'guided' && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setFeedback({ kind: 'info', text: `Hint: ${areaSol.a.num} × ${areaSol.b.num} = ${areaSol.overlapSquares} overlap squares out of ${areaSol.squaresPerWhole}.` });
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                    Show Step
                  </button>
                )}
                {mode === 'sprint' && (
                  <button
                    type="button"
                    onClick={nextPreset}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
                  >
                    New Problem
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SCALING */}
        {tab === 'scaling' && (
          <div className="space-y-4">
            <div className="tabular-nums flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
              <span>
                Compare <span className="text-teal-800">{scaleSol.startValue} × {scaleSol.factorLabel}</span> to{' '}
                <span className="text-slate-700">{scaleSol.startValue}</span>
              </span>
              {(mode === 'guided' || mode === 'sprint') && <SpeakButton text={guidedPrompt} />}
            </div>

            <ScalingNumberLineSvg
              solution={scaleSol}
              showComparison={mode === 'demo' && demoStep >= 1}
              revealResult={mode === 'explore' || (mode === 'demo' && demoStep >= 2) || solved}
            />

            {mode === 'explore' && (
              <div className="space-y-2.5">
                <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold"><span>Scaling Numerator</span><span className="tabular-nums">{scaleFactor.num}</span></div>
                    <input type="range" min={1} max={8} value={scaleFactor.num} onChange={(e) => setScaleFactor((p) => ({ ...p, num: Number(e.target.value) }))} aria-label="Scaling numerator" className="w-full accent-amber-500" />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold"><span>Scaling Denominator</span><span className="tabular-nums">{scaleFactor.den}</span></div>
                    <input type="range" min={2} max={6} value={scaleFactor.den} onChange={(e) => setScaleFactor((p) => ({ ...p, den: Number(e.target.value) }))} aria-label="Scaling denominator" className="w-full accent-indigo-600" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                  <span>{scaleSol.explanation}</span>
                  <SpeakButton text={scaleSol.explanation} />
                </div>
              </div>
            )}

            {(mode === 'guided' || mode === 'sprint') && !solved && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-3 gap-2 sm:mx-auto sm:max-w-md">
                  {(
                    [
                      { id: 'less', label: 'Less than' },
                      { id: 'equal', label: 'Equal to' },
                      { id: 'greater', label: 'Greater than' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const ok = opt.id === scaleSol.relation;
                        recordOutcome(ok, getScalingFeedback(scaleSol, opt.id));
                      }}
                      className="min-h-[48px] rounded-2xl border-2 border-teal-600 bg-white px-2 text-xs font-extrabold text-teal-900 hover:bg-teal-50 sm:text-sm"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {mode === 'sprint' && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={nextPreset}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
                    >
                      New Problem
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: UNIT FRACTION DIVISION */}
        {tab === 'unit-div' && (
          <div className="space-y-4">
            <div className="tabular-nums flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
              <span>
                {divSol.kind === 'whole-by-unit'
                  ? `${divSol.whole} ÷ 1/${divSol.unitDen} = `
                  : `1/${divSol.unitDen} ÷ ${divSol.whole} = `}
                <span className="text-emerald-700">
                  {mode === 'explore' || (mode === 'demo' && demoStep >= 2) || solved ? divSol.answerLabel : '?'}
                </span>
              </span>
              {(mode === 'guided' || mode === 'sprint') && <SpeakButton text={guidedPrompt} />}
            </div>

            <UnitFractionDivSvg
              solution={divSol}
              showSlices={mode !== 'demo' || demoStep >= 1}
              revealAnswer={mode === 'explore' || (mode === 'demo' && demoStep >= 2) || solved}
            />

            {mode === 'explore' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                  <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                    <button type="button" onClick={() => setDivKind('whole-by-unit')} className={`min-h-[44px] rounded-lg px-2.5 ${divKind === 'whole-by-unit' ? 'bg-slate-800 text-white' : ''}`}>Whole ÷ 1/d</button>
                    <button type="button" onClick={() => setDivKind('unit-by-whole')} className={`min-h-[44px] rounded-lg px-2.5 ${divKind === 'unit-by-whole' ? 'bg-slate-800 text-white' : ''}`}>1/d ÷ Whole</button>
                  </div>
                  <div className="flex w-full flex-col gap-2 text-xs font-extrabold sm:flex-row sm:flex-1 sm:items-center sm:gap-4">
                    <label className="tabular-nums flex flex-1 items-center gap-2">Whole: {divWhole} <input type="range" min={2} max={6} value={divWhole} onChange={(e) => setDivWhole(Number(e.target.value))} className="w-full accent-teal-700" /></label>
                    <label className="tabular-nums flex flex-1 items-center gap-2">d: {divUnitDen} <input type="range" min={2} max={6} value={divUnitDen} onChange={(e) => setDivUnitDen(Number(e.target.value))} className="w-full accent-indigo-600" /></label>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                  <span>{divSol.narration}</span>
                  <SpeakButton text={divSol.narration} />
                </div>
              </div>
            )}

            {(mode === 'guided' || mode === 'sprint') && !solved && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  type="text"
                  value={ansInput}
                  onChange={(e) => setAnsInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCheckText()}
                  placeholder={divSol.kind === 'whole-by-unit' ? 'Whole #' : '1/x'}
                  aria-label="Unit fraction division answer"
                  className="tabular-nums h-11 w-28 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                />
                {divSol.kind === 'unit-by-whole' && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setAnsInput((v) => (v.length < 7 && !v.includes('/') ? v + '/' : v));
                    }}
                    aria-label="Insert fraction slash"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] text-lg font-black text-[var(--ink)] hover:bg-teal-50"
                  >
                    /
                  </button>
                )}
                <button type="button" onClick={handleCheckText} className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white">
                  Check
                </button>
                {mode === 'guided' && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setFeedback({
                        kind: 'info',
                        text:
                          divSol.kind === 'whole-by-unit'
                            ? `Hint: Each 1 whole splits into ${divSol.unitDen} pieces of 1/${divSol.unitDen}, so ${divSol.whole} × ${divSol.unitDen} = ?`
                            : `Hint: Splitting 1/${divSol.unitDen} into ${divSol.whole} equal shares makes smaller pieces of 1/(${divSol.unitDen} × ${divSol.whole}).`,
                      });
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                    Show Step
                  </button>
                )}
                {mode === 'sprint' && (
                  <button
                    type="button"
                    onClick={nextPreset}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
                  >
                    New Problem
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Feedback + Next */}
        {(mode === 'guided' || mode === 'sprint') && feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
              feedback.kind === 'ok'
                ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                : feedback.kind === 'info'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-rose-300 bg-rose-50 text-rose-900'
            }`}
          >
            <span>
              {feedback.kind === 'ok' && <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" />}
              {feedback.text}
            </span>
            <div className="flex items-center gap-2">
              <SpeakButton text={feedback.text} />
              {solved && (
                <button type="button" onClick={nextPreset} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white">
                  <Dices className="h-3.5 w-3.5" />
                  Next Problem →
                </button>
              )}
            </div>
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
