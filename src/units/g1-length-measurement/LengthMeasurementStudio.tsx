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
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  ORDER_THREE_PRESETS,
  UNIT_CUBES_PRESETS,
  buildUnitCubesDemoSteps,
  formatCubesWord,
  generateG1Unit6SprintProblem,
  getCubeMeasureFeedback,
  getG1Unit6SprintKey,
  getLengthOrderFeedback,
  sortLengths,
  validateCubeMeasurement,
  validateThreeLengths,
  type CubeAlignErrorKind,
  type G1Unit6SprintProblem,
  type G1Unit6Tab,
  type LengthOrderDirection,
  type LengthOrderItem,
} from '../../math/g1LengthMeasurement.ts';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import { CubeMeasureSvg, OrderThreeBarsSvg } from './components/CubeMeasureSvg.tsx';
import { buildG1LengthMeasurementWorksheet } from './worksheet.ts';

interface LengthMeasurementStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Measured Object', swatchClass: 'role-emerald' },
  { label: 'Unit Cubes', swatchClass: 'role-amber' },
  { label: 'Compare / Start', swatchClass: 'role-indigo' },
  { label: 'Gap / Overlap', swatchClass: 'role-rose' },
];

function parseTab(raw?: string): G1Unit6Tab {
  return raw === 'unit-cubes' ? 'unit-cubes' : 'order-three';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function LengthMeasurementStudio({ params, updateParams }: LengthMeasurementStudioProps) {
  // Tab 1: Order Three Objects state
  const [orderItems, setOrderItems] = useState<
    [LengthOrderItem, LengthOrderItem, LengthOrderItem]
  >(() => [...ORDER_THREE_PRESETS[0].items] as [LengthOrderItem, LengthOrderItem, LengthOrderItem]);
  const [orderDirection, setOrderDirection] = useState<LengthOrderDirection>(
    ORDER_THREE_PRESETS[0].direction
  );
  const [draftLens, setDraftLens] = useState<[string, string, string]>(() => [
    String(ORDER_THREE_PRESETS[0].items[0].lengthCubes),
    String(ORDER_THREE_PRESETS[0].items[1].lengthCubes),
    String(ORDER_THREE_PRESETS[0].items[2].lengthCubes),
  ]);

  // Tab 2: Unit Cubes state
  const [objectLabel, setObjectLabel] = useState<string>(UNIT_CUBES_PRESETS[1].objectLabel);
  const [objectCubes, setObjectCubes] = useState<number>(() =>
    parseBoundedInt(params.len, UNIT_CUBES_PRESETS[1].lengthCubes, 1, 14)
  );
  const [placedCubes, setPlacedCubes] = useState<number>(() =>
    parseBoundedInt(params.len, UNIT_CUBES_PRESETS[1].lengthCubes, 1, 14)
  );
  const [alignment, setAlignment] = useState<CubeAlignErrorKind>('aligned');
  const [draftCubeLen, setDraftCubeLen] = useState<string>(() =>
    String(parseBoundedInt(params.len, UNIT_CUBES_PRESETS[1].lengthCubes, 1, 14))
  );

  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);

  // Guided state
  const [guidedOrderPicks, setGuidedOrderPicks] = useState<string[]>([]);
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | G1Unit6Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G1Unit6SprintProblem>(() =>
    generateG1Unit6SprintProblem('all')
  );
  const [sprintOrderPicks, setSprintOrderPicks] = useState<string[]>([]);
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Validated order result
  const orderResult = useMemo(() => {
    const check = validateThreeLengths(orderItems);
    if (check.valid) return sortLengths(orderItems, orderDirection);
    return sortLengths(ORDER_THREE_PRESETS[0].items, orderDirection);
  }, [orderItems, orderDirection]);

  const unitCubesSteps = useMemo(
    () => buildUnitCubesDemoSteps(objectLabel, objectCubes, alignment),
    [objectLabel, objectCubes, alignment]
  );

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoSteps = currentTabFromParams === 'order-three' ? orderResult.steps : unitCubesSteps;

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = demoSteps[speechStep] ?? demoSteps[0];
      return s ? `${s.title}. ${s.narration}` : null;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'order-three') {
        const dirText =
          orderDirection === 'shortest-to-longest'
            ? 'shortest to longest'
            : 'longest to shortest';
        return `Tap the three objects in order from ${dirText}.`;
      }
      return `Count the unit cubes from end to end to measure the ${objectLabel.toLowerCase()}.`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'order-three') {
      return orderResult.indirectComparison;
    }
    return `The ${objectLabel.toLowerCase()} is ${formatCubesWord(objectCubes)} long when cubes touch end-to-end with no gaps or overlaps.`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    demoSteps,
    speechStep,
    guidedFeedback,
    orderDirection,
    objectLabel,
    sprintFeedback,
    sprintProblem,
    orderResult,
    objectCubes,
  ]);

  const checkGuidedRef = useRef<() => void>(() => {});
  const checkSprintRef = useRef<() => void>(() => {});

  const keypadHandler = useMemo(() => {
    if (currentModeFromParams === 'guided' && currentTabFromParams === 'unit-cubes' && !guidedDone) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkGuidedRef.current();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    if (
      currentModeFromParams === 'sprint' &&
      sprintProblem.kind === 'unit-cubes' &&
      !sprintSolved
    ) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 2 ? v + key : v));
      };
    }
    return null;
  }, [currentModeFromParams, currentTabFromParams, guidedDone, sprintProblem.kind, sprintSolved]);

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
  } = useStudioShell<G1Unit6Tab>({
    grade: 1,
    params,
    updateParams,
    buildWorksheet: buildG1LengthMeasurementWorksheet,
    defaultMode: 'explore',
    defaultTab: 'order-three',
    parseTab,
    demoStepCount: demoSteps.length,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  const resetGuidedState = useCallback(() => {
    setGuidedOrderPicks([]);
    setGuidedInput('');
    setGuidedShowStep(false);
    setGuidedDone(false);
    setGuidedFeedback(null);
  }, []);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    setCustomError(null);
    resetGuidedState();
    setSprintOrderPicks([]);
    setSprintInput('');
    setSprintFeedback(null);
    sprintCheckLockRef.current = false;
    setSprintSolved(false);
    if (nextMode === 'guided' && tab === 'unit-cubes') {
      setPlacedCubes(objectCubes);
    }
  };

  const handleTabChange = (nextTab: G1Unit6Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    setCustomError(null);
    resetGuidedState();
    if (nextTab === 'unit-cubes') {
      setPlacedCubes(objectCubes);
    }
  };

  const handleApplyOrderCustom = () => {
    const parsed = draftLens.map((raw) => Number.parseInt(raw.trim(), 10));
    const candidate = orderItems.map((it, idx) => ({
      ...it,
      lengthCubes: parsed[idx],
    })) as [LengthOrderItem, LengthOrderItem, LengthOrderItem];
    const check = validateThreeLengths(candidate);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Choose 3 different lengths from 1 to 20.');
      return;
    }
    playSound('step');
    setOrderItems(candidate);
    setCustomError(null);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const handleAdjustOrderItem = (idx: 0 | 1 | 2, delta: -1 | 1) => {
    const current = orderItems[idx].lengthCubes;
    const nextVal = Math.max(1, Math.min(14, current + delta));
    const candidate = orderItems.map((it, i) =>
      i === idx ? { ...it, lengthCubes: nextVal } : it
    ) as [LengthOrderItem, LengthOrderItem, LengthOrderItem];
    const check = validateThreeLengths(candidate);
    if (!check.valid) {
      // Skip past colliding length if possible
      const skipVal = Math.max(1, Math.min(14, nextVal + delta));
      const candidate2 = orderItems.map((it, i) =>
        i === idx ? { ...it, lengthCubes: skipVal } : it
      ) as [LengthOrderItem, LengthOrderItem, LengthOrderItem];
      if (!validateThreeLengths(candidate2).valid) {
        playSound('nudge');
        return;
      }
      playSound('click');
      setOrderItems(candidate2);
      setDraftLens([
        String(candidate2[0].lengthCubes),
        String(candidate2[1].lengthCubes),
        String(candidate2[2].lengthCubes),
      ]);
      return;
    }
    playSound('click');
    setOrderItems(candidate);
    setDraftLens([
      String(candidate[0].lengthCubes),
      String(candidate[1].lengthCubes),
      String(candidate[2].lengthCubes),
    ]);
  };

  const handleApplyCubeCustom = () => {
    const parsed = Number.parseInt(draftCubeLen.trim(), 10);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 14) {
      playSound('nudge');
      setCustomError('Enter a whole number of cubes from 1 to 14.');
      return;
    }
    playSound('step');
    setObjectCubes(parsed);
    setPlacedCubes(parsed);
    setCustomError(null);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
    updateParams({ len: String(parsed) });
  };

  const handleToggleGuidedPick = (id: string) => {
    if (guidedDone) return;
    playSound('click');
    setGuidedOrderPicks((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
    setGuidedFeedback(null);
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    if (tab === 'order-three') {
      const fb = getLengthOrderFeedback(guidedOrderPicks, [...orderResult.expectedIds]);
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

    const fb = getCubeMeasureFeedback(guidedInput, objectCubes, alignment);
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
    guidedOrderPicks,
    orderResult.expectedIds,
    guidedInput,
    objectCubes,
    alignment,
    playSound,
  ]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    if (tab === 'order-three') {
      const next = generateG1Unit6SprintProblem('order-three');
      if (next.kind === 'order-three') {
        setOrderItems([...next.items] as [LengthOrderItem, LengthOrderItem, LengthOrderItem]);
        setOrderDirection(next.direction);
        setDraftLens([
          String(next.items[0].lengthCubes),
          String(next.items[1].lengthCubes),
          String(next.items[2].lengthCubes),
        ]);
      }
      resetGuidedState();
      return;
    }

    const next = generateG1Unit6SprintProblem('unit-cubes');
    if (next.kind === 'unit-cubes') {
      setObjectLabel(next.objectLabel);
      setObjectCubes(next.lengthCubes);
      setPlacedCubes(next.lengthCubes);
      setDraftCubeLen(String(next.lengthCubes));
      // Occasionally present a gap or overlap alignment check so Grade 1 learners spot errors
      const roll = Math.random();
      setAlignment(roll < 0.2 ? 'gap' : roll < 0.35 ? 'overlap' : 'aligned');
      updateParams({ len: String(next.lengthCubes) });
    }
    resetGuidedState();
  };

  const handleToggleSprintPick = (id: string) => {
    if (sprintSolved) return;
    playSound('click');
    setSprintOrderPicks((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
    setSprintFeedback(null);
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved) return;
    const fb =
      sprintProblem.kind === 'order-three'
        ? getLengthOrderFeedback(sprintOrderPicks, [...sprintProblem.expectedIds])
        : getCubeMeasureFeedback(sprintInput, sprintProblem.lengthCubes, sprintProblem.alignment);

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
  }, [sprintSolved, sprintProblem, sprintOrderPicks, sprintInput, playSound]);

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprint = (nextFilter: 'all' | G1Unit6Tab = sprintFilter) => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateG1Unit6SprintProblem(nextFilter, Math.random, getG1Unit6SprintKey(prev))
    );
    setSprintOrderPicks([]);
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyContext = useMemo(() => {
    const spec: WordProblemSpec =
      tab === 'order-three'
        ? {
            kind: 'g1-length-measurement',
            sub: 'order-three',
            lenA: orderItems[0].lengthCubes,
            lenB: orderItems[1].lengthCubes,
            lenC: orderItems[2].lengthCubes,
            itemLabel: orderItems.map((i) => i.label.toLowerCase()).join(', '),
          }
        : {
            kind: 'g1-length-measurement',
            sub: 'unit-cubes',
            lenA: objectCubes,
            itemLabel: objectLabel.toLowerCase(),
          };
    return buildWordProblem(spec);
  }, [tab, orderItems, objectCubes, objectLabel]);

  const activeOrderStep = orderResult.steps[demoStep] ?? orderResult.steps[0];
  const activeCubeStep = unitCubesSteps[demoStep] ?? unitCubesSteps[0];
  const cubeValidation = validateCubeMeasurement(objectCubes, placedCubes, alignment);

  const hideOrderLengths =
    (mode === 'demo' && !activeOrderStep.revealOrder) || (mode === 'guided' && !guidedDone);
  const hideCubeLength =
    (mode === 'demo' && !activeCubeStep.revealMeasurement) || (mode === 'guided' && !guidedDone);

  const dirLabel =
    orderDirection === 'shortest-to-longest' ? 'shortest to longest' : 'longest to shortest';

  const guidedPrompt =
    tab === 'order-three'
      ? `Tap the 3 objects in order from ${dirLabel}.`
      : alignment === 'aligned'
        ? `How many same-size unit cubes long is the ${objectLabel.toLowerCase()}?`
        : `Fix the cube alignment so there are no gaps or overlaps, then count the unit cubes for the ${objectLabel.toLowerCase()}.`;

  const guidedHint =
    tab === 'order-three'
      ? `Compare all three from the blue START line. Find the ${
          orderDirection === 'shortest-to-longest' ? 'shortest' : 'longest'
        } bar first, then the middle bar, then the last bar.`
      : alignment === 'aligned'
        ? 'Count each unit cube from the left edge to the right edge without skipping or double-counting.'
        : 'Tap "Line Up End-to-End" first so cubes touch edge-to-edge with zero gaps and zero overlaps!';

  return (
    <section className="@container mx-auto max-w-6xl space-y-4">
      <div className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-800">
              Grade 1 · Unit 6 · 1.MD.A.1–2
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Length Measurement
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EarlyReaderToggle
              enabled={earlyReaderMode}
              onToggle={() => {
                playSound('click');
                setEarlyReaderMode(!earlyReaderMode);
              }}
              accent="sky"
            />
            <div
              role="tablist"
              aria-label="Unit 6 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'order-three', label: 'Order 3 Objects' },
                  { id: 'unit-cubes', label: 'Measure With Cubes' },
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
                        ? 'bg-sky-700 text-white shadow-xs hover:bg-sky-800'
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
          onDownloadPdf={() => {
            void triggerDownloadPdf();
          }}
          pdfLoading={pdfLoading}
          pdfNotice={pdfNotice}
        />

        <QuickTipCard
          title="Compare & Measure Lengths Fairly"
          steps={[
            {
              label: 'Line Up the Start',
              detail: 'Put every object at the same starting line before comparing which is longer or shorter.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Compare Indirectly',
              detail: 'If A is shorter than B and B is shorter than C, then A is shorter than C.',
              roleClass: 'role-emerald',
            },
            {
              label: 'End-to-End Cubes',
              detail: 'Lay same-size unit cubes edge-to-edge from start to finish with zero gaps or overlaps.',
              roleClass: 'role-amber',
            },
          ]}
          commonMistake="Gaps between cubes make your count too small, and overlapping cubes make your count too big — cubes must touch cleanly end-to-end!"
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyContext} />
          </div>
        )}

        {/* TAB 1: ORDER THREE OBJECTS */}
        {mode !== 'sprint' && tab === 'order-three' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'shortest-to-longest', label: 'Shortest → Longest' },
                      { id: 'longest-to-shortest', label: 'Longest → Shortest' },
                    ] as const
                  ).map((dir) => (
                    <button
                      key={dir.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setOrderDirection(dir.id);
                        setDemoStep(0);
                        setSpeechStep(0);
                        resetGuidedState();
                      }}
                      aria-pressed={orderDirection === dir.id}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                        orderDirection === dir.id
                          ? 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {dir.label}
                    </button>
                  ))}
                </div>
                <SpeakButton
                  text={
                    mode === 'guided' && !guidedDone
                      ? guidedPrompt
                      : orderResult.indirectComparison
                  }
                  prominent={earlyReaderMode}
                  label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                />
              </div>

              <div className="flex justify-center">
                <OrderThreeBarsSvg
                  items={orderItems}
                  hideLengths={hideOrderLengths}
                  highlightIds={
                    mode === 'demo' && activeOrderStep.revealOrder
                      ? [orderResult.ordered[0].id, orderResult.ordered[2].id]
                      : []
                  }
                />
              </div>

              {mode === 'explore' && (
                <div className="space-y-2 rounded-2xl border border-sky-200 bg-sky-50/70 p-3">
                  <div className="text-xs font-black uppercase tracking-wide text-sky-900">
                    Ordered ({dirLabel}):{' '}
                    {orderResult.ordered
                      .map((o) => `${o.label} (${formatCubesWord(o.lengthCubes)})`)
                      .join(' · ')}
                  </div>
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-slate-900 sm:text-lg'
                        : 'text-xs font-bold text-slate-800'
                    }
                  >
                    {orderResult.indirectComparison}
                  </p>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-xs font-black uppercase tracking-wide text-slate-800">
                    3-Object Presets
                  </h2>
                  <div className="grid gap-2">
                    {ORDER_THREE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const nextItems = [...preset.items] as [
                            LengthOrderItem,
                            LengthOrderItem,
                            LengthOrderItem,
                          ];
                          setOrderItems(nextItems);
                          setOrderDirection(preset.direction);
                          setDraftLens([
                            String(nextItems[0].lengthCubes),
                            String(nextItems[1].lengthCubes),
                            String(nextItems[2].lengthCubes),
                          ]);
                        }}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-left transition hover:bg-sky-50"
                      >
                        <div className="text-xs font-black text-[var(--ink)]">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {preset.note}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Adjust Object Lengths</div>
                    {orderItems.map((item, idx) => (
                      <div key={item.id} className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-800">
                          {item.label} ({formatCubesWord(item.lengthCubes)})
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustOrderItem(idx as 0 | 1 | 2, -1)}
                            aria-label={`Shorten ${item.label}`}
                            className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustOrderItem(idx as 0 | 1 | 2, 1)}
                            aria-label={`Lengthen ${item.label}`}
                            className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-sky-400 bg-sky-50 text-sky-950 hover:bg-sky-100"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {activeOrderStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${activeOrderStep.title}. ${activeOrderStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeOrderStep.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold text-[var(--ink-muted)]'
                      }
                    >
                      {activeOrderStep.narration}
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
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-sky-700 px-2.5 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-sky-500 bg-sky-50 px-3 text-xs font-extrabold text-sky-950"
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
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Lengths (1–20)</div>
                    <div className="grid grid-cols-3 gap-2">
                      {orderItems.map((it, idx) => (
                        <label key={it.id} className="text-[11px] font-bold text-slate-700">
                          {it.label}
                          <input
                            type="text"
                            inputMode="numeric"
                            value={draftLens[idx]}
                            onChange={(e) => {
                              const next = [...draftLens] as [string, string, string];
                              next[idx] = e.target.value;
                              setDraftLens(next);
                            }}
                            className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyOrderCustom}
                      className="min-h-[44px] w-full cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800"
                    >
                      Load Objects
                    </button>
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
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Guided Length Order
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {guidedPrompt}
                    </p>

                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((slotIdx) => {
                        const pickedId = guidedOrderPicks[slotIdx];
                        const pickedItem = orderItems.find((it) => it.id === pickedId);
                        return (
                          <div
                            key={slotIdx}
                            className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border-2 px-2 py-1 text-center text-xs font-black ${
                              pickedItem
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                                : 'border-dashed border-emerald-400/80 bg-emerald-50/50 text-emerald-900'
                            }`}
                          >
                            <span className="text-[10px] uppercase opacity-75">
                              {slotIdx === 0 ? '1st' : slotIdx === 1 ? '2nd' : '3rd'}
                            </span>
                            <span>{pickedItem ? pickedItem.label : '?'}</span>
                          </div>
                        );
                      })}
                    </div>

                    {!guidedDone && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {orderItems.map((it) => {
                          const selected = guidedOrderPicks.includes(it.id);
                          return (
                            <button
                              key={it.id}
                              type="button"
                              onClick={() => handleToggleGuidedPick(it.id)}
                              aria-pressed={selected}
                              className={`min-h-[48px] flex-1 cursor-pointer rounded-xl border-2 px-2.5 text-xs font-extrabold transition ${
                                selected
                                  ? 'border-sky-700 bg-sky-700 text-white'
                                  : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-slate-900 hover:bg-sky-50'
                              }`}
                            >
                              {it.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGuidedOrderPicks([]);
                          setGuidedFeedback(null);
                        }}
                        disabled={guidedDone || guidedOrderPicks.length === 0}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-700 disabled:opacity-45"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check Order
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
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      New Objects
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
                        earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span className="flex-1">{guidedFeedback.text}</span>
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

        {/* TAB 2: MEASURE WITH UNIT CUBES */}
        {mode !== 'sprint' && tab === 'unit-cubes' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex justify-center">
                <CubeMeasureSvg
                  objectLabel={objectLabel}
                  objectCubes={objectCubes}
                  placedCubes={placedCubes}
                  alignment={alignment}
                  hideMeasurement={hideCubeLength}
                  interactive={mode === 'explore'}
                  onChangePlacedCubes={(count) => {
                    playSound('click');
                    setPlacedCubes(count);
                  }}
                  onChangeAlignment={(next) => {
                    playSound('click');
                    setAlignment(next);
                  }}
                />
              </div>

              {mode === 'explore' && (
                <div
                  className={`rounded-2xl border p-3 ${
                    cubeValidation.valid
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : 'border-rose-300 bg-rose-50/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug sm:text-lg'
                          : 'text-sm font-black'
                      } ${cubeValidation.valid ? 'text-emerald-950' : 'text-rose-950'}`}
                    >
                      {cubeValidation.valid
                        ? `${objectLabel} = ${formatCubesWord(objectCubes)} (exact end-to-end fit!)`
                        : cubeValidation.error}
                    </span>
                    <SpeakButton
                      text={
                        cubeValidation.valid
                          ? `${objectLabel} is ${formatCubesWord(objectCubes)} long.`
                          : (cubeValidation.error ?? '')
                      }
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-xs font-black uppercase tracking-wide text-slate-800">
                    Classroom Object Presets
                  </h2>
                  <div className="grid gap-2">
                    {UNIT_CUBES_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setObjectLabel(preset.objectLabel);
                          setObjectCubes(preset.lengthCubes);
                          setPlacedCubes(preset.lengthCubes);
                          setAlignment('aligned');
                          setDraftCubeLen(String(preset.lengthCubes));
                          updateParams({ len: String(preset.lengthCubes) });
                        }}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-left transition hover:bg-sky-50"
                      >
                        <div className="text-xs font-black text-[var(--ink)]">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {preset.note}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <span className="text-xs font-extrabold text-slate-800">
                      Object Size: {formatCubesWord(objectCubes)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={objectCubes <= 1}
                        onClick={() => {
                          playSound('click');
                          setObjectCubes((v) => Math.max(1, v - 1));
                        }}
                        aria-label="Shorten object by 1 cube"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 disabled:opacity-45"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={objectCubes >= 14}
                        onClick={() => {
                          playSound('click');
                          setObjectCubes((v) => Math.min(14, v + 1));
                        }}
                        aria-label="Lengthen object by 1 cube"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-sky-400 bg-sky-50 text-sky-950 disabled:opacity-45"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {activeCubeStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${activeCubeStep.title}. ${activeCubeStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeCubeStep.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold text-[var(--ink-muted)]'
                      }
                    >
                      {activeCubeStep.narration}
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
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-sky-700 px-2.5 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-sky-500 bg-sky-50 px-3 text-xs font-extrabold text-sky-950"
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
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Cube Length (1–14)</div>
                    <div className="flex items-end gap-2">
                      <label className="text-[11px] font-bold">
                        Cubes
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftCubeLen}
                          onChange={(e) => setDraftCubeLen(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleApplyCubeCustom();
                          }}
                          className="mt-1 block min-h-[44px] w-20 rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleApplyCubeCustom}
                        className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800"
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
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Guided Cube Measure
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-black text-[var(--ink)]'
                      }
                    >
                      {guidedPrompt}
                    </p>
                    {alignment !== 'aligned' && !guidedDone && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('step');
                          setAlignment('aligned');
                          setGuidedFeedback(null);
                        }}
                        className="mt-2 min-h-[48px] w-full cursor-pointer rounded-xl border-2 border-amber-500 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                      >
                        Line Up End-to-End (Fix {alignment === 'gap' ? 'Gaps' : 'Overlaps'})
                      </button>
                    )}
                    <div className="mt-2.5 flex items-center gap-2">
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
                        aria-label="Measured cubes"
                        placeholder="?"
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <span className="text-xs font-extrabold text-slate-700">cubes</span>
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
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
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {guidedShowStep ? 'Hide Step' : 'Show Step'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextGuided}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)]"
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
                        earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold'
                      } ${
                        guidedFeedback.kind === 'ok'
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <span className="flex-1">{guidedFeedback.text}</span>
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
                  { id: 'order-three', label: 'Order 3 Objects' },
                  { id: 'unit-cubes', label: 'Unit Cubes' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setSprintFilter(f.id);
                    handleNextSprint(f.id);
                  }}
                  aria-pressed={sprintFilter === f.id}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                    sprintFilter === f.id
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 rounded-2xl border border-[var(--border-warm)] bg-white p-4 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
              <div className="flex min-w-0 flex-col items-center gap-3">
                {sprintProblem.kind === 'order-three' ? (
                  <OrderThreeBarsSvg
                    items={sprintProblem.items}
                    hideLengths={!sprintSolved}
                  />
                ) : (
                  <CubeMeasureSvg
                    objectLabel={sprintProblem.objectLabel}
                    objectCubes={sprintProblem.lengthCubes}
                    placedCubes={sprintProblem.lengthCubes}
                    alignment={sprintProblem.alignment}
                    hideMeasurement={!sprintSolved}
                  />
                )}
              </div>

              <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-sm font-black text-[var(--ink)] sm:text-base'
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

                {sprintProblem.kind === 'order-three' ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((slotIdx) => {
                        const pickedId = sprintOrderPicks[slotIdx];
                        const pickedItem = sprintProblem.items.find((it) => it.id === pickedId);
                        return (
                          <div
                            key={slotIdx}
                            className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border-2 px-2 py-1 text-center text-xs font-black ${
                              pickedItem
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                                : 'border-dashed border-emerald-400/80 bg-emerald-50/50 text-emerald-900'
                            }`}
                          >
                            <span className="text-[10px] uppercase opacity-75">
                              {slotIdx === 0 ? '1st' : slotIdx === 1 ? '2nd' : '3rd'}
                            </span>
                            <span>{pickedItem ? pickedItem.label : '?'}</span>
                          </div>
                        );
                      })}
                    </div>

                    {!sprintSolved && (
                      <div className="flex flex-wrap gap-1.5">
                        {sprintProblem.items.map((it) => {
                          const selected = sprintOrderPicks.includes(it.id);
                          return (
                            <button
                              key={it.id}
                              type="button"
                              onClick={() => handleToggleSprintPick(it.id)}
                              aria-pressed={selected}
                              className={`min-h-[48px] flex-1 cursor-pointer rounded-xl border-2 px-2 text-xs font-extrabold ${
                                selected
                                  ? 'border-sky-700 bg-sky-700 text-white'
                                  : 'border-[var(--border-warm)] bg-white text-slate-900 hover:bg-sky-50'
                              }`}
                            >
                              {it.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSprintOrderPicks([]);
                          setSprintFeedback(null);
                        }}
                        disabled={sprintSolved || sprintOrderPicks.length === 0}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-700 disabled:opacity-45"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={handleSprintCheck}
                        disabled={sprintSolved}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
                  </div>
                ) : (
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
                      className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                    />
                    <span className="text-xs font-extrabold text-slate-700">cubes</span>
                    <button
                      type="button"
                      onClick={handleSprintCheck}
                      disabled={sprintSolved}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Check
                    </button>
                  </div>
                )}

                {sprintFeedback && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      earlyReaderMode ? 'text-sm font-black leading-snug sm:text-base' : 'text-xs font-bold'
                    } ${
                      sprintFeedback.kind === 'ok'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                    <span className="flex-1">{sprintFeedback.text}</span>
                    <SpeakButton
                      text={sprintFeedback.text}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleNextSprint()}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-sky-50"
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
