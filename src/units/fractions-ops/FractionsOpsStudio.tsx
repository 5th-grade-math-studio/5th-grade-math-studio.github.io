import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Dices, RotateCcw } from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { fractionsEqual, parseFractionInput } from '../../math/fractions.ts';
import {
  AREA_FRAC_PRESETS,
  getAreaFractionFeedback,
  getUnitDivFeedback,
  SCALING_PRESETS,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
  UNIT_DIV_PRESETS,
} from '../../math/fractionsOps.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { FractionAreaGridSvg } from './components/FractionAreaGridSvg.tsx';
import { ScalingNumberLineSvg } from './components/ScalingNumberLineSvg.tsx';
import { UnitFractionDivSvg } from './components/UnitFractionDivSvg.tsx';
import { buildFractionsOpsWorksheet } from './worksheet.ts';

type SubTab = 'area' | 'scaling' | 'unit-div';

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
  const { triggerPrint, printOverlay } = useWorksheetPrint(buildFractionsOpsWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<SubTab>(
    params.tab === 'scaling' || params.tab === 'unit-div' ? params.tab : 'area'
  );

  // Area multiply state
  const [areaIdx, setAreaIdx] = useState(0);
  const areaPreset = AREA_FRAC_PRESETS[areaIdx];
  const areaSol = useMemo(() => solveAreaFractionMultiply(areaPreset.a, areaPreset.b), [areaPreset]);

  // Scaling state
  const [scaleIdx, setScaleIdx] = useState(0);
  const scalePreset = SCALING_PRESETS[scaleIdx];
  const scaleSol = useMemo(() => solveScaling(scalePreset.startValue, scalePreset.factor), [scalePreset]);

  // Unit fraction div state
  const [divIdx, setDivIdx] = useState(0);
  const divPreset = UNIT_DIV_PRESETS[divIdx];
  const divSol = useMemo(
    () => solveUnitFractionDivision(divPreset.kind, divPreset.whole, divPreset.unitDen),
    [divPreset]
  );

  // Demo step (0..3)
  const [demoStep, setDemoStep] = useState(0);

  // Guided / Sprint shared state
  const [ansInput, setAnsInput] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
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
    if (tab === 'area') setAreaIdx((i) => (i + 1) % AREA_FRAC_PRESETS.length);
    if (tab === 'scaling') setScaleIdx((i) => (i + 1) % SCALING_PRESETS.length);
    if (tab === 'unit-div') setDivIdx((i) => (i + 1) % UNIT_DIV_PRESETS.length);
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

  const demoNarration =
    mode === 'demo'
      ? tab === 'area'
        ? demoStep === 0
          ? `Start with 1 whole square for ${areaSol.aLabel} × ${areaSol.bLabel}. Click Next to shade the columns.`
          : demoStep === 1
            ? `Shade ${areaSol.aLabel} across the columns.`
            : demoStep === 2
              ? `Shade ${areaSol.bLabel} across the rows.`
              : areaSol.narration
        : tab === 'scaling'
          ? demoStep < 2
            ? `Compare ${scaleSol.startValue} × ${scaleSol.factorLabel} to ${scaleSol.startValue}. Look at whether ${scaleSol.factorLabel} is less than, equal to, or greater than 1.`
            : scaleSol.explanation
          : demoStep < 2
            ? `Explore ${divSol.kind === 'whole-by-unit' ? `${divSol.whole} ÷ 1/${divSol.unitDen}` : `1/${divSol.unitDen} ÷ ${divSol.whole}`}. Click Next to see the answer.`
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
          setDemoStep(0);
          resetFeedback();
          updateParams({ mode: m });
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
      />

      <section className="studio-card rounded-3xl p-3 sm:p-5">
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
                setDemoStep(0);
                resetFeedback();
                updateParams({ tab: item.id });
              }}
              className={`min-h-[40px] rounded-xl px-2 py-2 text-xs font-extrabold sm:px-3 sm:text-sm ${
                tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
              }`}
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets */}
        <div className="no-scrollbar mb-3 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
          <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
          {tab === 'area' &&
            AREA_FRAC_PRESETS.map((p, i) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setAreaIdx(i);
                  setDemoStep(0);
                  resetFeedback();
                }}
                className={`min-h-[36px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold sm:min-h-0 ${
                  areaIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          {tab === 'scaling' &&
            SCALING_PRESETS.map((p, i) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setScaleIdx(i);
                  setDemoStep(0);
                  resetFeedback();
                }}
                className={`min-h-[36px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold sm:min-h-0 ${
                  scaleIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          {tab === 'unit-div' &&
            UNIT_DIV_PRESETS.map((p, i) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setDivIdx(i);
                  setDemoStep(0);
                  resetFeedback();
                }}
                className={`min-h-[36px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold sm:min-h-0 ${
                  divIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                {p.label}
              </button>
            ))}
        </div>

        {/* Demo controls */}
        {mode === 'demo' && (
          <div className="mb-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex gap-1.5">
                <button type="button" disabled={demoStep === 0} onClick={() => setDemoStep((p) => Math.max(0, p - 1))} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40"><ArrowLeft className="h-3.5 w-3.5" />Prev</button>
                <button type="button" disabled={demoStep >= 3} onClick={() => setDemoStep((p) => Math.min(3, p + 1))} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40">Next<ArrowRight className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => setDemoStep(0)} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold"><RotateCcw className="h-3.5 w-3.5" /></button>
              </div>
              <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                Step {demoStep} / 3
              </span>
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
            <div className="flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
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
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                <span>{areaSol.narration}</span>
                <SpeakButton text={areaSol.narration} />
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
                <button type="button" onClick={handleCheckText} className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white">
                  Check
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SCALING */}
        {tab === 'scaling' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
              <span>
                Compare <span className="text-teal-800">{scaleSol.startValue} × {scaleSol.factorLabel}</span> to{' '}
                <span className="text-slate-700">{scaleSol.startValue}</span>
              </span>
              {(mode === 'guided' || mode === 'sprint') && <SpeakButton text={guidedPrompt} />}
            </div>

            <ScalingNumberLineSvg
              solution={scaleSol}
              revealResult={mode === 'explore' || (mode === 'demo' && demoStep >= 2) || solved}
            />

            {mode === 'explore' && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                <span>{scaleSol.explanation}</span>
                <SpeakButton text={scaleSol.explanation} />
              </div>
            )}

            {(mode === 'guided' || mode === 'sprint') && !solved && (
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
                      recordOutcome(ok, ok ? scaleSol.explanation : `Check whether ${scaleSol.factorLabel} is < 1, = 1, or > 1!`);
                    }}
                    className="min-h-[48px] rounded-2xl border-2 border-teal-600 bg-white px-2 text-xs font-extrabold text-teal-900 hover:bg-teal-50 sm:text-sm"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: UNIT FRACTION DIVISION */}
        {tab === 'unit-div' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-2 text-center text-2xl font-black text-[var(--ink)] sm:text-3xl">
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
              revealAnswer={mode === 'explore' || (mode === 'demo' && demoStep >= 2) || solved}
            />

            {mode === 'explore' && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-bold text-teal-950 sm:text-sm">
                <span>{divSol.narration}</span>
                <SpeakButton text={divSol.narration} />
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
                <button type="button" onClick={handleCheckText} className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white">
                  Check
                </button>
              </div>
            )}
          </div>
        )}

        {/* Feedback + Next */}
        {(mode === 'guided' || mode === 'sprint') && feedback && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
              feedback.kind === 'ok'
                ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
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
