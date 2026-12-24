import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Dices,
  Droplets,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Ruler,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import {
  addMinutes,
  analyzeLinePlot,
  buildMeasureSteps,
  checkElapsedMinutesAnswer,
  checkMeasureAnswer,
  checkQuarterInchAnswer,
  checkTimeAnswer,
  formatQuarterInches,
  formatTime,
  generateG3Unit6SprintProblem,
  LINE_PLOT_DATASETS,
  MEASURE_SCALES,
  quarterInchesToMixed,
  solveElapsedTime,
  TIME_PRESETS,
  VOLUME_MASS_PRESETS,
  type G3Unit6SprintProblem,
  type G3Unit6Tab,
  type MeasureUnit,
} from '../../math/g3MeasurementTime.ts';
import { VolumeOrMassStage } from './components/BeakerAndScaleSvg.tsx';
import { AnalogClockSvg, ElapsedTimeLineSvg } from './components/ClockAndTimeLineSvg.tsx';
import {
  QuarterInchLinePlotSvg,
  QuarterInchRulerSvg,
} from './components/QuarterInchRulerAndPlotSvg.tsx';
import { buildG3MeasurementTimeWorksheet } from './worksheet.ts';

interface MeasurementTimeStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Start / Base', swatchClass: 'role-slate' },
  { label: 'Hands / Ruler / Scale', swatchClass: 'role-amber' },
  { label: 'End / Target', swatchClass: 'role-emerald' },
  { label: 'Difference', swatchClass: 'role-rose' },
  { label: 'Jumps / Liquid', swatchClass: 'role-indigo' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2500,
  normal: 1600,
  fast: 900,
};

type ActiveField = 'step1' | 'hour' | 'minute' | 'whole' | 'num' | 'den' | 'single';

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G3Unit6Tab {
  if (raw === 'time' || raw === 'ruler-plot' || raw === 'volume-mass') return raw;
  return 'time';
}

function parseClampedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

function parseUnit(raw?: string): MeasureUnit {
  if (raw === 'mL' || raw === 'L' || raw === 'g' || raw === 'kg') return raw;
  return 'mL';
}

export function MeasurementTimeStudio({ params, updateParams }: MeasurementTimeStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG3MeasurementTimeWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G3Unit6Tab>(() => parseTab(params.tab));

  // Tab 1: Time & Elapsed Time state
  const [startHour, setStartHour] = useState<number>(() => parseClampedInt(params.h, 2, 1, 12));
  const [startMinute, setStartMinute] = useState<number>(() => parseClampedInt(params.m, 45, 0, 59));
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(() => parseClampedInt(params.el, 35, 1, 180));
  const [showMinuteRing, setShowMinuteRing] = useState<boolean>(true);
  const [customH, setCustomH] = useState<string>(() => String(parseClampedInt(params.h, 2, 1, 12)));
  const [customM, setCustomM] = useState<string>(() => String(parseClampedInt(params.m, 45, 0, 59)));
  const [customEl, setCustomEl] = useState<string>(() => String(parseClampedInt(params.el, 35, 1, 180)));
  const [timeError, setTimeError] = useState<string | null>(null);

  // Tab 2: Ruler & Line Plots state
  const [rulerQuarters, setRulerQuarters] = useState<number>(() => parseClampedInt(params.q, 11, 1, 20));
  const [explorePlotMode, setExplorePlotMode] = useState<'ruler' | 'plot'>('ruler');
  const [plotDatasetIdx, setPlotDatasetIdx] = useState<number>(0);
  const [plotQuarters, setPlotQuarters] = useState<number[]>(() => [...LINE_PLOT_DATASETS[0].quarters]);

  // Tab 3: Liquid Volume & Mass state
  const [measureUnit, setMeasureUnit] = useState<MeasureUnit>(() => parseUnit(params.mu));
  const [measureValueA, setMeasureValueA] = useState<number>(() => {
    const u = parseUnit(params.mu);
    const cfg = MEASURE_SCALES[u];
    const def = u === 'mL' || u === 'g' ? 650 : 6;
    return parseClampedInt(params.mv, def, 0, cfg.max);
  });
  const [compareSecond, setCompareSecond] = useState<boolean>(false);
  const [measureValueB, setMeasureValueB] = useState<number>(() => {
    const u = parseUnit(params.mu);
    return u === 'mL' || u === 'g' ? 250 : 3;
  });
  const [vmPresetIdx, setVmPresetIdx] = useState<number>(0);

  // Demo state
  const [demoStep, setDemoStep] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');

  // Guided Builder state
  const [guidedStep1Input, setGuidedStep1Input] = useState<string>('');
  const [guidedStep1Done, setGuidedStep1Done] = useState<boolean>(false);
  const [guidedStep1Feedback, setGuidedStep1Feedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedHour, setGuidedHour] = useState<string>('');
  const [guidedMinute, setGuidedMinute] = useState<string>('');
  const [guidedWhole, setGuidedWhole] = useState<string>('');
  const [guidedNum, setGuidedNum] = useState<string>('');
  const [guidedDen, setGuidedDen] = useState<string>('');
  const [guidedSingle, setGuidedSingle] = useState<string>('');
  const [guidedSolved, setGuidedSolved] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guidedRulerOrPlot, setGuidedRulerOrPlot] = useState<'ruler' | 'plot'>('ruler');
  const [guidedPresetIdx, setGuidedPresetIdx] = useState<number>(0);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintFilter, setSprintFilter] = useState<G3Unit6Tab | 'all'>('all');
  const [sprintProblem, setSprintProblem] = useState<G3Unit6SprintProblem>(() =>
    generateG3Unit6SprintProblem()
  );
  const [sprintHour, setSprintHour] = useState<string>('');
  const [sprintMinute, setSprintMinute] = useState<string>('');
  const [sprintWhole, setSprintWhole] = useState<string>('');
  const [sprintNum, setSprintNum] = useState<string>('');
  const [sprintDen, setSprintDen] = useState<string>('');
  const [sprintSingle, setSprintSingle] = useState<string>('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);

  const [activeField, setActiveField] = useState<ActiveField>('step1');

  // Derived solutions
  const timeSol = useMemo(
    () => solveElapsedTime(startHour, startMinute, elapsedMinutes),
    [startHour, startMinute, elapsedMinutes]
  );

  const activePlotDataset = LINE_PLOT_DATASETS[plotDatasetIdx % LINE_PLOT_DATASETS.length];
  const plotAnalysis = useMemo(() => analyzeLinePlot(plotQuarters), [plotQuarters]);

  const activeVmPreset = VOLUME_MASS_PRESETS[vmPresetIdx % VOLUME_MASS_PRESETS.length];
  const vmSteps = useMemo(() => buildMeasureSteps(activeVmPreset), [activeVmPreset]);

  // Ruler & Line Plot Demo steps
  const rulerPlotDemoSteps = useMemo(() => {
    const minStr = formatQuarterInches(plotAnalysis.minQuarters);
    const maxStr = formatQuarterInches(plotAnalysis.maxQuarters);
    const rangeStr = formatQuarterInches(plotAnalysis.rangeQuarters);
    const modeStr = formatQuarterInches(plotAnalysis.mostCommon);
    return [
      {
        title: '1. Read quarter-inch marks from 0',
        narration: `Each whole inch is split into 4 equal quarter-inches (¼, ½, ¾, 1). Here, the ruler highlights ${formatQuarterInches(rulerQuarters)} inches, and the "${activePlotDataset.title}" line plot shows ${plotAnalysis.totalCount} measurements.`,
        highlight: [] as number[],
      },
      {
        title: '2. Locate shortest & longest values',
        narration: `Scan the leftmost and rightmost X marks: shortest is ${minStr} in and longest is ${maxStr} in.`,
        highlight: [plotAnalysis.minQuarters, plotAnalysis.maxQuarters],
      },
      {
        title: '3. Subtract to find the range',
        narration: `Find the difference between longest and shortest: ${maxStr} − ${minStr} = ${rangeStr} inches.`,
        highlight: [plotAnalysis.minQuarters, plotAnalysis.maxQuarters],
      },
      {
        title: '4. Find the most common measurement',
        narration: `Look for the tallest stack of X marks: ${modeStr} inches appears ${plotAnalysis.counts[plotAnalysis.mostCommon] ?? 0} times!`,
        highlight: plotAnalysis.mostCommonQuarters,
      },
    ];
  }, [plotAnalysis, rulerQuarters, activePlotDataset.title]);

  const demoSteps = useMemo(() => {
    if (tab === 'time') return timeSol.steps;
    if (tab === 'ruler-plot') return rulerPlotDemoSteps;
    return vmSteps;
  }, [tab, timeSol.steps, rulerPlotDemoSteps, vmSteps]);

  const currentDemoStep = demoSteps[Math.min(demoStep, Math.max(0, demoSteps.length - 1))];

  const resetGuidedProgress = useCallback((nextTab?: G3Unit6Tab) => {
    setGuidedStep1Input('');
    setGuidedStep1Done(false);
    setGuidedStep1Feedback(null);
    setGuidedHour('');
    setGuidedMinute('');
    setGuidedWhole('');
    setGuidedNum('');
    setGuidedDen('');
    setGuidedSingle('');
    setGuidedSolved(false);
    setGuidedFeedback(null);
    const t = nextTab ?? tab;
    setActiveField(t === 'time' ? 'step1' : 'step1');
  }, [tab]);

  const applyTimeProblem = useCallback(
    (h: number, m: number, el: number) => {
      const check = solveElapsedTime(h, m, el);
      if (!check.valid) {
        setTimeError(check.error ?? 'Check your time values.');
        return;
      }
      setTimeError(null);
      setStartHour(h);
      setStartMinute(m);
      setElapsedMinutes(el);
      setCustomH(String(h));
      setCustomM(String(m).padStart(2, '0'));
      setCustomEl(String(el));
      setDemoStep(0);
      setAutoPlay(false);
      resetGuidedProgress('time');
      updateParams({ h: String(h), m: String(m), el: String(el) });
    },
    [resetGuidedProgress, updateParams]
  );

  const handleLoadCustomTime = () => {
    playSound('click');
    const h = Number.parseInt(customH.trim(), 10);
    const m = Number.parseInt(customM.trim(), 10);
    const el = Number.parseInt(customEl.trim(), 10);
    if (!Number.isInteger(h) || !Number.isInteger(m) || !Number.isInteger(el)) {
      setTimeError('Enter whole numbers for hour (1–12), minutes (0–59), and elapsed minutes (1–180).');
      return;
    }
    applyTimeProblem(h, m, el);
  };

  const applyMeasureUnit = useCallback(
    (nextUnit: MeasureUnit) => {
      playSound('click');
      const cfg = MEASURE_SCALES[nextUnit];
      const nextA = nextUnit === 'mL' || nextUnit === 'g' ? 650 : Math.min(cfg.max, 6);
      const nextB = nextUnit === 'mL' || nextUnit === 'g' ? 250 : Math.min(cfg.max, 3);
      setMeasureUnit(nextUnit);
      setMeasureValueA(nextA);
      setMeasureValueB(nextB);
      updateParams({ mu: nextUnit, mv: String(nextA) });
    },
    [playSound, updateParams]
  );

  // Guided Step 1 target per tab
  const guidedStep1Target = useMemo(() => {
    if (tab === 'time') {
      const firstJump = timeSol.steps[0];
      const firstDelta = firstJump ? firstJump.deltaMinutes : elapsedMinutes;
      const landing = firstJump ? firstJump.toTime : timeSol.end;
      return {
        expected: firstDelta,
        prompt: `Step 1: Start at ${formatTime(startHour, startMinute)}. How many minutes is the first friendly jump to ${formatTime(landing.hour, landing.minute)}?`,
        hintText: `Jump +${firstDelta} minutes from ${formatTime(startHour, startMinute)} to land on ${formatTime(landing.hour, landing.minute)}.`,
      };
    }
    if (tab === 'ruler-plot') {
      if (guidedRulerOrPlot === 'ruler') {
        const whole = Math.floor(rulerQuarters / 4);
        return {
          expected: whole,
          prompt: `Step 1: Look at the ruler starting from 0. How many WHOLE inches long is the ribbon before the fraction part?`,
          hintText: `The ribbon passes ${whole} whole inch${whole === 1 ? '' : 'es'} before the extra quarter-inch marks.`,
        };
      }
      return {
        expected: plotAnalysis.totalCount,
        prompt: `Step 1: Count every X mark on the "${activePlotDataset.title}" line plot. How many ${activePlotDataset.itemLabel} were measured in all?`,
        hintText: `There are ${plotAnalysis.totalCount} X marks in total on the line plot.`,
      };
    }
    // volume-mass
    const cfg = MEASURE_SCALES[activeVmPreset.unit];
    if (activeVmPreset.op === 'read') {
      return {
        expected: cfg.minorStep,
        prompt: `Step 1: Look at the spaces between labeled numbers on the ${cfg.unit} scale. How many ${cfg.unit} does EACH small tick mark stand for?`,
        hintText: `Each small tick mark counts by ${cfg.minorStep} ${cfg.unit}.`,
      };
    }
    return {
      expected: activeVmPreset.valueA,
      prompt: `Step 1: Read the problem carefully. What is the first measurement number given (${activeVmPreset.op === 'mul' ? 'number of groups' : activeVmPreset.unit})?`,
      hintText: `The first value in the story is ${activeVmPreset.valueA}.`,
    };
  }, [
    tab,
    timeSol,
    elapsedMinutes,
    startHour,
    startMinute,
    guidedRulerOrPlot,
    rulerQuarters,
    plotAnalysis.totalCount,
    activePlotDataset,
    activeVmPreset,
  ]);

  const handleCheckGuidedStep1 = useCallback(() => {
    const trimmed = guidedStep1Input.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      setGuidedStep1Feedback({ ok: false, message: 'Enter a whole number for Step 1.' });
      playSound('nudge');
      return;
    }
    const val = Number.parseInt(trimmed, 10);
    if (val === guidedStep1Target.expected) {
      setGuidedStep1Done(true);
      setGuidedStep1Feedback({ ok: true, message: `Nice! ${guidedStep1Target.hintText}` });
      setActiveField(tab === 'time' ? 'hour' : tab === 'ruler-plot' ? 'whole' : 'single');
      playSound('correct');
    } else {
      const msg =
        tab === 'time'
          ? `Not quite — check the short hour hand at ${startHour} and start time ${formatTime(startHour, startMinute)}. Count the minutes needed for the first friendly jump on the timeline.`
          : tab === 'ruler-plot'
            ? guidedRulerOrPlot === 'ruler'
              ? `Not quite — start at 0 on the ruler and count only the whole inches before the quarter-inch ticks.`
              : `Not quite — count every X mark stacked above the quarter-inch ticks on the line plot.`
            : activeVmPreset.op === 'read'
              ? `Not quite — find the scale interval between labeled marks on the ${activeVmPreset.unit} scale and see what each small tick stands for.`
              : `Not quite — check the scale interval between labeled marks and reread the first ${activeVmPreset.unit} measurement in the story.`;
      setGuidedStep1Feedback({
        ok: false,
        message: msg,
      });
      playSound('nudge');
    }
  }, [
    guidedStep1Input,
    guidedStep1Target,
    tab,
    startHour,
    startMinute,
    guidedRulerOrPlot,
    activeVmPreset,
    playSound,
  ]);

  const handleCheckGuidedStep2 = useCallback(() => {
    if (tab === 'time') {
      const fb = checkTimeAnswer(timeSol.end, guidedHour, guidedMinute, {
        start: timeSol.start,
        elapsedMinutes,
      });
      setGuidedFeedback({ ok: fb.ok, message: fb.message });
      if (fb.ok) {
        setGuidedSolved(true);
        playSound('correct');
      } else {
        playSound('nudge');
      }
      return;
    }

    if (tab === 'ruler-plot') {
      const targetQuarters =
        guidedRulerOrPlot === 'ruler' ? rulerQuarters : plotAnalysis.rangeQuarters;
      const fb = checkQuarterInchAnswer(targetQuarters, guidedWhole, guidedNum, guidedDen, {
        isRuler: guidedRulerOrPlot === 'ruler',
      });
      setGuidedFeedback({ ok: fb.ok, message: fb.message });
      if (fb.ok) {
        setGuidedSolved(true);
        playSound('correct');
      } else {
        playSound('nudge');
      }
      return;
    }

    const fb = checkMeasureAnswer(activeVmPreset.expected, activeVmPreset.unit, guidedSingle, {
      op: activeVmPreset.op,
      valueA: activeVmPreset.valueA,
      valueB: activeVmPreset.valueB,
    });
    setGuidedFeedback({ ok: fb.ok, message: fb.message });
    if (fb.ok) {
      setGuidedSolved(true);
      playSound('correct');
    } else {
      playSound('nudge');
    }
  }, [
    tab,
    timeSol,
    guidedHour,
    guidedMinute,
    elapsedMinutes,
    guidedRulerOrPlot,
    rulerQuarters,
    plotAnalysis.rangeQuarters,
    guidedWhole,
    guidedNum,
    guidedDen,
    activeVmPreset,
    guidedSingle,
    playSound,
  ]);

  const handleShowGuidedStep = useCallback(() => {
    playSound('click');
    if (!guidedStep1Done) {
      setGuidedStep1Input(String(guidedStep1Target.expected));
      setGuidedStep1Done(true);
      setGuidedStep1Feedback({ ok: true, message: `Step 1 filled: ${guidedStep1Target.hintText}` });
      setActiveField(tab === 'time' ? 'hour' : tab === 'ruler-plot' ? 'whole' : 'single');
      return;
    }
    if (!guidedSolved) {
      if (tab === 'time') {
        setGuidedHour(String(timeSol.end.hour));
        setGuidedMinute(String(timeSol.end.minute).padStart(2, '0'));
        setGuidedFeedback({
          ok: true,
          message: `Step 2 filled! The end time is ${formatTime(timeSol.end.hour, timeSol.end.minute)}.`,
        });
      } else if (tab === 'ruler-plot') {
        const targetQ = guidedRulerOrPlot === 'ruler' ? rulerQuarters : plotAnalysis.rangeQuarters;
        const m = quarterInchesToMixed(targetQ);
        setGuidedWhole(m.whole > 0 || m.num === 0 ? String(m.whole) : '');
        setGuidedNum(m.num > 0 ? String(m.num) : '');
        setGuidedDen(m.num > 0 ? String(m.den) : '');
        setGuidedFeedback({
          ok: true,
          message: `Step 2 filled! The measurement is ${formatQuarterInches(targetQ)} inches.`,
        });
      } else {
        setGuidedSingle(String(activeVmPreset.expected));
        setGuidedFeedback({
          ok: true,
          message: `Step 2 filled! The answer is ${activeVmPreset.expected} ${activeVmPreset.unit}.`,
        });
      }
      setGuidedSolved(true);
    }
  }, [
    playSound,
    guidedStep1Done,
    guidedStep1Target,
    guidedSolved,
    tab,
    timeSol.end,
    guidedRulerOrPlot,
    rulerQuarters,
    plotAnalysis.rangeQuarters,
    activeVmPreset,
  ]);

  const handleNextGuidedProblem = useCallback(() => {
    playSound('click');
    const nextIdx = guidedPresetIdx + 1;
    setGuidedPresetIdx(nextIdx);

    if (tab === 'time') {
      const p = TIME_PRESETS[nextIdx % TIME_PRESETS.length];
      applyTimeProblem(p.startHour, p.startMinute, p.elapsedMinutes);
      return;
    }
    if (tab === 'ruler-plot') {
      const nextSub = guidedRulerOrPlot === 'ruler' ? 'plot' : 'ruler';
      setGuidedRulerOrPlot(nextSub);
      const nextQ = [7, 10, 11, 13, 15, 18][nextIdx % 6];
      setRulerQuarters(nextQ);
      const dsIdx = nextIdx % LINE_PLOT_DATASETS.length;
      setPlotDatasetIdx(dsIdx);
      setPlotQuarters([...LINE_PLOT_DATASETS[dsIdx].quarters]);
      resetGuidedProgress('ruler-plot');
      return;
    }
    setVmPresetIdx(nextIdx % VOLUME_MASS_PRESETS.length);
    resetGuidedProgress('volume-mass');
  }, [playSound, guidedPresetIdx, tab, applyTimeProblem, guidedRulerOrPlot, resetGuidedProgress]);

  const nextSprintProblem = useCallback(
    (filterOverride?: G3Unit6Tab | 'all') => {
      const activeFilter = filterOverride ?? sprintFilter;
      const prob = generateG3Unit6SprintProblem(
        activeFilter === 'all' ? undefined : activeFilter,
        Math.random,
        sprintProblem.key
      );
      setSprintProblem(prob);
      setSprintHour('');
      setSprintMinute('');
      setSprintWhole('');
      setSprintNum('');
      setSprintDen('');
      setSprintSingle('');
      setSprintFeedback(null);
      setSprintSolved(false);
      if (prob.answerInputType === 'time') setActiveField('hour');
      else if (prob.answerInputType === 'quarters') setActiveField('whole');
      else setActiveField('single');
    },
    [sprintFilter, sprintProblem.key]
  );

  const handleSprintSubmit = useCallback(() => {
    if (sprintSolved) return;
    let fb: { ok: boolean; kind: string; message: string };

    if (sprintProblem.tab === 'time') {
      if (sprintProblem.kind === 'elapsed-minutes') {
        fb = checkElapsedMinutesAnswer(
          { hour: sprintProblem.startHour, minute: sprintProblem.startMinute },
          { hour: sprintProblem.endHour, minute: sprintProblem.endMinute },
          sprintProblem.expectedMinutes,
          sprintSingle
        );
      } else {
        fb = checkTimeAnswer(sprintProblem.expectedTime, sprintHour, sprintMinute, {
          start: { hour: sprintProblem.startHour, minute: sprintProblem.startMinute },
          elapsedMinutes: sprintProblem.elapsedMinutes,
          isClockRead: sprintProblem.kind === 'clock-read',
        });
      }
    } else if (sprintProblem.tab === 'ruler-plot') {
      if (sprintProblem.answerInputType === 'quarters') {
        const expectedQ =
          sprintProblem.kind === 'read-ruler'
            ? sprintProblem.quarters
            : sprintProblem.expectedQuarters ?? 0;
        fb = checkQuarterInchAnswer(expectedQ, sprintWhole, sprintNum, sprintDen, {
          isRuler: sprintProblem.kind === 'read-ruler',
        });
      } else {
        const trimmed = sprintSingle.trim();
        const val = /^\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : Number.NaN;
        const expectedCount = sprintProblem.expectedCount ?? 0;
        if (!trimmed || !Number.isInteger(val) || val < 0) {
          fb = { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
        } else if (val === expectedCount) {
          fb = {
            ok: true,
            kind: 'correct',
            message: `Exact count! There are ${expectedCount} ${sprintProblem.unitLabel} at that mark.`,
          };
        } else {
          fb = {
            ok: false,
            kind: 'incorrect',
            message: `Count the stacked X marks right above ${formatQuarterInches(sprintProblem.targetQuarters ?? 0)} inches.`,
          };
        }
      }
    } else {
      fb = checkMeasureAnswer(sprintProblem.expected, sprintProblem.unit, sprintSingle, {
        op: sprintProblem.op,
        valueA: sprintProblem.valueA,
        valueB: sprintProblem.valueB,
      });
    }

    if (fb.kind === 'invalid') {
      setSprintFeedback({ ok: false, message: fb.message });
      playSound('nudge');
      return;
    }

    setSprintFeedback({ ok: fb.ok, message: fb.message });
    playSound(fb.ok ? 'correct' : 'nudge');
    if (fb.ok) {
      setSprintSolved(true);
      setSprintStats((prev) => ({
        score: prev.score + 20,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
    } else {
      setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
    }
  }, [
    sprintSolved,
    sprintProblem,
    sprintHour,
    sprintMinute,
    sprintWhole,
    sprintNum,
    sprintDen,
    sprintSingle,
    playSound,
  ]);

  // Auto-play demo timer
  useEffect(() => {
    if (mode !== 'demo' || !autoPlay) return;
    if (demoStep >= demoSteps.length - 1) {
      setAutoPlay(false);
      return;
    }
    const next = Math.min(demoStep + 1, demoSteps.length - 1);
    const timer = window.setTimeout(() => {
      setDemoStep(next);
      playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, autoPlay, demoStep, demoSteps.length, speed, playSound]);

  // Demo keyboard shortcuts (← / →)
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep < demoSteps.length - 1) {
          const next = Math.min(demoStep + 1, demoSteps.length - 1);
          setDemoStep(next);
          playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep > 0) {
          setDemoStep(demoStep - 1);
          playSound('click');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStep, demoSteps.length, playSound]);

  // Touch Keypad wiring
  useEffect(() => {
    const appendDigit = (setter: React.Dispatch<React.SetStateAction<string>>, key: KeypadKey, maxLen = 4) => {
      if (key === 'BACKSPACE') setter((v) => v.slice(0, -1));
      else if (key === 'CLEAR') setter('');
      else if (key !== '.' && key !== 'ENTER') setter((v) => (v.length < maxLen ? v + key : v));
    };

    if (mode === 'guided' && !guidedSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          if (!guidedStep1Done) handleCheckGuidedStep1();
          else handleCheckGuidedStep2();
          return;
        }
        if (!guidedStep1Done || activeField === 'step1') {
          appendDigit(setGuidedStep1Input, key, 4);
        } else if (activeField === 'hour') {
          appendDigit(setGuidedHour, key, 2);
        } else if (activeField === 'minute') {
          appendDigit(setGuidedMinute, key, 2);
        } else if (activeField === 'whole') {
          appendDigit(setGuidedWhole, key, 2);
        } else if (activeField === 'num') {
          appendDigit(setGuidedNum, key, 2);
        } else if (activeField === 'den') {
          appendDigit(setGuidedDen, key, 2);
        } else {
          appendDigit(setGuidedSingle, key, 4);
        }
      });
      return () => registerKeypadHandler(null);
    }

    if (mode === 'sprint' && !sprintSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleSprintSubmit();
          return;
        }
        if (sprintProblem.answerInputType === 'time') {
          if (activeField === 'minute') appendDigit(setSprintMinute, key, 2);
          else appendDigit(setSprintHour, key, 2);
        } else if (sprintProblem.answerInputType === 'quarters') {
          if (activeField === 'num') appendDigit(setSprintNum, key, 2);
          else if (activeField === 'den') appendDigit(setSprintDen, key, 2);
          else appendDigit(setSprintWhole, key, 2);
        } else {
          appendDigit(setSprintSingle, key, 4);
        }
      });
      return () => registerKeypadHandler(null);
    }

    registerKeypadHandler(null);
  }, [
    mode,
    guidedSolved,
    guidedStep1Done,
    sprintSolved,
    sprintProblem.answerInputType,
    activeField,
    handleCheckGuidedStep1,
    handleCheckGuidedStep2,
    handleSprintSubmit,
    registerKeypadHandler,
  ]);

  // Speech sync
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') {
      return sprintFeedback?.message ?? sprintProblem.prompt;
    }
    if (mode === 'demo') {
      return currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null;
    }
    if (mode === 'guided') {
      if (guidedFeedback) return guidedFeedback.message;
      if (guidedStep1Feedback?.message) {
        return guidedStep1Done
          ? `${guidedStep1Feedback.message} Step 2: Enter the final measurement answer.`
          : guidedStep1Feedback.message;
      }
      if (!guidedStep1Done) return guidedStep1Target.prompt;
      return `Step 2: Enter the final measurement answer.`;
    }
    if (tab === 'time') {
      return `Start time ${formatTime(startHour, startMinute)} plus ${elapsedMinutes} minutes equals ${formatTime(timeSol.end.hour, timeSol.end.minute)}.`;
    }
    if (tab === 'ruler-plot') {
      return explorePlotMode === 'ruler'
        ? `Ruler shows ${formatQuarterInches(rulerQuarters)} inches.`
        : `Line plot ${activePlotDataset.title} has ${plotAnalysis.totalCount} measurements, ranging from ${formatQuarterInches(plotAnalysis.minQuarters)} to ${formatQuarterInches(plotAnalysis.maxQuarters)} inches.`;
    }
    return `Measured ${measureValueA} ${measureUnit}.`;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem.prompt,
    currentDemoStep,
    guidedFeedback,
    guidedStep1Feedback,
    guidedStep1Done,
    guidedStep1Target.prompt,
    startHour,
    startMinute,
    elapsedMinutes,
    timeSol.end,
    explorePlotMode,
    rulerQuarters,
    activePlotDataset.title,
    plotAnalysis,
    measureValueA,
    measureUnit,
  ]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedProgress(tab);
    if (nextMode === 'sprint') {
      nextSprintProblem(sprintFilter);
    }
    updateParams({ mode: nextMode });
  };

  const handleTabChange = (nextTab: G3Unit6Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedProgress(nextTab);
    if (mode === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblem(nextTab);
    }
    updateParams({ tab: nextTab });
  };

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const resetGuidedProgressRef = useRef(resetGuidedProgress);
  resetGuidedProgressRef.current = resetGuidedProgress;
  const nextSprintProblemRef = useRef(nextSprintProblem);
  nextSprintProblemRef.current = nextSprintProblem;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedProgressRef.current(nextTab);
    if (modeRef.current === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblemRef.current(nextTab);
    }
  }, [params.tab]);

  const showStoryCard = useMemo(() => {
    if (mode === 'sprint') {
      if (
        (sprintProblem.kind === 'clock-read' ||
          sprintProblem.kind === 'elapsed-minutes' ||
          sprintProblem.kind === 'read-ruler' ||
          sprintProblem.kind === 'measure-read') &&
        !sprintSolved
      ) {
        return false;
      }
      if (
        sprintProblem.kind === 'line-plot-query' &&
        (sprintProblem.queryKind === 'range' || sprintProblem.queryKind === 'mode') &&
        !sprintSolved
      ) {
        return false;
      }
      return true;
    }
    if (mode === 'guided') {
      if (tab === 'ruler-plot' && !guidedSolved) return false;
      if (tab === 'volume-mass' && activeVmPreset.op === 'read' && !guidedSolved) return false;
    }
    return true;
  }, [mode, tab, sprintProblem, sprintSolved, guidedSolved, activeVmPreset.op]);

  const storyProblemSpec = useMemo((): WordProblemSpec => {
    if (mode === 'sprint') {
      if (sprintProblem.tab === 'time') {
        return {
          kind: 'g3-measurement-time',
          sub: 'time',
          startLabel: formatTime(sprintProblem.startHour, sprintProblem.startMinute),
          elapsedMinutes:
            sprintProblem.kind === 'clock-read'
              ? 0
              : sprintProblem.kind === 'elapsed-minutes'
                ? sprintProblem.expectedMinutes
                : sprintProblem.elapsedMinutes,
        };
      }
      if (sprintProblem.tab === 'ruler-plot') {
        const quarters =
          sprintProblem.kind === 'read-ruler'
            ? sprintProblem.quarters
            : (sprintProblem.targetQuarters ??
              sprintProblem.expectedQuarters ??
              analyzeLinePlot(sprintProblem.dataset.quarters).mostCommon);
        return {
          kind: 'g3-measurement-time',
          sub: 'ruler-plot',
          measureLabel: formatQuarterInches(quarters),
        };
      }
      return {
        kind: 'g3-measurement-time',
        sub: 'volume-mass',
        value: sprintProblem.valueA,
        unit: sprintProblem.unit,
        secondValue: sprintProblem.valueB,
      };
    }

    if (tab === 'time') {
      return {
        kind: 'g3-measurement-time',
        sub: 'time',
        startLabel: formatTime(startHour, startMinute),
        elapsedMinutes,
      };
    }
    if (tab === 'ruler-plot') {
      return {
        kind: 'g3-measurement-time',
        sub: 'ruler-plot',
        measureLabel: formatQuarterInches(
          mode === 'guided' && guidedRulerOrPlot === 'plot'
            ? plotAnalysis.rangeQuarters
            : rulerQuarters
        ),
      };
    }
    if (mode === 'demo' || mode === 'guided') {
      return {
        kind: 'g3-measurement-time',
        sub: 'volume-mass',
        value: activeVmPreset.valueA,
        unit: activeVmPreset.unit,
        secondValue: activeVmPreset.valueB,
      };
    }
    return {
      kind: 'g3-measurement-time',
      sub: 'volume-mass',
      value: measureValueA,
      unit: measureUnit,
      secondValue: compareSecond ? measureValueB : undefined,
    };
  }, [
    mode,
    tab,
    sprintProblem,
    startHour,
    startMinute,
    elapsedMinutes,
    guidedRulerOrPlot,
    plotAnalysis.rangeQuarters,
    rulerQuarters,
    activeVmPreset,
    measureValueA,
    measureUnit,
    compareSecond,
    measureValueB,
  ]);

  const renderTimeInputs = (
    hVal: string,
    setH: (v: string) => void,
    mVal: string,
    setM: (v: string) => void,
    disabled: boolean,
    onEnter: () => void
  ) => (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-col items-center">
        <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
          Hour (1–12)
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={hVal}
          disabled={disabled}
          onFocus={() => setActiveField('hour')}
          onChange={(e) => setH(e.target.value.replace(/[^\d]/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onEnter();
          }}
          placeholder="?"
          aria-label="Clock hour"
          className={`tabular-nums h-12 w-16 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
            activeField === 'hour' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
          }`}
        />
      </div>
      <span className="pt-4 text-2xl font-black text-[var(--ink-soft)]">:</span>
      <div className="flex flex-col items-center">
        <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
          Min (00–59)
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={mVal}
          disabled={disabled}
          onFocus={() => setActiveField('minute')}
          onChange={(e) => setM(e.target.value.replace(/[^\d]/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onEnter();
          }}
          placeholder="00"
          aria-label="Clock minutes"
          className={`tabular-nums h-12 w-16 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
            activeField === 'minute' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
          }`}
        />
      </div>
    </div>
  );

  const renderQuarterInputs = (
    wVal: string,
    setW: (v: string) => void,
    nVal: string,
    setN: (v: string) => void,
    dVal: string,
    setD: (v: string) => void,
    disabled: boolean,
    onEnter: () => void
  ) => (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-col items-center">
        <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
          Whole
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={wVal}
          disabled={disabled}
          onFocus={() => setActiveField('whole')}
          onChange={(e) => setW(e.target.value.replace(/[^\d]/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onEnter();
          }}
          placeholder="0"
          aria-label="Whole inches"
          className={`tabular-nums h-12 w-16 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
            activeField === 'whole' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
          }`}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <div className="flex flex-col items-center">
          <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
            Num
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={nVal}
            disabled={disabled}
            onFocus={() => setActiveField('num')}
            onChange={(e) => setN(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onEnter();
            }}
            placeholder="0"
            aria-label="Fraction numerator"
            className={`tabular-nums h-12 w-16 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
              activeField === 'num' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
            }`}
          />
        </div>
        <span className="pt-4 text-2xl font-black text-[var(--ink-soft)]">/</span>
        <div className="flex flex-col items-center">
          <span className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
            Den
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={dVal}
            disabled={disabled}
            onFocus={() => setActiveField('den')}
            onChange={(e) => setD(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onEnter();
            }}
            placeholder="4"
            aria-label="Fraction denominator"
            className={`tabular-nums h-12 w-16 rounded-xl border-2 bg-white px-2 text-center text-lg font-black text-[var(--ink)] ${
              activeField === 'den' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
            }`}
          />
        </div>
      </div>
      <span className="pt-4 text-sm font-bold text-[var(--ink-soft)]">in</span>
    </div>
  );

  const vmConfig = MEASURE_SCALES[measureUnit];

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-amber inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 3 · Unit 6 · 3.MD.A–B
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          Measuring Length, Time, Liquid Volume &amp; Weight
        </span>
      </div>

      <h1 className="mb-3 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
        Measurement, Clocks &amp; Line Plots Studio
      </h1>

      <ModeSwitcher
        mode={mode}
        onChange={handleModeChange}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <div className="mb-1 flex flex-wrap items-start gap-2">
        <QuickTipCard
          title="How to Measure Time, Length, Liquid Volume & Mass"
          steps={[
            {
              label: '60 Minutes = 1 Hour',
              detail: 'Short hand = hour, long hand = minutes. Jump to the next friendly 10 or :00 hour mark on a number line!',
              roleClass: 'role-amber',
            },
            {
              label: 'Start at 0 on the Ruler',
              detail: 'Each inch is split into 4 equal fourths (¼, ½, ¾, 1). Stack X marks on a line plot to compare data.',
              roleClass: 'role-emerald',
            },
            {
              label: 'Check the Scale Interval',
              detail: 'Read what each small tick mark stands for on beakers (mL, L) and scales (g, kg) before solving.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="1 hour is 60 minutes (never 100!), and a ruler starts at 0 — not at 1!"
        />
        {showStoryCard && (
          <StoryContextCard className="mb-3" problem={buildWordProblem(storyProblemSpec)} />
        )}
      </div>

      <section className="studio-card min-w-0 p-3 sm:p-5">
        {/* 3-Tab Sub-Switcher */}
        {mode !== 'sprint' && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-warm)] pb-3">
            <div role="tablist" aria-label="Unit 6 measurement topics" className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'time', label: 'Time & Elapsed Time', icon: Clock },
                  { id: 'ruler-plot', label: 'Ruler & Line Plots', icon: Ruler },
                  { id: 'volume-mass', label: 'Liquid Volume & Mass', icon: Droplets },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(item.id)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? 'bg-amber-700 text-white shadow-sm'
                        : 'border border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-amber-50 hover:text-amber-950'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <SpeakButton text={activeSpeechText} />
          </div>
        )}

        {/* ======================= EXPLORE MODE ======================= */}
        {mode === 'explore' && tab === 'time' && (
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/50 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black text-[var(--ink)]">Clock &amp; Elapsed Controls</h2>
                <button
                  type="button"
                  aria-pressed={showMinuteRing}
                  onClick={() => {
                    playSound('click');
                    setShowMinuteRing((v) => !v);
                  }}
                  className={`min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                    showMinuteRing
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {showMinuteRing ? 'Hide :05 Ring' : 'Show :05 Ring'}
                </button>
              </div>

              <div>
                <div className="mb-1 text-xs font-extrabold text-[var(--ink-soft)]">
                  Start Time: <span className="tabular-nums text-[var(--ink)]">{formatTime(startHour, startMinute)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      const next = addMinutes(startHour, startMinute, -60);
                      applyTimeProblem(next.hour, next.minute, elapsedMinutes);
                    }}
                    className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold hover:bg-amber-50"
                  >
                    −1 hr
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      const next = addMinutes(startHour, startMinute, 60);
                      applyTimeProblem(next.hour, next.minute, elapsedMinutes);
                    }}
                    className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold hover:bg-amber-50"
                  >
                    +1 hr
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      const next = addMinutes(startHour, startMinute, -5);
                      applyTimeProblem(next.hour, next.minute, elapsedMinutes);
                    }}
                    className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold hover:bg-amber-50"
                  >
                    −5 min
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      const next = addMinutes(startHour, startMinute, 5);
                      applyTimeProblem(next.hour, next.minute, elapsedMinutes);
                    }}
                    className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold hover:bg-amber-50"
                  >
                    +5 min
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      const next = addMinutes(startHour, startMinute, 1);
                      applyTimeProblem(next.hour, next.minute, elapsedMinutes);
                    }}
                    className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold hover:bg-amber-50"
                  >
                    +1 min
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[var(--ink-soft)]">
                  <span>Elapsed Time Jump</span>
                  <span className="tabular-nums text-indigo-800">+{elapsedMinutes} min</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={180}
                  step={5}
                  value={elapsedMinutes}
                  aria-label="Elapsed minutes"
                  onChange={(e) => applyTimeProblem(startHour, startMinute, Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[15, 25, 35, 45, 60, 90].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        applyTimeProblem(startHour, startMinute, m);
                      }}
                      className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-bold tabular-nums transition ${
                        elapsedMinutes === m
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                      }`}
                    >
                      +{m}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-800">
                  Live Time Equation
                </div>
                <div className="tabular-nums mt-0.5 text-lg font-black text-emerald-950">
                  {formatTime(startHour, startMinute)} + {elapsedMinutes} min ={' '}
                  {formatTime(timeSol.end.hour, timeSol.end.minute)}
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <AnalogClockSvg
                    hour={startHour}
                    minute={startMinute}
                    label="Start Clock"
                    showMinuteRing={showMinuteRing}
                    accent="slate"
                    interactive
                    onSelectMinuteTick={(m) => {
                      playSound('step');
                      applyTimeProblem(startHour, m, elapsedMinutes);
                    }}
                  />
                </div>
                <div className="flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <AnalogClockSvg
                    hour={timeSol.end.hour}
                    minute={timeSol.end.minute}
                    label="End Clock"
                    showMinuteRing={showMinuteRing}
                    accent="emerald"
                  />
                </div>
              </div>

              <ElapsedTimeLineSvg
                start={timeSol.start}
                end={timeSol.end}
                elapsedMinutes={timeSol.elapsedMinutes}
                steps={timeSol.steps}
                revealedSteps={timeSol.steps.length}
              />
            </div>
          </div>
        )}

        {mode === 'explore' && tab === 'ruler-plot' && (
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={explorePlotMode === 'ruler'}
                  onClick={() => {
                    playSound('click');
                    setExplorePlotMode('ruler');
                  }}
                  className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    explorePlotMode === 'ruler'
                      ? 'bg-amber-700 text-white shadow-xs'
                      : 'border border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-amber-50'
                  }`}
                >
                  Quarter-Inch Ruler
                </button>
                <button
                  type="button"
                  aria-pressed={explorePlotMode === 'plot'}
                  onClick={() => {
                    playSound('click');
                    setExplorePlotMode('plot');
                  }}
                  className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    explorePlotMode === 'plot'
                      ? 'bg-amber-700 text-white shadow-xs'
                      : 'border border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-amber-50'
                  }`}
                >
                  Interactive Line Plot
                </button>
              </div>

              {explorePlotMode === 'ruler' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('step');
                      const next = Math.max(1, rulerQuarters - 1);
                      setRulerQuarters(next);
                      updateParams({ q: String(next) });
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold hover:bg-amber-50"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>¼ in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('step');
                      const next = Math.min(20, rulerQuarters + 1);
                      setRulerQuarters(next);
                      updateParams({ q: String(next) });
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold hover:bg-amber-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>¼ in</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {LINE_PLOT_DATASETS.map((ds, idx) => (
                    <button
                      key={ds.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setPlotDatasetIdx(idx);
                        setPlotQuarters([...ds.quarters]);
                      }}
                      className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-bold transition ${
                        plotDatasetIdx === idx
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                      }`}
                    >
                      {ds.title.split(' ')[1] ?? ds.title}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setPlotQuarters([]);
                    }}
                    className="min-h-[44px] rounded-lg border border-rose-300 bg-rose-50 px-2.5 text-xs font-bold text-rose-800 hover:bg-rose-100"
                  >
                    Clear X Marks
                  </button>
                </div>
              )}
            </div>

            {explorePlotMode === 'ruler' ? (
              <div className="space-y-3">
                <QuarterInchRulerSvg
                  quarters={rulerQuarters}
                  itemLabel="Craft Ribbon"
                  interactive
                  onSelectQuarters={(q) => {
                    if (q >= 1) {
                      playSound('step');
                      setRulerQuarters(q);
                      updateParams({ q: String(q) });
                    }
                  }}
                />
                <div className="grid gap-2 sm:grid-cols-3">
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                    <div className="text-[11px] font-bold uppercase text-amber-800">Mixed Number</div>
                    <div className="tabular-nums text-lg font-black text-amber-950">
                      {formatQuarterInches(rulerQuarters)} inches
                    </div>
                  </div>
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
                    <div className="text-[11px] font-bold uppercase text-indigo-800">Total Quarter-Inches</div>
                    <div className="tabular-nums text-lg font-black text-indigo-950">
                      {rulerQuarters}/4 inches
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                    <div className="text-[11px] font-bold uppercase text-emerald-800">Whole + Fraction</div>
                    <div className="tabular-nums text-lg font-black text-emerald-950">
                      {Math.floor(rulerQuarters / 4)} whole + {rulerQuarters % 4}/4
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <QuarterInchLinePlotSvg
                  title={activePlotDataset.title}
                  quarters={plotQuarters}
                  interactive
                  onAddQuarter={(q) => {
                    const countAtQ = plotQuarters.filter((x) => x === q).length;
                    if (countAtQ < 7) {
                      playSound('step');
                      setPlotQuarters((prev) => [...prev, q]);
                    }
                  }}
                  onRemoveQuarter={(q) => {
                    const idx = plotQuarters.lastIndexOf(q);
                    if (idx !== -1) {
                      playSound('click');
                      setPlotQuarters((prev) => prev.filter((_, i) => i !== idx));
                    }
                  }}
                />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-600">Total Items</div>
                    <div className="tabular-nums text-base font-black text-slate-900">
                      {plotAnalysis.totalCount}
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-amber-800">Most Common</div>
                    <div className="tabular-nums text-base font-black text-amber-950">
                      {plotAnalysis.totalCount > 0 ? `${formatQuarterInches(plotAnalysis.mostCommon)} in` : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-indigo-800">Min → Max</div>
                    <div className="tabular-nums text-base font-black text-indigo-950">
                      {plotAnalysis.totalCount > 0
                        ? `${formatQuarterInches(plotAnalysis.minQuarters)} → ${formatQuarterInches(plotAnalysis.maxQuarters)}`
                        : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-emerald-800">Range (Max − Min)</div>
                    <div className="tabular-nums text-base font-black text-emerald-950">
                      {plotAnalysis.totalCount > 0 ? `${formatQuarterInches(plotAnalysis.rangeQuarters)} in` : '—'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'explore' && tab === 'volume-mass' && (
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/50 p-3 sm:p-4">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Choose Unit &amp; Instrument
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['mL', 'L', 'g', 'kg'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={measureUnit === u}
                    onClick={() => applyMeasureUnit(u)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                      measureUnit === u
                        ? 'border-amber-700 bg-amber-700 text-white shadow-xs'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                    }`}
                  >
                    {MEASURE_SCALES[u].label}
                  </button>
                ))}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[var(--ink-soft)]">
                  <span>{compareSecond ? 'Container A' : 'Measured Amount'}</span>
                  <span className="tabular-nums text-amber-900">
                    {measureValueA} {measureUnit}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={vmConfig.max}
                  step={vmConfig.minorStep}
                  value={measureValueA}
                  aria-label="Primary measurement amount"
                  onChange={(e) => setMeasureValueA(Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--ink-muted)]">Compare two containers?</span>
                <button
                  type="button"
                  aria-pressed={compareSecond}
                  onClick={() => {
                    playSound('click');
                    setCompareSecond((v) => !v);
                  }}
                  className={`min-h-[44px] rounded-xl border px-3 text-xs font-extrabold transition ${
                    compareSecond
                      ? 'border-indigo-500 bg-indigo-100 text-indigo-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {compareSecond ? 'Two Shown' : 'Show Second'}
                </button>
              </div>

              {compareSecond && (
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[var(--ink-soft)]">
                    <span>Container B</span>
                    <span className="tabular-nums text-indigo-900">
                      {measureValueB} {measureUnit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={vmConfig.max}
                    step={vmConfig.minorStep}
                    value={measureValueB}
                    aria-label="Second measurement amount"
                    onChange={(e) => setMeasureValueB(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              )}

              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-bold text-emerald-950">
                <div>
                  Tick interval: each small tick = <span className="tabular-nums font-black">{vmConfig.minorStep} {measureUnit}</span>.
                </div>
                {compareSecond && (
                  <div className="tabular-nums mt-1">
                    Sum: {measureValueA + measureValueB} {measureUnit} · Difference:{' '}
                    {Math.abs(measureValueA - measureValueB)} {measureUnit}
                  </div>
                )}
              </div>
            </div>

            <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-4">
              <VolumeOrMassStage
                unit={measureUnit}
                valueA={measureValueA}
                valueB={compareSecond ? measureValueB : undefined}
              />
            </div>
          </div>
        )}

        {/* ======================= DEMO MODE ======================= */}
        {mode === 'demo' && (
          <div className="min-w-0 space-y-4">
            {/* Presets & custom loader */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3">
              <div className="flex flex-wrap gap-1.5">
                {tab === 'time' &&
                  TIME_PRESETS.map((p) => {
                    const active =
                      p.startHour === startHour &&
                      p.startMinute === startMinute &&
                      p.elapsedMinutes === elapsedMinutes;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyTimeProblem(p.startHour, p.startMinute, p.elapsedMinutes);
                        }}
                        className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-bold tabular-nums transition ${
                          active
                            ? 'border-amber-700 bg-amber-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}

                {tab === 'ruler-plot' &&
                  LINE_PLOT_DATASETS.map((ds, idx) => (
                    <button
                      key={ds.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setPlotDatasetIdx(idx);
                        setPlotQuarters([...ds.quarters]);
                        setDemoStep(0);
                        setAutoPlay(false);
                      }}
                      className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-bold transition ${
                        plotDatasetIdx === idx
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                      }`}
                    >
                      {ds.title}
                    </button>
                  ))}

                {tab === 'volume-mass' &&
                  VOLUME_MASS_PRESETS.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setVmPresetIdx(idx);
                        setDemoStep(0);
                        setAutoPlay(false);
                      }}
                      className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-bold transition ${
                        vmPresetIdx === idx
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
              </div>

              {tab === 'time' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customH}
                    onChange={(e) => setCustomH(e.target.value.replace(/[^\d]/g, ''))}
                    aria-label="Custom start hour"
                    className="tabular-nums h-11 w-12 rounded-lg border border-[var(--border-warm)] bg-white px-1.5 text-center text-xs font-bold"
                  />
                  <span className="font-black">:</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customM}
                    onChange={(e) => setCustomM(e.target.value.replace(/[^\d]/g, ''))}
                    aria-label="Custom start minute"
                    className="tabular-nums h-11 w-12 rounded-lg border border-[var(--border-warm)] bg-white px-1.5 text-center text-xs font-bold"
                  />
                  <span className="text-xs font-bold text-[var(--ink-soft)]">+</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customEl}
                    onChange={(e) => setCustomEl(e.target.value.replace(/[^\d]/g, ''))}
                    aria-label="Custom elapsed minutes"
                    className="tabular-nums h-11 w-14 rounded-lg border border-[var(--border-warm)] bg-white px-1.5 text-center text-xs font-bold"
                  />
                  <span className="text-xs font-bold text-[var(--ink-soft)]">min</span>
                  <button
                    type="button"
                    onClick={handleLoadCustomTime}
                    className="min-h-[44px] rounded-lg bg-amber-700 px-3.5 text-xs font-extrabold text-white hover:bg-amber-800"
                  >
                    Load
                  </button>
                </div>
              )}
            </div>

            {timeError && tab === 'time' && (
              <div role="status" aria-live="polite" className="role-rose rounded-xl border px-3 py-2 text-xs font-bold">{timeError}</div>
            )}

            {/* Demo Visual Stage */}
            {tab === 'time' && (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                    <AnalogClockSvg
                      hour={startHour}
                      minute={startMinute}
                      label="Start Time"
                      showMinuteRing
                      accent="slate"
                    />
                  </div>
                  <div className="flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                    <AnalogClockSvg
                      hour={
                        timeSol.steps[Math.min(demoStep, Math.max(0, timeSol.steps.length - 1))]?.toTime.hour ??
                        timeSol.end.hour
                      }
                      minute={
                        timeSol.steps[Math.min(demoStep, Math.max(0, timeSol.steps.length - 1))]?.toTime.minute ??
                        timeSol.end.minute
                      }
                      label={`After Step ${Math.min(demoStep + 1, timeSol.steps.length)}`}
                      showMinuteRing
                      accent="emerald"
                    />
                  </div>
                </div>
                <ElapsedTimeLineSvg
                  start={timeSol.start}
                  end={timeSol.end}
                  elapsedMinutes={timeSol.elapsedMinutes}
                  steps={timeSol.steps}
                  revealedSteps={demoStep + 1}
                />
              </div>
            )}

            {tab === 'ruler-plot' && (
              <div className="space-y-3">
                <QuarterInchRulerSvg quarters={rulerQuarters} itemLabel="Sample Strip" />
                <QuarterInchLinePlotSvg
                  title={activePlotDataset.title}
                  quarters={plotQuarters}
                  highlightQuarters={
                    rulerPlotDemoSteps[Math.min(demoStep, rulerPlotDemoSteps.length - 1)]?.highlight ?? []
                  }
                />
              </div>
            )}

            {tab === 'volume-mass' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm font-bold text-amber-950">
                  {activeVmPreset.story}
                </div>
                <div className="flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                  <VolumeOrMassStage
                    unit={activeVmPreset.unit}
                    valueA={
                      activeVmPreset.op === 'mul'
                        ? (activeVmPreset.valueB ?? activeVmPreset.valueA)
                        : activeVmPreset.valueA
                    }
                    valueB={
                      activeVmPreset.op === 'add' || activeVmPreset.op === 'sub'
                        ? activeVmPreset.valueB
                        : undefined
                    }
                    labelA={
                      activeVmPreset.op === 'mul'
                        ? `Each (${activeVmPreset.valueA} total)`
                        : undefined
                    }
                  />
                </div>
              </div>
            )}

            {/* Demo Step Controls & Narration */}
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3 sm:p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="tabular-nums text-xs font-black uppercase tracking-wide text-indigo-900">
                  Step {Math.min(demoStep + 1, demoSteps.length)} of {demoSteps.length} — {currentDemoStep?.title}
                </span>
                <SpeakButton text={currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null} />
              </div>

              <p className="mb-3 text-sm font-bold text-[var(--ink)]">{currentDemoStep?.narration}</p>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={demoStep === 0}
                    onClick={() => {
                      setAutoPlay(false);
                      if (demoStep > 0) {
                        playSound('click');
                        setDemoStep(demoStep - 1);
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Prev Step</span>
                  </button>
                  <button
                    type="button"
                    disabled={demoStep >= demoSteps.length - 1}
                    onClick={() => {
                      setAutoPlay(false);
                      if (demoStep < demoSteps.length - 1) {
                        const next = Math.min(demoSteps.length - 1, demoStep + 1);
                        setDemoStep(next);
                        playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-amber-700 px-3.5 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-40"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-pressed={autoPlay}
                    onClick={() => {
                      playSound('click');
                      if (demoStep >= demoSteps.length - 1) setDemoStep(0);
                      setAutoPlay((v) => !v);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-300 bg-white px-3 text-xs font-extrabold text-indigo-900 hover:bg-indigo-100"
                  >
                    {autoPlay ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                    <span>{autoPlay ? 'Pause' : 'Auto-Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setAutoPlay(false);
                      setDemoStep(0);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold text-[var(--ink-muted)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        aria-pressed={speed === sp}
                        onClick={() => setSpeed(sp)}
                        className={`min-h-[44px] rounded-lg px-2.5 text-xs font-bold capitalize transition ${
                          speed === sp
                            ? 'bg-slate-800 text-white'
                            : 'border border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                  <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold text-[var(--ink)]">
                    Step {Math.min(demoStep + 1, demoSteps.length)} / {demoSteps.length}
                  </span>
                  <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">
                    Keys: ← →
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================= GUIDED MODE ======================= */}
        {mode === 'guided' && (
          <div className="min-w-0 space-y-4">
            {/* Problem Prompt Banner */}
            <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-3 sm:p-4">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                  Guided Builder
                </span>
                <button
                  type="button"
                  onClick={handleNextGuidedProblem}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                >
                  <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>New Problem</span>
                </button>
              </div>
              <p className="text-sm font-extrabold text-[var(--ink)] sm:text-base">
                {tab === 'time' &&
                  `Start at ${formatTime(startHour, startMinute)} and add ${elapsedMinutes} minutes. What time does it end?`}
                {tab === 'ruler-plot' &&
                  (guidedRulerOrPlot === 'ruler'
                    ? 'Measure the ribbon on the quarter-inch ruler starting from 0.'
                    : `Use the "${activePlotDataset.title}" line plot to find the range (longest − shortest ${activePlotDataset.itemLabel}).`)}
                {tab === 'volume-mass' && activeVmPreset.story}
              </p>
            </div>

            {/* Visual Stage */}
            {tab === 'time' && (
              <div className="space-y-3">
                <div className="flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <AnalogClockSvg
                    hour={startHour}
                    minute={startMinute}
                    label="Start Clock"
                    showMinuteRing
                    accent="slate"
                  />
                </div>
                <ElapsedTimeLineSvg
                  start={timeSol.start}
                  end={timeSol.end}
                  elapsedMinutes={timeSol.elapsedMinutes}
                  steps={timeSol.steps}
                  revealedSteps={guidedSolved ? timeSol.steps.length : guidedStep1Done ? 1 : 0}
                  hideEndTime={!guidedSolved}
                />
              </div>
            )}

            {tab === 'ruler-plot' &&
              (guidedRulerOrPlot === 'ruler' ? (
                <QuarterInchRulerSvg
                  quarters={rulerQuarters}
                  itemLabel="Mystery Ribbon"
                  hideMeasurementLabel={!guidedSolved}
                />
              ) : (
                <QuarterInchLinePlotSvg
                  title={activePlotDataset.title}
                  quarters={plotQuarters}
                  highlightQuarters={guidedSolved ? [plotAnalysis.minQuarters, plotAnalysis.maxQuarters] : []}
                />
              ))}

            {tab === 'volume-mass' && (
              <div className="flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                <VolumeOrMassStage
                  unit={activeVmPreset.unit}
                  valueA={
                    activeVmPreset.op === 'mul'
                      ? (activeVmPreset.valueB ?? activeVmPreset.valueA)
                      : activeVmPreset.valueA
                  }
                  valueB={
                    activeVmPreset.op === 'add' || activeVmPreset.op === 'sub'
                      ? activeVmPreset.valueB
                      : undefined
                  }
                  labelA={
                    activeVmPreset.op === 'mul'
                      ? `Each (${activeVmPreset.valueA} total)`
                      : undefined
                  }
                  hideValueLabel={activeVmPreset.op === 'read' && !guidedSolved}
                />
              </div>
            )}

            {/* Guided Step 1 */}
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/50 p-3 sm:p-4">
              <div className="mb-2 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                Step 1 Check-In
              </div>
              <p className="mb-2.5 text-sm font-bold text-[var(--ink)]">{guidedStep1Target.prompt}</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={guidedStep1Input}
                  disabled={guidedStep1Done}
                  onFocus={() => setActiveField('step1')}
                  onChange={(e) => setGuidedStep1Input(e.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !guidedStep1Done) handleCheckGuidedStep1();
                  }}
                  placeholder="?"
                  aria-label="Step 1 answer"
                  className={`tabular-nums h-12 w-24 rounded-xl border-2 bg-white px-3 text-center text-lg font-black ${
                    activeField === 'step1' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
                  }`}
                />
                <button
                  type="button"
                  disabled={guidedStep1Done}
                  onClick={handleCheckGuidedStep1}
                  className="min-h-[44px] rounded-xl bg-amber-700 px-4 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-40"
                >
                  Check Step 1
                </button>
                <button
                  type="button"
                  disabled={guidedSolved}
                  onClick={handleShowGuidedStep}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 text-xs font-extrabold text-amber-900 hover:bg-amber-50 disabled:opacity-40"
                >
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                  <span>Show Step</span>
                </button>
              </div>
              {guidedStep1Feedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                    guidedStep1Feedback.ok ? 'role-emerald' : 'role-rose'
                  }`}
                >
                  <span>{guidedStep1Feedback.message}</span>
                  <SpeakButton text={guidedStep1Feedback.message} />
                </div>
              )}
            </div>

            {/* Guided Step 2 */}
            {guidedStep1Done && (
              <div className="animate-step-pop rounded-2xl border border-emerald-300 bg-white p-3 sm:p-4">
                <div className="mb-2 text-xs font-black uppercase tracking-wide text-emerald-900">
                  Step 2: Final Answer
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  {tab === 'time' &&
                    renderTimeInputs(
                      guidedHour,
                      setGuidedHour,
                      guidedMinute,
                      setGuidedMinute,
                      guidedSolved,
                      handleCheckGuidedStep2
                    )}

                  {tab === 'ruler-plot' &&
                    renderQuarterInputs(
                      guidedWhole,
                      setGuidedWhole,
                      guidedNum,
                      setGuidedNum,
                      guidedDen,
                      setGuidedDen,
                      guidedSolved,
                      handleCheckGuidedStep2
                    )}

                  {tab === 'volume-mass' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={guidedSingle}
                        disabled={guidedSolved}
                        onFocus={() => setActiveField('single')}
                        onChange={(e) => setGuidedSingle(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCheckGuidedStep2();
                        }}
                        placeholder="?"
                        aria-label="Final measurement value"
                        className={`tabular-nums h-12 w-28 rounded-xl border-2 bg-white px-3 text-center text-lg font-black ${
                          activeField === 'single' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
                        }`}
                      />
                      <span className="text-sm font-extrabold text-[var(--ink-soft)]">
                        {activeVmPreset.unit}
                      </span>
                    </div>
                  )}

                  {!guidedSolved ? (
                    <button
                      type="button"
                      onClick={handleCheckGuidedStep2}
                      className="min-h-[48px] rounded-xl bg-amber-700 px-5 text-sm font-extrabold text-white hover:bg-amber-800"
                    >
                      Check Answer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextGuidedProblem}
                      className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Next Problem</span>
                    </button>
                  )}
                </div>

                {guidedFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                      guidedFeedback.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <span>{guidedFeedback.message}</span>
                    <SpeakButton text={guidedFeedback.message} />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================= SPRINT MODE ======================= */}
        {mode === 'sprint' && (
          <div className="min-w-0 space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
                nextSprintProblem(sprintFilter);
              }}
            />

            {/* Topic filter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Topics' },
                    { id: 'time', label: 'Time & Elapsed' },
                    { id: 'ruler-plot', label: 'Ruler & Line Plots' },
                    { id: 'volume-mass', label: 'Volume & Mass' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={sprintFilter === f.id}
                    onClick={() => {
                      playSound('click');
                      setSprintFilter(f.id);
                      nextSprintProblem(f.id);
                    }}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-extrabold transition ${
                      sprintFilter === f.id
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-amber-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <SpeakButton text={sprintFeedback?.message ?? sprintProblem.prompt} />
            </div>

            {/* Sprint Question Card */}
            <div className="rounded-2xl border border-amber-300 bg-amber-50/60 p-4">
              <p className="mb-3 text-base font-black text-[var(--ink)]">{sprintProblem.prompt}</p>

              {/* Visual context for Sprint question */}
              {sprintProblem.tab === 'time' && sprintProblem.kind === 'clock-read' && (
                <div className="mb-3 flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <AnalogClockSvg
                    hour={sprintProblem.startHour}
                    minute={sprintProblem.startMinute}
                    hideDigitalBadge={!sprintSolved}
                    accent="amber"
                  />
                </div>
              )}

              {sprintProblem.tab === 'time' && sprintProblem.kind === 'add-time' && (
                <div className="mb-3">
                  <ElapsedTimeLineSvg
                    start={{ hour: sprintProblem.startHour, minute: sprintProblem.startMinute }}
                    end={sprintProblem.expectedTime}
                    elapsedMinutes={sprintProblem.elapsedMinutes}
                    steps={solveElapsedTime(
                      sprintProblem.startHour,
                      sprintProblem.startMinute,
                      sprintProblem.elapsedMinutes
                    ).steps}
                    revealedSteps={sprintSolved ? 99 : 0}
                    hideEndTime={!sprintSolved}
                  />
                </div>
              )}

              {sprintProblem.tab === 'time' && sprintProblem.kind === 'elapsed-minutes' && (
                <div className="mb-3">
                  <ElapsedTimeLineSvg
                    start={{ hour: sprintProblem.startHour, minute: sprintProblem.startMinute }}
                    end={{ hour: sprintProblem.endHour, minute: sprintProblem.endMinute }}
                    elapsedMinutes={sprintProblem.expectedMinutes}
                    steps={solveElapsedTime(
                      sprintProblem.startHour,
                      sprintProblem.startMinute,
                      sprintProblem.expectedMinutes
                    ).steps}
                    revealedSteps={sprintSolved ? 99 : 0}
                    hideTotalElapsed={!sprintSolved}
                  />
                </div>
              )}

              {sprintProblem.tab === 'ruler-plot' && sprintProblem.kind === 'read-ruler' && (
                <div className="mb-3">
                  <QuarterInchRulerSvg
                    quarters={sprintProblem.quarters}
                    itemLabel={sprintProblem.itemName}
                    hideMeasurementLabel={!sprintSolved}
                    showFractionHints={false}
                  />
                </div>
              )}

              {sprintProblem.tab === 'ruler-plot' && sprintProblem.kind === 'line-plot-query' && (
                <div className="mb-3">
                  <QuarterInchLinePlotSvg
                    title={sprintProblem.dataset.title}
                    quarters={sprintProblem.dataset.quarters}
                  />
                </div>
              )}

              {sprintProblem.tab === 'volume-mass' && (
                <div className="mb-3 flex justify-center rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <VolumeOrMassStage
                    unit={sprintProblem.unit}
                    valueA={
                      sprintProblem.op === 'mul'
                        ? (sprintProblem.valueB ?? sprintProblem.valueA)
                        : sprintProblem.valueA
                    }
                    valueB={
                      sprintProblem.op === 'add' || sprintProblem.op === 'sub'
                        ? sprintProblem.valueB
                        : undefined
                    }
                    labelA={
                      sprintProblem.op === 'mul'
                        ? `Each (${sprintProblem.valueA} total)`
                        : undefined
                    }
                    hideValueLabel={sprintProblem.op === 'read' && !sprintSolved}
                  />
                </div>
              )}

              {/* Answer Input Area */}
              <div className="flex flex-wrap items-end gap-3">
                {sprintProblem.answerInputType === 'time' &&
                  renderTimeInputs(
                    sprintHour,
                    setSprintHour,
                    sprintMinute,
                    setSprintMinute,
                    sprintSolved,
                    handleSprintSubmit
                  )}

                {sprintProblem.answerInputType === 'quarters' &&
                  renderQuarterInputs(
                    sprintWhole,
                    setSprintWhole,
                    sprintNum,
                    setSprintNum,
                    sprintDen,
                    setSprintDen,
                    sprintSolved,
                    handleSprintSubmit
                  )}

                {sprintProblem.answerInputType === 'single' && (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={sprintSingle}
                      disabled={sprintSolved}
                      onFocus={() => setActiveField('single')}
                      onChange={(e) => setSprintSingle(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSprintSubmit();
                      }}
                      placeholder="?"
                      aria-label="Sprint answer"
                      className={`tabular-nums h-12 w-28 rounded-xl border-2 bg-white px-3 text-center text-lg font-black ${
                        activeField === 'single' ? 'border-amber-700 ring-2 ring-amber-200' : 'border-amber-300'
                      }`}
                    />
                    <span className="text-sm font-extrabold text-[var(--ink-soft)]">
                      {sprintProblem.unitLabel}
                    </span>
                  </div>
                )}

                {!sprintSolved ? (
                  <>
                    <button
                      type="button"
                      onClick={handleSprintSubmit}
                      className="min-h-[48px] rounded-xl bg-amber-700 px-5 text-sm font-extrabold text-white hover:bg-amber-800"
                    >
                      Check Answer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        nextSprintProblem(sprintFilter);
                      }}
                      className="min-h-[48px] rounded-xl border border-[var(--border-warm)] bg-white px-4 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-50"
                    >
                      Skip / New
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      nextSprintProblem(sprintFilter);
                    }}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Next Problem</span>
                  </button>
                )}
              </div>

              {sprintFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                    sprintFeedback.ok ? 'role-emerald' : 'role-rose'
                  }`}
                >
                  <span>{sprintFeedback.message}</span>
                  <SpeakButton text={sprintFeedback.message} />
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
