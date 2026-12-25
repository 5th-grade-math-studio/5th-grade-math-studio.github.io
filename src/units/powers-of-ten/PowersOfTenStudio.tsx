import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Dices, Lightbulb, Pause, Play, RotateCcw } from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { buildPowersOfTenWorksheet } from './worksheet.ts';
import {
  exactNumericStringsEqual,
  generateRandomMetricProblem,
  generateRandomPowerShift,
  getMetricFeedback,
  getPowerOfTenInfo,
  getPowerShiftFeedback,
  METRIC_PRESETS,
  POWER_SHIFT_PRESETS,
  shiftByPowerOfTen,
} from '../../math/powersOfTen.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { ExponentShiftBoard } from './components/ExponentShiftBoard.tsx';
import { MetricLadderSvg } from './components/MetricLadderSvg.tsx';

type SubTab = 'exponents' | 'metric';

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Base / Value', swatchClass: 'role-slate' },
  { label: '×10ⁿ (Left)', swatchClass: 'role-amber' },
  { label: '÷10ⁿ (Right)', swatchClass: 'role-indigo' },
  { label: 'Result', swatchClass: 'role-emerald' },
];

interface PowersOfTenStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): SubTab {
  return raw === 'metric' ? 'metric' : 'exponents';
}

export function PowersOfTenStudio({ params, updateParams }: PowersOfTenStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildPowersOfTenWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<SubTab>(() => parseTab(params.tab));
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Exponents tab state
  const [numDraft, setNumDraft] = useState('4.75');
  const [numVal, setNumVal] = useState('4.75');
  const [numDraftErr, setNumDraftErr] = useState<string | null>(null);
  const [op, setOp] = useState<'mul' | 'div'>('mul');
  const [exp, setExp] = useState(2);

  // Metric tab state
  const [metricIdx, setMetricIdx] = useState(0);
  const metricPreset = METRIC_PRESETS[metricIdx];

  const shiftSol = useMemo(() => shiftByPowerOfTen(numVal, op, exp), [numVal, op, exp]);
  const expInfo = useMemo(() => getPowerOfTenInfo(exp), [exp]);
  const metricExpInfo = useMemo(() => getPowerOfTenInfo(metricPreset.exponent), [metricPreset.exponent]);

  // Demo (0..3 steps with Auto-Play) / Guided / Sprint state
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [ansInput, setAnsInput] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStep(0);
    setAnsInput('');
    setFeedback(null);
    setSolved(false);
    setHintShown(false);
  }, [params.tab]);

  const resetFeedback = () => {
    setAnsInput('');
    setFeedback(null);
    setSolved(false);
    setHintShown(false);
  };

  const applyCustomNum = () => {
    const res = shiftByPowerOfTen(numDraft, op, exp);
    if (!res.valid) {
      playSound('nudge');
      setNumDraftErr(res.error ?? 'Enter a valid non-negative number or decimal.');
      return;
    }
    playSound('click');
    setNumDraftErr(null);
    setNumVal(res.input);
    setNumDraft(res.input);
    setDemoStep(0);
    resetFeedback();
  };

  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= 3) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      setDemoStep((p) => {
        const next = Math.min(3, p + 1);
        playSound(next === 3 ? 'complete' : 'step');
        return next;
      });
    }, 1500);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.min(3, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode]);

  const handleCheck = useCallback(() => {
    if (solved || !ansInput.trim()) return;
    if (tab === 'exponents') {
      const ok = exactNumericStringsEqual(ansInput, shiftSol.result);
      playSound(ok ? 'correct' : 'nudge');
      setFeedback({ kind: ok ? 'ok' : 'err', text: ok ? shiftSol.narration : getPowerShiftFeedback(shiftSol, ansInput) });
      if (ok) {
        setSolved(true);
        if (mode === 'sprint') {
          setSprintStats((p) => ({ score: p.score + 25, streak: p.streak + 1, attempts: p.attempts + 1, correct: p.correct + 1, solved: p.solved + 1 }));
        }
      } else if (mode === 'sprint') {
        setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      }
    } else {
      const ok = exactNumericStringsEqual(ansInput, metricPreset.result);
      playSound(ok ? 'correct' : 'nudge');
      setFeedback({ kind: ok ? 'ok' : 'err', text: ok ? metricPreset.explanation : getMetricFeedback(metricPreset, ansInput) });
      if (ok) {
        setSolved(true);
        if (mode === 'sprint') {
          setSprintStats((p) => ({ score: p.score + 25, streak: p.streak + 1, attempts: p.attempts + 1, correct: p.correct + 1, solved: p.solved + 1 }));
        }
      } else if (mode === 'sprint') {
        setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      }
    }
  }, [solved, ansInput, tab, shiftSol, metricPreset, mode, playSound]);

  const nextProblem = () => {
    playSound('click');
    resetFeedback();
    if (tab === 'exponents') {
      const p = generateRandomPowerShift(`${numVal}-${op}-${exp}`);
      setNumVal(p.input);
      setNumDraft(p.input);
      setNumDraftErr(null);
      setOp(p.op);
      setExp(p.exp);
    } else {
      const next = generateRandomMetricProblem(metricPreset.id);
      const idx = METRIC_PRESETS.findIndex((m) => m.id === next.id);
      setMetricIdx(idx >= 0 ? idx : (metricIdx + 1) % METRIC_PRESETS.length);
    }
  };

  useEffect(() => {
    if ((mode === 'guided' || mode === 'sprint') && !solved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleCheck();
        else if (key === 'BACKSPACE') setAnsInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setAnsInput('');
        else if (key === '.') setAnsInput((v) => (v.includes('.') ? v : v + '.'));
        else setAnsInput((v) => (v.length < 9 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, solved, handleCheck, registerKeypadHandler]);

  const feedbackSpeech = mode === 'guided' || mode === 'sprint' ? (feedback?.text ?? null) : null;
  const demoNarration =
    mode === 'demo'
      ? tab === 'exponents'
        ? demoStep === 0
          ? `Start with ${shiftSol.input} ${shiftSol.op === 'mul' ? '×' : '÷'} ${shiftSol.powerSymbol}. Click Next to expand the exponent.`
          : demoStep === 1
            ? exp === 1
              ? `${shiftSol.powerSymbol} = ${expInfo.valueStr}. Notice there is 1 zero!`
              : `${shiftSol.powerSymbol} = ${expInfo.expanded} = ${expInfo.valueStr}. Notice there are ${exp} zeros!`
            : demoStep === 2
              ? `Since we ${shiftSol.op === 'mul' ? 'multiply (make BIGGER)' : 'divide (make SMALLER)'}, ${shiftSol.directionLabel.toLowerCase()}.`
              : shiftSol.narration
        : demoStep === 0
          ? `Convert ${metricPreset.value} ${metricPreset.fromUnit} to ${metricPreset.toUnit}. Click Next to find the power of 10.`
          : demoStep === 1
            ? `${
                metricPreset.op === 'mul'
                  ? `1 ${metricPreset.fromUnit} = ${metricExpInfo.valueStr} ${metricPreset.toUnit}`
                  : `${metricExpInfo.valueStr} ${metricPreset.fromUnit} = 1 ${metricPreset.toUnit}`
              }, so converting ${metricPreset.fromUnit} to ${metricPreset.toUnit} uses a factor of ${metricExpInfo.symbol} (${metricPreset.exponent} digit shift${metricPreset.exponent === 1 ? '' : 's'}).`
            : demoStep === 2
              ? `${metricPreset.op === 'mul' ? 'Larger → smaller means multiply (shift digits LEFT)' : 'Smaller → larger means divide (shift digits RIGHT)'} ${metricPreset.exponent} place${metricPreset.exponent === 1 ? '' : 's'}.`
              : metricPreset.explanation
      : null;
  const guidedPrompt =
    mode === 'guided' || mode === 'sprint'
      ? tab === 'exponents'
        ? `What is ${shiftSol.input} ${shiftSol.op === 'mul' ? '×' : '÷'} ${shiftSol.powerSymbol}?`
        : `Convert ${metricPreset.value} ${metricPreset.fromUnit} to ${metricPreset.toUnit}.`
      : null;
  const exploreSummary =
    mode === 'explore' ? (tab === 'exponents' ? shiftSol.narration : metricPreset.explanation) : null;

  const activeSpeechText = feedbackSpeech ?? demoNarration ?? guidedPrompt ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const storyProblem = useMemo(
    () =>
      buildWordProblem(
        tab === 'exponents'
          ? {
              kind: 'powers-of-ten',
              sub: 'exponents',
              input: shiftSol.input,
              op: shiftSol.op,
              exp: shiftSol.exponent,
              powerSymbol: shiftSol.powerSymbol,
            }
          : {
              kind: 'powers-of-ten',
              sub: 'metric',
              value: metricPreset.value,
              fromUnit: metricPreset.fromUnit,
              toUnit: metricPreset.toUnit,
              op: metricPreset.op,
              exp: metricPreset.exponent,
            }
      ),
    [tab, shiftSol, metricPreset]
  );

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

      <section className="studio-card rounded-3xl p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
          {(
            [
              { id: 'exponents', label: 'Exponents & ×/÷ 10ⁿ' },
              { id: 'metric', label: 'Metric Conversions' },
            ] as Array<{ id: SubTab; label: string }>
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
              className={`min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-extrabold sm:flex-none sm:text-sm ${
                tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Powers of 10 Shift Rule"
            steps={[
              { label: 'Count the Exponent', detail: '10³ = 10 × 10 × 10 = 1,000 (3 zeros = 3 shifts).', roleClass: 'role-slate' },
              { label: 'Pick Direction', detail: 'Multiply = shift digits LEFT (bigger). Divide = shift RIGHT (smaller).', roleClass: 'role-amber' },
              { label: 'Fill Empty Spots', detail: 'Drop in 0 placeholders whenever digits slide past the decimal.', roleClass: 'role-emerald' },
            ]}
            commonMistake="10³ is NOT 10 × 3 = 30 — it is 10 multiplied by itself 3 times (1,000)!"
          />
          <StoryContextCard problem={storyProblem} className="mb-3" />
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets (hidden in Sprint) */}
        {mode !== 'sprint' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
            {tab === 'exponents'
              ? POWER_SHIFT_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setNumVal(p.input);
                      setNumDraft(p.input);
                      setNumDraftErr(null);
                      setOp(p.op);
                      setExp(p.exp);
                      setDemoPlaying(false);
                      setDemoStep(0);
                      resetFeedback();
                    }}
                    className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      numVal === p.input && op === p.op && exp === p.exp ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))
              : METRIC_PRESETS.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setMetricIdx(i);
                      setDemoPlaying(false);
                      setDemoStep(0);
                      resetFeedback();
                    }}
                    className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      metricIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                    }`}
                  >
                    {p.value} {p.fromUnit} → {p.toUnit}
                  </button>
                ))}
          </div>
        )}

        {/* Custom Controls for exponents (Explore, Demo, & Guided) */}
        {(mode === 'explore' || mode === 'demo' || mode === 'guided') && tab === 'exponents' && (
          <div className="mb-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="decimal"
                  value={numDraft}
                  onChange={(e) => {
                    setNumDraft(e.target.value);
                    if (numDraftErr) setNumDraftErr(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyCustomNum();
                  }}
                  aria-label="Decimal value"
                  className="tabular-nums h-10 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white text-center text-sm font-black"
                />
                <button
                  type="button"
                  onClick={applyCustomNum}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-3 text-xs font-extrabold text-white"
                >
                  Show
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                  <button type="button" onClick={() => { setOp('mul'); setDemoStep(0); resetFeedback(); }} className={`min-h-[44px] rounded-lg px-2.5 ${op === 'mul' ? 'bg-amber-700 text-white' : ''}`}>× Multiply</button>
                  <button type="button" onClick={() => { setOp('div'); setDemoStep(0); resetFeedback(); }} className={`min-h-[44px] rounded-lg px-2.5 ${op === 'div' ? 'bg-indigo-600 text-white' : ''}`}>÷ Divide</button>
                </div>
                <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                  {[1, 2, 3, 4].map((e) => (
                    <button key={e} type="button" onClick={() => { setExp(e); setDemoStep(0); resetFeedback(); }} className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-2.5 ${exp === e ? 'bg-slate-800 text-white' : ''}`}>{getPowerOfTenInfo(e).symbol}</button>
                  ))}
                </div>
              </div>
            </div>
            {numDraftErr && (
              <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                {numDraftErr}
              </div>
            )}
          </div>
        )}

        {/* Demo controls (4-step walkthrough with Auto-Play) */}
        {mode === 'demo' && (
          <div className="mb-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={demoStep === 0} onClick={() => { setDemoPlaying(false); setDemoStep((p) => Math.max(0, p - 1)); }} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40"><ArrowLeft className="h-3.5 w-3.5" />Prev</button>
                <button type="button" disabled={demoStep >= 3} onClick={() => { setDemoPlaying(false); setDemoStep((p) => Math.min(3, p + 1)); }} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40">Next<ArrowRight className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => { if (demoStep >= 3) setDemoStep(0); setDemoPlaying((p) => !p); }} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold">{demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}{demoPlaying ? 'Pause' : 'Auto-Play'}</button>
                <button type="button" onClick={() => { setDemoPlaying(false); setDemoStep(0); }} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold"><RotateCcw className="h-3.5 w-3.5" />Reset</button>
              </div>
              <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">Step {demoStep} / 3</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>
          </div>
        )}

        {mode === 'explore' && exploreSummary && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-muted)] sm:text-sm">
            <span className="tabular-nums">{exploreSummary}</span>
            <SpeakButton text={exploreSummary} />
          </div>
        )}

        {(mode === 'guided' || mode === 'sprint') && guidedPrompt && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-sm font-extrabold text-teal-950">
            <span className="tabular-nums">{guidedPrompt}</span>
            <SpeakButton text={guidedPrompt} />
          </div>
        )}

        {tab === 'exponents' ? (
          <ExponentShiftBoard
            solution={shiftSol}
            revealExpanded={mode !== 'demo' || demoStep >= 1}
            revealShift={mode !== 'demo' || demoStep >= 2}
            revealResult={mode === 'explore' || (mode === 'demo' && demoStep >= 3) || solved}
          />
        ) : (
          <MetricLadderSvg
            preset={metricPreset}
            revealFactor={
              mode === 'explore' ||
              (mode === 'demo' && demoStep >= 1) ||
              (mode === 'guided' && (solved || hintShown)) ||
              (mode === 'sprint' && solved)
            }
            revealResult={mode === 'explore' || (mode === 'demo' && demoStep >= 3) || solved}
          />
        )}

        {(mode === 'guided' || mode === 'sprint') && !solved && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={ansInput}
              onChange={(e) => setAnsInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
              placeholder="Answer"
              aria-label="Powers of 10 answer"
              className="tabular-nums h-11 w-32 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
            />
            <button type="button" onClick={handleCheck} className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white">Check</button>
            {mode === 'guided' && (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setHintShown(true);
                  setFeedback({
                    kind: 'info',
                    text:
                      tab === 'exponents'
                        ? `Hint: ${shiftSol.powerSymbol} = ${expInfo.valueStr}. Shift every digit ${exp} place(s) ${op === 'mul' ? 'LEFT' : 'RIGHT'}.`
                        : `Hint: ${metricPreset.fromUnit} → ${metricPreset.toUnit} uses ${metricPreset.op === 'mul' ? '×' : '÷'} ${metricExpInfo.symbol}.`,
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
                onClick={nextProblem}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
              >
                New Problem
              </button>
            )}
          </div>
        )}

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
                <button type="button" onClick={nextProblem} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white">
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
