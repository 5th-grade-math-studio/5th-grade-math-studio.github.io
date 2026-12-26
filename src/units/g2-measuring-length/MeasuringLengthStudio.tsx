import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { EarlyReaderToggle } from '../../components/EarlyReaderToggle.tsx';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { RulerMeasureSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  LENGTH_LINE_PLOT_DATASETS,
  MEASURE_PRESETS,
  analyzeLengthLinePlot,
  buildCompareLengthDemoSteps,
  buildLinePlotDemoSteps,
  buildRulerDemoSteps,
  formatUnitCount,
  generateG2Unit3SprintProblem,
  getG2Unit3SprintKey,
  getLengthCompareFeedback,
  getLinePlotFeedback,
  getRulerMeasureFeedback,
  getRulerMaxForUnit,
  singularizeLengthItem,
  validateLengthMeasurement,
  type G2Unit3SprintProblem,
  type G2Unit3Tab,
  type LengthUnit,
} from '../../math/g2MeasuringLength.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { LengthLinePlotSvg } from './components/LengthLinePlotSvg.tsx';
import { OffsetRulerSvg } from './components/OffsetRulerSvg.tsx';
import { buildG2MeasuringLengthWorksheet } from './worksheet.ts';

interface MeasuringLengthStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Measured Object', swatchClass: 'role-emerald' },
  { label: 'Ruler Scale', swatchClass: 'role-amber' },
  { label: 'Difference', swatchClass: 'role-indigo' },
];

function parseTab(raw?: string): G2Unit3Tab {
  if (raw === 'compare' || raw === 'line-plot') return raw;
  return 'ruler';
}

function parseUnit(raw?: string): LengthUnit {
  return raw === 'cm' ? 'cm' : 'in';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function MeasuringLengthStudio({ params, updateParams }: MeasuringLengthStudioProps) {
  const [unit, setUnit] = useState<LengthUnit>(() => parseUnit(params.unit));
  const [length, setLength] = useState<number>(() => parseBoundedInt(params.len, 6, 1, 25));
  const [startTick, setStartTick] = useState<number>(() => parseBoundedInt(params.start, 0, 0, 10));
  const [objectLabel, setObjectLabel] = useState<string>('Pencil');

  // Compare tab state
  const [compareLen, setCompareLen] = useState<number>(4);
  const [compareLabel, setCompareLabel] = useState<string>('Eraser');

  // Line plot tab state
  const [plotIdx, setPlotIdx] = useState(0);
  const [plotValues, setPlotValues] = useState<number[]>(() => [...LENGTH_LINE_PLOT_DATASETS[0].values]);
  const [plotQuestionKind, setPlotQuestionKind] = useState<'range' | 'most-common' | 'total'>('range');

  // Custom Demo loader
  const [draftLen, setDraftLen] = useState(() => String(parseBoundedInt(params.len, 6, 1, 25)));
  const [draftStart, setDraftStart] = useState(() => String(parseBoundedInt(params.start, 0, 0, 10)));
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);

  // Guided state
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | G2Unit3Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G2Unit3SprintProblem>(() =>
    generateG2Unit3SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const maxUnits = getRulerMaxForUnit(unit);
  const safeLen = Math.min(length, maxUnits - startTick);
  const safeCompareLen = Math.min(compareLen, maxUnits);

  const activeDataset = useMemo(() => {
    const base = LENGTH_LINE_PLOT_DATASETS[plotIdx] ?? LENGTH_LINE_PLOT_DATASETS[0];
    return { ...base, values: plotValues };
  }, [plotIdx, plotValues]);

  const plotStats = useMemo(() => analyzeLengthLinePlot(activeDataset.values), [activeDataset]);

  const demoSteps = useMemo(() => {
    const t = parseTab(params.tab);
    if (t === 'compare') {
      return buildCompareLengthDemoSteps(unit, safeLen, safeCompareLen, objectLabel, compareLabel);
    }
    if (t === 'line-plot') {
      return buildLinePlotDemoSteps(activeDataset);
    }
    return buildRulerDemoSteps(unit, safeLen, startTick, objectLabel);
  }, [params.tab, unit, safeLen, safeCompareLen, objectLabel, compareLabel, activeDataset, startTick]);

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = demoSteps[speechStep] ?? demoSteps[0];
      return s ? `${s.title}. ${s.narration}` : null;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'compare') {
        return `How many ${unit} longer is the longer object between ${formatUnitCount(safeLen, unit)} and ${formatUnitCount(safeCompareLen, unit)}?`;
      }
      if (currentTabFromParams === 'line-plot') {
        return plotQuestionKind === 'range'
          ? `Find the difference between the longest and shortest ${activeDataset.itemLabel} on ${activeDataset.title}.`
          : plotQuestionKind === 'most-common'
            ? `Which length appears most often on ${activeDataset.title}?`
            : `How many ${activeDataset.itemLabel} are shown in all on ${activeDataset.title}?`;
      }
      return `Measure the ${objectLabel.toLowerCase()} in ${unit}.`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'compare') {
      return `${objectLabel} is ${formatUnitCount(safeLen, unit)} and ${compareLabel} is ${formatUnitCount(safeCompareLen, unit)}. Difference is ${formatUnitCount(Math.abs(safeLen - safeCompareLen), unit)}.`;
    }
    if (currentTabFromParams === 'line-plot') {
      return `${activeDataset.title}: most common is ${formatUnitCount(plotStats.mostCommon, activeDataset.unit)}, range is ${formatUnitCount(plotStats.range, activeDataset.unit)}.`;
    }
    return `${objectLabel} measures ${formatUnitCount(safeLen, unit)} on the ${unit} ruler.`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    demoSteps,
    speechStep,
    guidedFeedback,
    unit,
    safeLen,
    safeCompareLen,
    plotQuestionKind,
    activeDataset,
    objectLabel,
    sprintFeedback,
    sprintProblem,
    compareLabel,
    plotStats,
  ]);

  const checkGuidedRef = useRef<() => void>(() => {});
  const checkSprintRef = useRef<() => void>(() => {});

  const keypadHandler = useMemo(() => {
    if (currentModeFromParams === 'guided' && !guidedDone) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkGuidedRef.current();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    if (currentModeFromParams === 'sprint' && !sprintSolved) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    return null;
  }, [currentModeFromParams, guidedDone, sprintSolved]);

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
    earlyReaderMode,
    setEarlyReaderMode,
    triggerPrint,
    triggerDownloadPdf,
    pdfLoading,
    pdfNotice,
    printOverlay,
    playSound,
  } = useStudioShell<G2Unit3Tab>({
    grade: 2,
    params,
    updateParams,
    buildWorksheet: buildG2MeasuringLengthWorksheet,
    defaultMode: 'explore',
    defaultTab: 'ruler',
    parseTab,
    demoStepCount: demoSteps.length,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  const resetGuidedState = useCallback(() => {
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowStep(false);
    setGuidedDone(false);
  }, []);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    setCustomError(null);
    resetGuidedState();
    setSprintInput('');
    setSprintFeedback(null);
    sprintCheckLockRef.current = false;
    setSprintSolved(false);
  };

  const handleTabChange = (nextTab: G2Unit3Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const applyRulerState = useCallback(
    (nextUnit: LengthUnit, nextLen: number, nextStart: number, nextLabel = objectLabel) => {
      const check = validateLengthMeasurement(nextUnit, nextLen, nextStart);
      if (!check.valid) return false;
      setUnit(nextUnit);
      setLength(nextLen);
      setStartTick(nextStart);
      setObjectLabel(nextLabel);
      setDraftLen(String(nextLen));
      setDraftStart(String(nextStart));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({ unit: nextUnit, len: String(nextLen), start: String(nextStart) });
      return true;
    },
    [objectLabel, resetGuidedState, setAutoPlay, setDemoStep, updateParams]
  );

  const handleUnitSwitch = (nextUnit: LengthUnit) => {
    playSound('click');
    const nextMax = getRulerMaxForUnit(nextUnit);
    const nextStart = Math.min(startTick, nextMax - 2);
    const nextLen = Math.max(1, Math.min(safeLen, nextMax - nextStart));
    setCompareLen((prev) => Math.max(1, Math.min(prev, nextMax)));
    applyRulerState(nextUnit, nextLen, nextStart);
  };

  const handleApplyCustom = () => {
    const parsedLen = Number.parseInt(draftLen.trim(), 10);
    const parsedStart = Number.parseInt(draftStart.trim(), 10);
    const check = validateLengthMeasurement(unit, parsedLen, parsedStart);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your ruler values.');
      return;
    }
    playSound('step');
    applyRulerState(unit, parsedLen, parsedStart);
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    if (tab === 'ruler') {
      const fb = getRulerMeasureFeedback(guidedInput, safeLen, unit, startTick);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    if (tab === 'compare') {
      const fb = getLengthCompareFeedback(guidedInput, safeLen, safeCompareLen, unit);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    const expected =
      plotQuestionKind === 'range'
        ? plotStats.range
        : plotQuestionKind === 'most-common'
          ? plotStats.mostCommon
          : plotStats.totalItems;
    const fb = getLinePlotFeedback(guidedInput, expected, plotQuestionKind);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  }, [
    guidedDone,
    tab,
    guidedInput,
    safeLen,
    unit,
    startTick,
    safeCompareLen,
    plotQuestionKind,
    plotStats,
    playSound,
  ]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    if (tab === 'line-plot') {
      const nextPlot = (plotIdx + 1) % LENGTH_LINE_PLOT_DATASETS.length;
      setPlotIdx(nextPlot);
      setPlotValues([...LENGTH_LINE_PLOT_DATASETS[nextPlot].values]);
      setPlotQuestionKind((prev) =>
        prev === 'range' ? 'most-common' : prev === 'most-common' ? 'total' : 'range'
      );
      resetGuidedState();
      return;
    }
    const next = generateG2Unit3SprintProblem(tab);
    if (next.kind === 'ruler') {
      applyRulerState(next.unit, next.length, next.startTick, next.objectLabel);
    } else if (next.kind === 'compare') {
      setUnit(next.unit);
      setLength(next.lenA);
      setStartTick(0);
      setObjectLabel(next.labelA);
      setCompareLen(next.lenB);
      setCompareLabel(next.labelB);
      resetGuidedState();
    }
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved) return;
    const fb =
      sprintProblem.kind === 'ruler'
        ? getRulerMeasureFeedback(
            sprintInput,
            sprintProblem.length,
            sprintProblem.unit,
            sprintProblem.startTick
          )
        : sprintProblem.kind === 'compare'
          ? getLengthCompareFeedback(
              sprintInput,
              sprintProblem.lenA,
              sprintProblem.lenB,
              sprintProblem.unit
            )
          : getLinePlotFeedback(
              sprintInput,
              sprintProblem.expected,
              sprintProblem.questionKind
            );

    if (fb.ok) {
      sprintCheckLockRef.current = true;
      playSound('correct');
      setSprintSolved(true);
      setSprintFeedback({ kind: 'ok', text: fb.message });
      setSprintStats((prev) => ({
        score: prev.score + 20,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
    } else {
      playSound('nudge');
      setSprintFeedback({ kind: 'err', text: fb.message });
      if (fb.kind !== 'invalid') {
        setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
      }
    }
  }, [sprintSolved, sprintProblem, sprintInput, playSound]);

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprint = () => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateG2Unit3SprintProblem(sprintFilter, Math.random, getG2Unit3SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyContext = useMemo(() => {
    if (tab === 'compare') {
      return buildWordProblem({
        kind: 'g2-measuring-length',
        sub: 'compare',
        unit,
        lenA: safeLen,
        lenB: safeCompareLen,
        itemLabel: objectLabel.toLowerCase(),
      });
    }
    return buildWordProblem({
      kind: 'g2-measuring-length',
      sub: 'measure',
      unit: tab === 'line-plot' ? activeDataset.unit : unit,
      lenA: tab === 'line-plot' ? plotStats.mostCommon : safeLen,
      itemLabel:
        tab === 'line-plot'
          ? singularizeLengthItem(activeDataset.itemLabel)
          : objectLabel.toLowerCase(),
    });
  }, [tab, unit, safeLen, safeCompareLen, objectLabel, activeDataset, plotStats]);

  const activeDemoStep = demoSteps[demoStep] ?? demoSteps[0];
  const hideRulerValue =
    (mode === 'demo' && !activeDemoStep.revealMeasurement) ||
    (mode === 'guided' && !guidedDone);

  const guidedPrompt =
    tab === 'ruler'
      ? startTick === 0
        ? `Measure the ${objectLabel.toLowerCase()} in ${unit === 'in' ? 'inches' : 'centimeters'}.`
        : `The ${objectLabel.toLowerCase()} starts at ${startTick} ${unit} and ends at ${startTick + safeLen} ${unit}. How many ${unit} long is it?`
      : tab === 'compare'
        ? `How many ${unit} difference is there between ${objectLabel} (${formatUnitCount(safeLen, unit)}) and ${compareLabel} (${formatUnitCount(safeCompareLen, unit)})?`
        : plotQuestionKind === 'range'
          ? `What is the difference in ${activeDataset.unit} between the longest and shortest ${activeDataset.itemLabel}?`
          : plotQuestionKind === 'most-common'
            ? `Which length in ${activeDataset.unit} has the tallest stack of X marks?`
            : `How many ${activeDataset.itemLabel} are plotted in total?`;

  const guidedHint =
    tab === 'ruler'
      ? startTick === 0
        ? `Start at 0 and count each ${unit === 'in' ? 'inch' : 'centimeter'} space to the right edge.`
        : `Count the spaces between ${startTick} and ${startTick + safeLen} (never just read the right-end mark when you don't start at 0!).`
      : tab === 'compare'
        ? `Subtract the shorter length from the longer length.`
        : plotQuestionKind === 'range'
          ? `Subtract the smallest length with an X from the largest length with an X.`
          : plotQuestionKind === 'most-common'
            ? `Find the tallest column of X marks and read the number on the axis below it.`
            : `Count every X mark across the whole line plot.`;

  return (
    <section className="@container mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-900">
              Grade 2 · Unit 3 · 2.MD.A.1–4, 2.MD.B.5, 2.MD.D.9
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Measuring Length &amp; Line Plots
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EarlyReaderToggle
              enabled={earlyReaderMode}
              onToggle={() => {
                playSound('click');
                setEarlyReaderMode(!earlyReaderMode);
              }}
              accent="emerald"
            />
            <div
              role="tablist"
              aria-label="Unit 3 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'ruler', label: 'Inches & Centimeters' },
                  { id: 'compare', label: 'Compare Lengths' },
                  { id: 'line-plot', label: 'Line Plots' },
                ] as const
              ).map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(t.id)}
                    className={`min-h-[44px] cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? 'bg-emerald-700 text-white shadow-xs hover:bg-emerald-800'
                        : 'text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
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

        <QuickTipCard
          title="Measure Accurately With Rulers & Line Plots"
          steps={[
            {
              label: 'Line Up at 0',
              detail: 'Place the left end of the object on 0 — or count unit spaces if starting past 0.',
              roleClass: 'role-amber',
            },
            {
              label: 'Watch the Unit',
              detail: 'Centimeters are smaller than inches, so the same object takes more centimeters.',
              roleClass: 'role-emerald',
            },
            {
              label: 'Compare & Plot',
              detail: 'Subtract shorter from longer to compare, and stack 1 X per item on a line plot.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="If an object does not start at 0 on a broken ruler, don't read the right-end number alone — count the spaces from start to end!"
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyContext} />
          </div>
        )}

        {/* TAB 1: RULER */}
        {mode !== 'sprint' && tab === 'ruler' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'in', label: 'Inches (in)' },
                      { id: 'cm', label: 'Centimeters (cm)' },
                    ] as const
                  ).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleUnitSwitch(u.id)}
                      aria-pressed={unit === u.id}
                      className={`min-h-[48px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                        unit === u.id
                          ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>

                {mode === 'explore' && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      const nextStart = startTick === 0 ? 2 : 0;
                      const nextLen = Math.min(safeLen, maxUnits - nextStart);
                      applyRulerState(unit, nextLen, nextStart);
                    }}
                    aria-pressed={startTick > 0}
                    className={`min-h-[48px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                      startTick > 0
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    {startTick > 0 ? `Broken Ruler (Starts at ${startTick})` : 'Try Broken Ruler'}
                  </button>
                )}
              </div>

              <div className="flex justify-center">
                {startTick === 0 ? (
                  <RulerMeasureSvg
                    unit={unit}
                    maxUnits={maxUnits}
                    objectUnits={safeLen}
                    objectLabel={objectLabel}
                    hideMeasurement={hideRulerValue}
                    interactive={mode === 'explore'}
                    onChangeUnits={(nextUnits) => {
                      if (nextUnits >= 1) {
                        playSound('click');
                        applyRulerState(unit, nextUnits, 0);
                      }
                    }}
                  />
                ) : (
                  <OffsetRulerSvg
                    unit={unit}
                    maxUnits={maxUnits}
                    startTick={startTick}
                    lengthUnits={safeLen}
                    objectLabel={objectLabel}
                    hideMeasurement={hideRulerValue}
                  />
                )}
              </div>

              {mode === 'explore' && (
                <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-emerald-950 ${
                        earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-sm font-black'
                      }`}
                    >
                      {objectLabel}: {formatUnitCount(safeLen, unit)}
                      {startTick > 0 ? ` (${startTick + safeLen} − ${startTick})` : ''}
                    </span>
                    <SpeakButton
                      text={`${objectLabel} measures ${formatUnitCount(safeLen, unit)}.`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-xs font-bold text-[var(--ink-muted)]'
                    }
                  >
                    {earlyReaderMode
                      ? '1 inch is bigger than 1 cm, so cm uses more units.'
                      : 'Unit Sense: 1 inch is wider than 1 centimeter, so measuring in cm gives a larger number than measuring the same object in inches.'}
                  </p>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Classroom Object Presets
                  </h2>
                  <div className="grid gap-2">
                    {MEASURE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setCompareLen(preset.compareLength);
                          setCompareLabel(preset.compareLabel);
                          applyRulerState(preset.unit, preset.length, preset.startTick, preset.label.split(' (')[0]);
                        }}
                        className="min-h-[48px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-left transition hover:bg-emerald-50/40"
                      >
                        <div className="text-xs font-black text-[var(--ink)]">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">{preset.note}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {activeDemoStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${activeDemoStep.title}. ${activeDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeDemoStep.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold text-[var(--ink-muted)]'
                      }`}
                    >
                      {activeDemoStep.narration}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={stepDemoPrev}
                      disabled={demoStep <= 0}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={stepDemoNext}
                      disabled={demoStep >= demoSteps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-700 px-2.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-500 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        aria-pressed={speed === sp}
                        className={`min-h-[44px] min-w-[44px] flex-1 cursor-pointer rounded-xl border text-xs font-extrabold capitalize ${
                          speed === sp
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Ruler Setup</div>
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-bold">
                        Start
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftStart}
                          onChange={(e) => setDraftStart(e.target.value)}
                          className="mt-1 block min-h-[48px] w-16 rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                        />
                      </label>
                      <label className="text-[11px] font-bold">
                        Length ({unit})
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftLen}
                          onChange={(e) => setDraftLen(e.target.value)}
                          className="mt-1 block min-h-[48px] w-16 rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleApplyCustom}
                        className="mt-4 min-h-[48px] flex-1 cursor-pointer rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800"
                      >
                        Load
                      </button>
                    </div>
                    {customError && (
                      <p className="text-xs font-bold text-rose-700" role="alert">
                        {customError}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Guided Ruler Check
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {guidedPrompt}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        ref={guidedInputRef}
                        type="text"
                        inputMode="numeric"
                        value={guidedInput}
                        disabled={guidedDone}
                        onChange={(e) => setGuidedInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleGuidedCheck();
                        }}
                        aria-label="Measured length"
                        placeholder="?"
                        className="min-h-[48px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <span className="text-xs font-extrabold text-slate-700">{unit}</span>
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedShowStep((v) => !v);
                      }}
                      className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      New Object
                    </button>
                  </div>
                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {guidedHint}
                    </div>
                  )}
                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-extrabold leading-snug' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span>{guidedFeedback.text}</span>
                      <SpeakButton
                        text={guidedFeedback.text}
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: COMPARE LENGTHS */}
        {mode !== 'sprint' && tab === 'compare' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'in', label: 'Inches (in)' },
                      { id: 'cm', label: 'Centimeters (cm)' },
                    ] as const
                  ).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleUnitSwitch(u.id)}
                      aria-pressed={unit === u.id}
                      className={`min-h-[48px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                        unit === u.id
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
                {(mode === 'demo' && !activeDemoStep.revealMeasurement) ||
                (mode === 'guided' && !guidedDone) ? (
                  <span
                    aria-label="Unknown length difference"
                    className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900"
                  >
                    Difference: ? {unit}
                  </span>
                ) : (
                  <span className="inline-flex min-h-[28px] items-center rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-950">
                    Difference: {formatUnitCount(Math.abs(safeLen - safeCompareLen), unit)}
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center gap-3">
                <RulerMeasureSvg
                  unit={unit}
                  maxUnits={maxUnits}
                  objectUnits={safeLen}
                  objectLabel={objectLabel}
                  hideMeasurement={false}
                  interactive={mode === 'explore'}
                  onChangeUnits={(val) => {
                    if (val >= 1) {
                      playSound('click');
                      setLength(val);
                    }
                  }}
                />
                <RulerMeasureSvg
                  unit={unit}
                  maxUnits={maxUnits}
                  objectUnits={safeCompareLen}
                  objectLabel={compareLabel}
                  hideMeasurement={false}
                  interactive={mode === 'explore'}
                  onChangeUnits={(val) => {
                    if (val >= 1) {
                      playSound('click');
                      setCompareLen(val);
                    }
                  }}
                />
              </div>
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-slate-800">
                      Compare Two Lengths
                    </span>
                    <SpeakButton
                      text={`${objectLabel} is ${formatUnitCount(safeLen, unit)} and ${compareLabel} is ${formatUnitCount(safeCompareLen, unit)}.`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div
                    className={`rounded-xl border border-emerald-300 bg-white p-3 text-[var(--ink)] ${
                      earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-xs font-bold'
                    }`}
                  >
                    {Math.max(safeLen, safeCompareLen)} − {Math.min(safeLen, safeCompareLen)} ={' '}
                    <span className="font-black text-emerald-800">
                      {formatUnitCount(Math.abs(safeLen - safeCompareLen), unit)}
                    </span>{' '}
                    difference.
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold">{objectLabel}:</span>
                      <button
                        type="button"
                        onClick={() => setLength((v) => Math.max(1, v - 1))}
                        aria-label={`Decrease ${objectLabel}`}
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-lg border bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setLength((v) => Math.min(maxUnits, v + 1))}
                        aria-label={`Increase ${objectLabel}`}
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-lg border bg-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold">{compareLabel}:</span>
                      <button
                        type="button"
                        onClick={() => setCompareLen((v) => Math.max(1, v - 1))}
                        aria-label={`Decrease ${compareLabel}`}
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-lg border bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareLen((v) => Math.min(maxUnits, v + 1))}
                        aria-label={`Increase ${compareLabel}`}
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-lg border bg-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {activeDemoStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${activeDemoStep.title}. ${activeDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeDemoStep.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold text-[var(--ink-muted)]'
                      }`}
                    >
                      {activeDemoStep.narration}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={stepDemoPrev}
                      disabled={demoStep <= 0}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={stepDemoNext}
                      disabled={demoStep >= demoSteps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-700 px-2.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-500 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        aria-pressed={speed === sp}
                        className={`min-h-[44px] min-w-[44px] flex-1 cursor-pointer rounded-xl border text-xs font-extrabold capitalize ${
                          speed === sp
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Compare Difference
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {guidedPrompt}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        ref={guidedInputRef}
                        type="text"
                        inputMode="numeric"
                        value={guidedInput}
                        disabled={guidedDone}
                        onChange={(e) => setGuidedInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleGuidedCheck();
                        }}
                        aria-label="Length difference"
                        placeholder="?"
                        className="min-h-[48px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <span className="text-xs font-extrabold text-slate-700">{unit}</span>
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedShowStep((v) => !v);
                      }}
                      className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      New Pair
                    </button>
                  </div>
                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {guidedHint}
                    </div>
                  )}
                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-extrabold leading-snug' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span>{guidedFeedback.text}</span>
                      <SpeakButton
                        text={guidedFeedback.text}
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: LINE PLOTS */}
        {mode !== 'sprint' && tab === 'line-plot' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {LENGTH_LINE_PLOT_DATASETS.map((ds, idx) => (
                  <button
                    key={ds.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setPlotIdx(idx);
                      setPlotValues([...ds.values]);
                      setDemoStep(0);
                      setSpeechStep(0);
                      setAutoPlay(false);
                      resetGuidedState();
                    }}
                    aria-pressed={plotIdx === idx}
                    className={`min-h-[48px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                      plotIdx === idx
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {ds.title}
                  </button>
                ))}
              </div>

              <div className="flex justify-center">
                <LengthLinePlotSvg
                  title={activeDataset.title}
                  unit={activeDataset.unit}
                  itemLabel={activeDataset.itemLabel}
                  values={activeDataset.values}
                  hideSummary={mode === 'guided' && !guidedDone}
                  interactive={mode === 'explore'}
                  onAddValue={(val) => {
                    playSound('click');
                    setPlotValues((prev) => [...prev, val].sort((x, y) => x - y));
                  }}
                  onRemoveValue={(val) => {
                    playSound('click');
                    setPlotValues((prev) => {
                      const idx = prev.indexOf(val);
                      if (idx === -1) return prev;
                      return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
                    });
                  }}
                />
              </div>
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <div className="space-y-2 rounded-xl border border-emerald-300 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Line Plot Summary
                    </span>
                    <SpeakButton
                      text={`Most common length is ${formatUnitCount(plotStats.mostCommon, activeDataset.unit)}. Range is ${formatUnitCount(plotStats.range, activeDataset.unit)}.`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div
                    className={`grid grid-cols-2 gap-2 ${
                      earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-xs font-bold'
                    }`}
                  >
                    <div className="rounded-lg bg-slate-50 p-2">Shortest: {formatUnitCount(plotStats.min, activeDataset.unit)}</div>
                    <div className="rounded-lg bg-slate-50 p-2">Longest: {formatUnitCount(plotStats.max, activeDataset.unit)}</div>
                    <div className="rounded-lg bg-emerald-50 p-2">Most Common: {formatUnitCount(plotStats.mostCommon, activeDataset.unit)}</div>
                    <div className="rounded-lg bg-indigo-50 p-2">Range: {formatUnitCount(plotStats.range, activeDataset.unit)}</div>
                  </div>
                </div>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {activeDemoStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${activeDemoStep.title}. ${activeDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeDemoStep.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold text-[var(--ink-muted)]'
                      }`}
                    >
                      {activeDemoStep.narration}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={stepDemoPrev}
                      disabled={demoStep <= 0}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={stepDemoNext}
                      disabled={demoStep >= demoSteps.length - 1}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-700 px-2.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-500 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        aria-pressed={speed === sp}
                        className={`min-h-[44px] min-w-[44px] flex-1 cursor-pointer rounded-xl border text-xs font-extrabold capitalize ${
                          speed === sp
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Guided Line Plot
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        { id: 'range', label: 'Range' },
                        { id: 'most-common', label: 'Most Common' },
                        { id: 'total', label: 'Total' },
                      ] as const
                    ).map((qk) => (
                      <button
                        key={qk.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setPlotQuestionKind(qk.id);
                          resetGuidedState();
                        }}
                        aria-pressed={plotQuestionKind === qk.id}
                        className={`min-h-[48px] flex-1 cursor-pointer rounded-xl border px-2 text-xs font-extrabold ${
                          plotQuestionKind === qk.id
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {qk.label}
                      </button>
                    ))}
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {guidedPrompt}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        ref={guidedInputRef}
                        type="text"
                        inputMode="numeric"
                        value={guidedInput}
                        disabled={guidedDone}
                        onChange={(e) => setGuidedInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleGuidedCheck();
                        }}
                        aria-label="Line plot answer"
                        placeholder="?"
                        className="min-h-[48px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedShowStep((v) => !v);
                      }}
                      className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      New Plot
                    </button>
                  </div>
                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {guidedHint}
                    </div>
                  )}
                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-extrabold leading-snug' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span>{guidedFeedback.text}</span>
                      <SpeakButton
                        text={guidedFeedback.text}
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SPRINT MODE */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All Topics' },
                  { id: 'ruler', label: 'Ruler' },
                  { id: 'compare', label: 'Compare' },
                  { id: 'line-plot', label: 'Line Plots' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateG2Unit3SprintProblem(f.id, Math.random, getG2Unit3SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
                    sprintCheckLockRef.current = false;
                    setSprintSolved(false);
                  }}
                  aria-pressed={sprintFilter === f.id}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                    sprintFilter === f.id
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 rounded-2xl border border-[var(--border-warm)] bg-white p-4 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
              <div className="flex min-w-0 flex-col items-center gap-3">
                {sprintProblem.kind === 'ruler' ? (
                  sprintProblem.startTick === 0 ? (
                    <RulerMeasureSvg
                      unit={sprintProblem.unit}
                      maxUnits={getRulerMaxForUnit(sprintProblem.unit)}
                      objectUnits={sprintProblem.length}
                      objectLabel={sprintProblem.objectLabel}
                      hideMeasurement={!sprintSolved}
                    />
                  ) : (
                    <OffsetRulerSvg
                      unit={sprintProblem.unit}
                      maxUnits={getRulerMaxForUnit(sprintProblem.unit)}
                      startTick={sprintProblem.startTick}
                      lengthUnits={sprintProblem.length}
                      objectLabel={sprintProblem.objectLabel}
                      hideMeasurement={!sprintSolved}
                    />
                  )
                ) : sprintProblem.kind === 'compare' ? (
                  <>
                    <RulerMeasureSvg
                      unit={sprintProblem.unit}
                      maxUnits={getRulerMaxForUnit(sprintProblem.unit)}
                      objectUnits={sprintProblem.lenA}
                      objectLabel={sprintProblem.labelA}
                      hideMeasurement={false}
                    />
                    <RulerMeasureSvg
                      unit={sprintProblem.unit}
                      maxUnits={getRulerMaxForUnit(sprintProblem.unit)}
                      objectUnits={sprintProblem.lenB}
                      objectLabel={sprintProblem.labelB}
                      hideMeasurement={false}
                    />
                  </>
                ) : (
                  <LengthLinePlotSvg
                    title={sprintProblem.dataset.title}
                    unit={sprintProblem.dataset.unit}
                    itemLabel={sprintProblem.dataset.itemLabel}
                    values={sprintProblem.dataset.values}
                    hideSummary={!sprintSolved}
                  />
                )}
              </div>

              <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-base font-black text-[var(--ink)]'
                    }
                  >
                    {sprintProblem.prompt}
                  </h2>
                  <SpeakButton
                    text={sprintProblem.prompt}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={sprintInputRef}
                    type="text"
                    inputMode="numeric"
                    value={sprintInput}
                    disabled={sprintSolved}
                    onChange={(e) => setSprintInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSprintCheck();
                    }}
                    aria-label="Sprint answer"
                    placeholder="?"
                    className="min-h-[48px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                  />
                  <button
                    type="button"
                    onClick={handleSprintCheck}
                    disabled={sprintSolved}
                    className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Check
                  </button>
                </div>

                {sprintFeedback && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      earlyReaderMode ? 'text-sm font-extrabold leading-snug' : 'text-xs font-bold'
                    } ${
                      sprintFeedback.kind === 'ok'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                    <span>{sprintFeedback.text}</span>
                    <SpeakButton
                      text={sprintFeedback.text}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleNextSprint}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-emerald-50/50"
                >
                  <Dices className="h-4 w-4" />
                  Next Sprint Problem
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {printOverlay}
    </section>
  );
}
