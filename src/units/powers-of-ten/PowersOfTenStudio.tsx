import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Dices, RotateCcw } from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { stopSpeaking } from '../../utils/speech.ts';
import { buildPowersOfTenWorksheet } from './worksheet.ts';
import {
  exactNumericStringsEqual,
  getPowerShiftFeedback,
  METRIC_PRESETS,
  POWER_SHIFT_PRESETS,
  shiftByPowerOfTen,
} from '../../math/powersOfTen.ts';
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

export function PowersOfTenStudio({ params, updateParams }: PowersOfTenStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, printOverlay } = useWorksheetPrint(buildPowersOfTenWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<SubTab>(params.tab === 'metric' ? 'metric' : 'exponents');

  // Exponents tab state
  const [numDraft, setNumDraft] = useState('4.75');
  const [numVal, setNumVal] = useState('4.75');
  const [op, setOp] = useState<'mul' | 'div'>('mul');
  const [exp, setExp] = useState(2);

  // Metric tab state
  const [metricIdx, setMetricIdx] = useState(0);
  const metricPreset = METRIC_PRESETS[metricIdx];

  const shiftSol = useMemo(() => shiftByPowerOfTen(numVal, op, exp), [numVal, op, exp]);

  // Demo / Guided / Sprint state
  const [demoStep, setDemoStep] = useState(0);
  const [ansInput, setAnsInput] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [presetIdx, setPresetIdx] = useState(0);

  const resetFeedback = () => {
    setAnsInput('');
    setFeedback(null);
    setSolved(false);
  };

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
      setFeedback({ kind: ok ? 'ok' : 'err', text: ok ? metricPreset.explanation : `Use ${metricPreset.op === 'mul' ? '×' : '÷'} 10^${metricPreset.exponent} and shift the decimal ${metricPreset.exponent} place(s)!` });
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

  const nextPreset = () => {
    playSound('click');
    resetFeedback();
    if (tab === 'exponents') {
      const nextIdx = (presetIdx + 1) % POWER_SHIFT_PRESETS.length;
      const p = POWER_SHIFT_PRESETS[nextIdx];
      setPresetIdx(nextIdx);
      setNumVal(p.input);
      setNumDraft(p.input);
      setOp(p.op);
      setExp(p.exp);
    } else {
      setMetricIdx((i) => (i + 1) % METRIC_PRESETS.length);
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

  // Read Aloud speech registration (priority: feedback > demoNarration > guidedPrompt > exploreSummary)
  const feedbackSpeech = (mode === 'guided' || mode === 'sprint') ? (feedback?.text ?? null) : null;
  const demoNarration =
    mode === 'demo'
      ? tab === 'exponents'
        ? demoStep === 0
          ? `Ready to shift ${shiftSol.input} ${shiftSol.op === 'mul' ? '×' : '÷'} ${shiftSol.powerSymbol}. Click Reveal to see digits shift.`
          : shiftSol.narration
        : demoStep === 0
          ? `Convert ${metricPreset.value} ${metricPreset.fromUnit} to ${metricPreset.toUnit}. Click Reveal to see the conversion.`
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

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          setDemoStep(0);
          resetFeedback();
          updateParams({ mode: m });
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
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
                setDemoStep(0);
                resetFeedback();
                updateParams({ tab: item.id });
              }}
              className={`min-h-[40px] flex-1 rounded-xl px-3 py-2 text-xs font-extrabold sm:flex-none sm:text-sm ${
                tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets */}
        <div className="no-scrollbar mb-3 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
          <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
          {tab === 'exponents'
            ? POWER_SHIFT_PRESETS.map((p, i) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPresetIdx(i);
                    setNumVal(p.input);
                    setNumDraft(p.input);
                    setOp(p.op);
                    setExp(p.exp);
                    setDemoStep(0);
                    resetFeedback();
                  }}
                  className={`min-h-[36px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold sm:min-h-0 ${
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
                    setDemoStep(0);
                    resetFeedback();
                  }}
                  className={`min-h-[36px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold sm:min-h-0 ${
                    metricIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {p.value} {p.fromUnit} → {p.toUnit}
                </button>
              ))}
        </div>

        {/* Explore controls for exponents */}
        {mode === 'explore' && tab === 'exponents' && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="decimal"
                value={numDraft}
                onChange={(e) => setNumDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setNumVal(numDraft)}
                aria-label="Decimal value"
                className="tabular-nums h-10 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white text-center text-sm font-black"
              />
              <button type="button" onClick={() => setNumVal(numDraft)} className="min-h-[40px] rounded-xl bg-teal-700 px-3 text-xs font-extrabold text-white">Show</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                <button type="button" onClick={() => setOp('mul')} className={`min-h-[34px] rounded-lg px-2.5 ${op === 'mul' ? 'bg-amber-500 text-white' : ''}`}>× Multiply</button>
                <button type="button" onClick={() => setOp('div')} className={`min-h-[34px] rounded-lg px-2.5 ${op === 'div' ? 'bg-indigo-600 text-white' : ''}`}>÷ Divide</button>
              </div>
              <div className="flex rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                {[1, 2, 3, 4].map((e) => (
                  <button key={e} type="button" onClick={() => setExp(e)} className={`min-h-[34px] rounded-lg px-2.5 ${exp === e ? 'bg-slate-800 text-white' : ''}`}>10^{e}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Demo controls */}
        {mode === 'demo' && (
          <div className="mb-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex gap-1.5">
                <button type="button" disabled={demoStep === 0} onClick={() => setDemoStep(0)} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40"><ArrowLeft className="h-3.5 w-3.5" />Prev</button>
                <button type="button" disabled={demoStep >= 1} onClick={() => setDemoStep(1)} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40">Reveal<ArrowRight className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => setDemoStep(0)} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold"><RotateCcw className="h-3.5 w-3.5" /></button>
              </div>
              <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">Step {demoStep} / 1</span>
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
          <ExponentShiftBoard solution={shiftSol} revealResult={mode === 'explore' || (mode === 'demo' && demoStep >= 1) || solved} />
        ) : (
          <MetricLadderSvg preset={metricPreset} revealResult={mode === 'explore' || (mode === 'demo' && demoStep >= 1) || solved} />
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
              className="tabular-nums h-11 w-32 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
            />
            <button type="button" onClick={handleCheck} className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white">Check</button>
          </div>
        )}

        {(mode === 'guided' || mode === 'sprint') && feedback && (
          <div className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${feedback.kind === 'ok' ? 'border-emerald-400 bg-emerald-50 text-emerald-950' : 'border-rose-300 bg-rose-50 text-rose-900'}`}>
            <span>
              {feedback.kind === 'ok' && <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" />}
              {feedback.text}
            </span>
            <div className="flex items-center gap-2">
              <SpeakButton text={feedback.text} />
              {solved && (
                <button type="button" onClick={nextPreset} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white">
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
