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
import {
  ShapePartitionSvg,
  UnscaledGraphSvg,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  GK_MEASURE_COMPARE_PRESETS,
  GK_SOLID_SHAPES,
  GK_SORT_SETS,
  buildGkCompareSteps,
  buildGkSolidShapeSteps,
  formatGkFlatFaceWord,
  generateGkUnit7SprintProblem,
  getGkSolidFaceCountFeedback,
  getGkSolidShapeSpec,
  getGkSortCountFeedback,
  getGkUnit7SprintKey,
  validateGkMeasureValues,
  type GkMeasureComparePreset,
  type GkSolidShapeId,
  type GkSortCategorySet,
  type GkUnit7SprintProblem,
  type GkUnit7Tab,
} from '../../math/gkSolidShapesMeasure.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { GkCompareVisualSvg } from './components/GkCompareVisualSvg.tsx';
import { buildGkSolidShapesMeasureWorksheet } from './worksheet.ts';

interface SolidShapesMeasureStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Flat Faces / Object 1', swatchClass: 'role-amber' },
  { label: 'Curved / Object 2', swatchClass: 'role-indigo' },
  { label: 'Answer / Count', swatchClass: 'role-emerald' },
  { label: 'Not Aligned', swatchClass: 'role-rose' },
];

function parseTab(raw?: string): GkUnit7Tab {
  return raw === 'compare-sort' ? 'compare-sort' : 'solid-shapes';
}

function parseSolidId(raw?: string): GkSolidShapeId {
  if (raw === 'sphere' || raw === 'cone' || raw === 'cylinder') return raw;
  return 'cube';
}

export function SolidShapesMeasureStudio({ params, updateParams }: SolidShapesMeasureStudioProps) {
  const [shapeId, setShapeId] = useState<GkSolidShapeId>(() => parseSolidId(params.shape));
  const [compareSubMode, setCompareSubMode] = useState<'measure' | 'sort'>('measure');
  const [measurePresetIdx, setMeasurePresetIdx] = useState<number>(0);
  const [lengthA, setLengthA] = useState<number>(7);
  const [lengthB, setLengthB] = useState<number>(4);
  const [aligned, setAligned] = useState<boolean>(true);
  const [sortSetIdx, setSortSetIdx] = useState<number>(0);
  const [sortCategories, setSortCategories] = useState<Array<{ label: string; count: number }>>(
    () => GK_SORT_SETS[0].categories.map((c) => ({ ...c }))
  );
  const [sortGraphType, setSortGraphType] = useState<'picture' | 'bar'>('picture');
  const [targetCatIdx, setTargetCatIdx] = useState<number>(0);

  const [draftLenA, setDraftLenA] = useState('7');
  const [draftLenB, setDraftLenB] = useState('4');
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);

  // Guided state
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | GkUnit7Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<GkUnit7SprintProblem>(() =>
    generateGkUnit7SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const shapeSpec = useMemo(() => getGkSolidShapeSpec(shapeId), [shapeId]);
  const baseMeasurePreset = GK_MEASURE_COMPARE_PRESETS[measurePresetIdx % GK_MEASURE_COMPARE_PRESETS.length];
  const activeMeasurePreset: GkMeasureComparePreset = useMemo(() => {
    if (baseMeasurePreset.measureKind === 'length') {
      return {
        ...baseMeasurePreset,
        valA: lengthA,
        valB: lengthB,
        summary: `Line both ends up at 0. ${baseMeasurePreset.labelA} is ${lengthA} ${baseMeasurePreset.unitLabel} and ${baseMeasurePreset.labelB} is ${lengthB} ${baseMeasurePreset.unitLabel}.`,
      };
    }
    return baseMeasurePreset;
  }, [baseMeasurePreset, lengthA, lengthB]);

  const activeSortSet: GkSortCategorySet = useMemo(
    () => ({
      id: GK_SORT_SETS[sortSetIdx % GK_SORT_SETS.length].id,
      title: GK_SORT_SETS[sortSetIdx % GK_SORT_SETS.length].title,
      categories: sortCategories,
    }),
    [sortSetIdx, sortCategories]
  );

  const solidSteps = useMemo(() => buildGkSolidShapeSteps(shapeId), [shapeId]);
  const compareSteps = useMemo(
    () => buildGkCompareSteps(activeMeasurePreset, aligned),
    [activeMeasurePreset, aligned]
  );
  const demoSteps = currentTabFromParams === 'solid-shapes' ? solidSteps : compareSteps;

  const guidedTargetCat = sortCategories[targetCatIdx % sortCategories.length];

  const guidedPromptText =
    currentTabFromParams === 'solid-shapes'
      ? `How many flat faces does a 3D ${shapeSpec.name.toLowerCase()} have?`
      : compareSubMode === 'sort'
        ? `Count the "${guidedTargetCat.label}" row on the graph. How many are in "${guidedTargetCat.label}"?`
        : activeMeasurePreset.measureKind === 'length'
          ? `How many cubes long is the ${activeMeasurePreset.labelA.toLowerCase()}?`
          : `How many ${activeMeasurePreset.unitLabel} does the ${activeMeasurePreset.labelA.toLowerCase()} show?`;

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = demoSteps[speechStep] ?? demoSteps[0];
      return s ? `${s.title}. ${s.narration}` : shapeSpec.description;
    }
    if (currentModeFromParams === 'guided') {
      return guidedFeedback?.text ?? guidedPromptText;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'solid-shapes') {
      return `${shapeSpec.name}. ${shapeSpec.description}`;
    }
    if (compareSubMode === 'sort') {
      return `${activeSortSet.title}. ${sortCategories.map((c) => `${c.label}: ${c.count}`).join(', ')}.`;
    }
    return activeMeasurePreset.summary;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    demoSteps,
    speechStep,
    shapeSpec,
    guidedFeedback,
    guidedPromptText,
    sprintFeedback,
    sprintProblem,
    compareSubMode,
    activeSortSet,
    sortCategories,
    activeMeasurePreset,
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
  } = useStudioShell<GkUnit7Tab>({
    grade: 0,
    params,
    updateParams,
    buildWorksheet: buildGkSolidShapesMeasureWorksheet,
    defaultMode: 'explore',
    defaultTab: 'solid-shapes',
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

  const handleTabChange = (nextTab: GkUnit7Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const handleSelectShape = (nextId: GkSolidShapeId) => {
    playSound('click');
    setShapeId(nextId);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
    updateParams({ shape: nextId });
  };

  const handleApplyCustomLengths = () => {
    const a = Number.parseInt(draftLenA.trim(), 10);
    const b = Number.parseInt(draftLenB.trim(), 10);
    const check = validateGkMeasureValues(a, b);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Pick lengths from 1 to 10.');
      return;
    }
    playSound('step');
    setMeasurePresetIdx(0);
    setLengthA(a);
    setLengthB(b);
    setCustomError(null);
    setDemoStep(0);
    setSpeechStep(0);
    resetGuidedState();
  };

  const handleGuidedCheck = useCallback(
    (overrideValue?: string) => {
      if (guidedDone) return;
      const val = overrideValue ?? guidedInput;

      if (tab === 'solid-shapes') {
        const fb = getGkSolidFaceCountFeedback(val, shapeSpec);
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

      if (compareSubMode === 'sort') {
        const otherCounts = sortCategories
          .filter((_, idx) => idx !== targetCatIdx % sortCategories.length)
          .map((c) => c.count);
        const fb = getGkSortCountFeedback(
          val,
          guidedTargetCat.count,
          guidedTargetCat.label,
          otherCounts
        );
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

      const trimmed = val.trim();
      if (!trimmed || !/^\d+$/.test(trimmed)) {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: 'Tap or type a whole number.' });
        return;
      }
      const guess = Number.parseInt(trimmed, 10);
      if (guess === activeMeasurePreset.valA) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({
          kind: 'ok',
          text: `Yes! ${activeMeasurePreset.labelA} is ${activeMeasurePreset.valA} ${activeMeasurePreset.unitLabel}.`,
        });
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'err',
          text: `Count carefully from 0 for ${activeMeasurePreset.labelA}.`,
        });
      }
    },
    [
      guidedDone,
      guidedInput,
      tab,
      shapeSpec,
      compareSubMode,
      sortCategories,
      targetCatIdx,
      guidedTargetCat,
      activeMeasurePreset,
      playSound,
    ]
  );

  checkGuidedRef.current = () => handleGuidedCheck();

  const handleNextGuided = () => {
    playSound('click');
    resetGuidedState();
    if (tab === 'solid-shapes') {
      const idx = GK_SOLID_SHAPES.findIndex((s) => s.id === shapeId);
      const nextShape = GK_SOLID_SHAPES[(idx + 1) % GK_SOLID_SHAPES.length];
      handleSelectShape(nextShape.id);
    } else if (compareSubMode === 'sort') {
      setTargetCatIdx((prev) => (prev + 1) % sortCategories.length);
    } else {
      const nextA = ((lengthA + 2) % 8) + 2;
      const nextB = ((lengthB + 3) % 8) + 2;
      setMeasurePresetIdx(0);
      setLengthA(nextA);
      setLengthB(nextB);
      setDraftLenA(String(nextA));
      setDraftLenB(String(nextB));
    }
  };

  const handleSprintCheck = useCallback(
    (overrideValue?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const val = overrideValue ?? sprintInput;

      if (sprintProblem.kind === 'solid-faces' && sprintProblem.shapeId) {
        const sp = getGkSolidShapeSpec(sprintProblem.shapeId);
        const fb = getGkSolidFaceCountFeedback(val, sp);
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
        return;
      }

      if (
        sprintProblem.kind === 'sort-count' &&
        sprintProblem.sortSet &&
        sprintProblem.targetCategoryIdx !== undefined
      ) {
        const cats = sprintProblem.sortSet.categories;
        const target = cats[sprintProblem.targetCategoryIdx];
        const others = cats
          .filter((_, idx) => idx !== sprintProblem.targetCategoryIdx)
          .map((c) => c.count);
        const fb = getGkSortCountFeedback(val, target.count, target.label, others);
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
        return;
      }

      const trimmed = val.trim();
      if (!trimmed || !/^\d+$/.test(trimmed)) {
        playSound('nudge');
        setSprintFeedback({ kind: 'err', text: 'Tap or type a whole number.' });
        return;
      }
      if (trimmed === sprintProblem.answer) {
        sprintCheckLockRef.current = true;
        playSound('correct');
        setSprintSolved(true);
        setSprintFeedback({ kind: 'ok', text: `Awesome! The answer is ${sprintProblem.answer}.` });
        setSprintStats((prev) => ({
          score: prev.score + 20,
          streak: prev.streak + 1,
          attempts: prev.attempts + 1,
          correct: prev.correct + 1,
          solved: prev.solved + 1,
        }));
      } else {
        playSound('nudge');
        setSprintFeedback({ kind: 'err', text: sprintProblem.hint });
        setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
      }
    },
    [sprintSolved, sprintInput, sprintProblem, playSound]
  );

  checkSprintRef.current = () => handleSprintCheck();

  const handleNextSprint = () => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateGkUnit7SprintProblem(sprintFilter, Math.random, getGkUnit7SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(
    () =>
      buildWordProblem({
        kind: 'gk-solid-shapes-measure',
        sub:
          tab === 'solid-shapes'
            ? 'solid-shape'
            : compareSubMode === 'sort'
              ? 'sort-count'
              : 'compare-measure',
        labelA:
          tab === 'solid-shapes'
            ? shapeSpec.name
            : compareSubMode === 'sort'
              ? guidedTargetCat.label
              : activeMeasurePreset.labelA,
        countA:
          tab === 'solid-shapes'
            ? shapeSpec.flatFaces
            : compareSubMode === 'sort'
              ? guidedTargetCat.count
              : activeMeasurePreset.valA,
        attribute:
          tab === 'solid-shapes'
            ? shapeSpec.rolls
              ? 'rolls'
              : 'stacks'
            : compareSubMode === 'sort'
              ? activeSortSet.title
              : activeMeasurePreset.questionWord,
      }),
    [tab, compareSubMode, shapeSpec, guidedTargetCat, activeMeasurePreset, activeSortSet.title]
  );

  const currentDemoStep = demoSteps[demoStep] ?? demoSteps[0];
  const hideVisualAnswer =
    (mode === 'demo' && !currentDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const guidedTileChoices =
    tab === 'solid-shapes' ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const sprintTileChoices =
    sprintProblem.kind === 'solid-faces'
      ? [0, 1, 2, 3, 4, 5, 6]
      : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-800">
              Kindergarten · Unit 7 · K.G.A.2–3, K.G.B.4, K.MD.A.1–2, K.MD.B.3
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Solid Shapes &amp; Comparing Size
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EarlyReaderToggle
              enabled={earlyReaderMode}
              onToggle={() => {
                playSound('click');
                setEarlyReaderMode(!earlyReaderMode);
              }}
              accent="rose"
            />
            <div
              role="tablist"
              aria-label="Unit 7 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'solid-shapes', label: 'Solid Shapes (3D)' },
                  { id: 'compare-sort', label: 'Compare & Sort' },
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
                        ? 'bg-rose-700 text-white shadow-xs hover:bg-rose-800'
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
          title="Explore 3D Solid Shapes, Compare Size & Sort Categories"
          steps={[
            {
              label: 'Flat vs. Solid (3D)',
              detail: '3D shapes pop out! Count flat faces and check if the shape rolls, slides, or stacks.',
              roleClass: 'role-amber',
            },
            {
              label: 'Line Up at 0',
              detail: 'Always line up both objects at the same 0 start line before deciding which is longer.',
              roleClass: 'role-rose',
            },
            {
              label: 'Sort & Count',
              detail: 'Group items into matching categories and count each row carefully.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="A flat circle is 2D, while a round ball is a 3D sphere with 0 flat faces! And bigger size does not always mean heavier."
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyProblem} />
          </div>
        )}

        {/* EXPLORE / DEMO / GUIDED */}
        {mode !== 'sprint' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              {tab === 'solid-shapes' ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {GK_SOLID_SHAPES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectShape(s.id)}
                          aria-pressed={shapeId === s.id}
                          className={`min-h-[56px] cursor-pointer rounded-xl border px-4 py-2 text-sm font-extrabold transition ${
                            shapeId === s.id
                              ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                              : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                          }`}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>

                    <SpeakButton
                      text={
                        hideVisualAnswer
                          ? mode === 'guided'
                            ? guidedPromptText
                            : `Look closely at the 3D ${shapeSpec.name.toLowerCase()}.`
                          : `${shapeSpec.name}. ${shapeSpec.description}`
                      }
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-4">
                    <ShapePartitionSvg
                      shape={shapeSpec.id}
                      highlightFaces={
                        mode === 'explore' || (mode === 'demo' && currentDemoStep.highlightFaces)
                      }
                      hideFraction={hideVisualAnswer}
                    />

                    {!hideVisualAnswer && (
                      <div className="w-full max-w-[260px] space-y-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                        <div className="text-xs font-black uppercase tracking-wide text-slate-700">
                          3D Shape Properties
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-xs font-extrabold">
                          <span className="rounded-lg border border-amber-400 bg-amber-50 px-2.5 py-1 text-amber-950">
                            {formatGkFlatFaceWord(shapeSpec.flatFaces)}
                          </span>
                          <span className="rounded-lg border border-indigo-400 bg-indigo-50 px-2.5 py-1 text-indigo-950">
                            {shapeSpec.curvedSurfaces} curved
                          </span>
                          <span className="rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1 text-emerald-950">
                            {shapeSpec.rolls ? 'Rolls' : 'No roll'}
                          </span>
                          <span className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-slate-800">
                            {shapeSpec.stacks ? 'Stacks' : 'No stack'}
                          </span>
                        </div>
                        <div className="text-[11px] font-bold text-slate-600">
                          Flat face lookalike: {shapeSpec.flatLookalike}
                        </div>
                        <div className="text-[11px] font-bold text-rose-900">
                          Real world: {shapeSpec.realExamples.join(', ')}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'measure', label: 'Compare Size' },
                          { id: 'sort', label: 'Sort & Count' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setCompareSubMode(item.id);
                            setDemoStep(0);
                            setSpeechStep(0);
                            resetGuidedState();
                          }}
                          aria-pressed={compareSubMode === item.id}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition ${
                            compareSubMode === item.id
                              ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                              : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}

                      {compareSubMode === 'measure' &&
                        activeMeasurePreset.measureKind === 'length' &&
                        mode !== 'guided' && (
                          <button
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setAligned((a) => !a);
                            }}
                            aria-pressed={aligned}
                            className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                              aligned
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                                : 'border-rose-400 bg-rose-50 text-rose-900'
                            }`}
                          >
                            {aligned ? 'Aligned at 0 ✓' : 'Unaligned (Not Fair!)'}
                          </button>
                        )}

                      {compareSubMode === 'sort' && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setSortGraphType((g) => (g === 'picture' ? 'bar' : 'picture'));
                          }}
                          className="min-h-[44px] cursor-pointer rounded-xl border border-indigo-400 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-950"
                        >
                          {sortGraphType === 'picture' ? 'Switch to Bar Graph' : 'Switch to Picture Graph'}
                        </button>
                      )}
                    </div>

                    <SpeakButton
                      text={
                        hideVisualAnswer
                          ? mode === 'guided'
                            ? guidedPromptText
                            : compareSubMode === 'sort'
                              ? 'Count the items in each row on the graph.'
                              : 'Compare both objects side by side.'
                          : compareSubMode === 'sort'
                            ? `${activeSortSet.title}. ${sortCategories.map((c) => `${c.label}: ${c.count}`).join(', ')}.`
                            : activeMeasurePreset.summary
                      }
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="min-w-0 overflow-x-auto px-1">
                    <div className="flex justify-start sm:justify-center">
                      {compareSubMode === 'measure' ? (
                        <GkCompareVisualSvg
                          preset={activeMeasurePreset}
                          aligned={mode === 'guided' ? true : aligned}
                          hideValues={hideVisualAnswer}
                        />
                      ) : (
                        <UnscaledGraphSvg
                          graphType={sortGraphType}
                          title={activeSortSet.title}
                          categories={sortCategories}
                          maxCount={8}
                          hideCounts={hideVisualAnswer}
                          interactive={mode === 'explore'}
                          onSetCategoryCount={(idx, nextCount) => {
                            playSound('click');
                            setSortCategories((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, count: nextCount } : c))
                            );
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {mode === 'explore' && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-3">
                      <p
                        className={
                          earlyReaderMode
                            ? 'text-base font-black leading-snug text-rose-950 sm:text-lg'
                            : 'text-xs font-bold text-[var(--ink-muted)] sm:text-sm'
                        }
                      >
                        {compareSubMode === 'sort'
                          ? `${activeSortSet.title}: ${sortCategories.map((c) => `${c.label} (${c.count})`).join(', ')}.`
                          : activeMeasurePreset.summary}
                      </p>
                    </div>
                  )}

                  {mode === 'explore' && compareSubMode === 'measure' && activeMeasurePreset.measureKind === 'length' && (
                    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-rose-200 bg-rose-50/50 p-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-amber-900">
                          {activeMeasurePreset.labelA}:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setLengthA((v) => Math.max(1, v - 1));
                          }}
                          aria-label="Shorten first object"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                          {lengthA}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setLengthA((v) => Math.min(10, v + 1));
                          }}
                          aria-label="Lengthen first object"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-indigo-900">
                          {activeMeasurePreset.labelB}:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setLengthB((v) => Math.max(1, v - 1));
                          }}
                          aria-label="Shorten second object"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950"
                        >
                          <Minus className="h-5 w-5" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                          {lengthB}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setLengthB((v) => Math.min(10, v + 1));
                          }}
                          aria-label="Lengthen second object"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-indigo-400 bg-white text-indigo-950"
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* RIGHT PANEL */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    {tab === 'solid-shapes'
                      ? 'Explore Solid Shapes'
                      : compareSubMode === 'measure'
                        ? 'Compare Presets'
                        : 'Category Sets'}
                  </h2>

                  {tab === 'solid-shapes' ? (
                    <div className="rounded-xl border border-rose-200 bg-white p-3">
                      <div className="text-sm font-black text-[var(--ink)]">{shapeSpec.name}</div>
                      <p
                        className={`mt-1 ${
                          earlyReaderMode
                            ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                            : 'text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                        }`}
                      >
                        {shapeSpec.description}
                      </p>
                    </div>
                  ) : compareSubMode === 'measure' ? (
                    <div className="grid gap-2">
                      {GK_MEASURE_COMPARE_PRESETS.map((preset, idx) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setMeasurePresetIdx(idx);
                            setLengthA(preset.valA);
                            setLengthB(preset.valB);
                            setAligned(true);
                          }}
                          className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                            measurePresetIdx === idx
                              ? 'border-rose-700 bg-rose-50 text-rose-950'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-rose-50/40'
                          }`}
                        >
                          <div className="text-sm font-black">
                            {preset.labelA} vs. {preset.labelB} ({preset.questionWord})
                          </div>
                          <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                            {preset.summary}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid gap-2">
                      {GK_SORT_SETS.map((set, idx) => (
                        <button
                          key={set.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setSortSetIdx(idx);
                            setSortCategories(set.categories.map((c) => ({ ...c })));
                            setTargetCatIdx(0);
                          }}
                          className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                            sortSetIdx === idx
                              ? 'border-rose-700 bg-rose-50 text-rose-950'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-rose-50/40'
                          }`}
                        >
                          <div className="text-sm font-black">{set.title}</div>
                          <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                            {set.categories.map((c) => `${c.label} (${c.count})`).join(' · ')}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-rose-900">
                      Step {currentDemoStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${currentDemoStep.title}. ${currentDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-rose-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">
                      {currentDemoStep.title}
                    </div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }`}
                    >
                      {currentDemoStep.narration}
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
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-rose-700 px-2.5 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-pressed={autoPlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-rose-500 bg-rose-50 px-3 text-xs font-extrabold text-rose-950"
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={resetDemo}
                      aria-label="Reset demo"
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink-muted)]"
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
                            ? 'border-rose-700 bg-rose-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>

                  {tab === 'compare-sort' && (
                    <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                      <div className="text-xs font-extrabold text-slate-800">
                        Custom Cube Lengths (1–10)
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftLenA}
                          onChange={(e) => setDraftLenA(e.target.value)}
                          aria-label="First object length"
                          className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                        />
                        <span className="text-xs font-black">vs</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={draftLenB}
                          onChange={(e) => setDraftLenB(e.target.value)}
                          aria-label="Second object length"
                          className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCustomLengths}
                          className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800"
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
                  )}
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-rose-900">
                      Guided Practice
                    </span>
                    <SpeakButton
                      text={guidedPromptText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-rose-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-sm font-bold text-[var(--ink)]'
                      }
                    >
                      {guidedPromptText}
                    </p>

                    <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                      {guidedTileChoices.map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={guidedDone}
                          onClick={() => {
                            setGuidedInput(String(n));
                            handleGuidedCheck(String(n));
                          }}
                          className="min-h-[56px] cursor-pointer rounded-xl border-2 border-rose-200 bg-rose-50/70 text-base font-black tabular-nums text-rose-950 transition hover:border-rose-500 hover:bg-rose-100 disabled:opacity-50"
                        >
                          {n}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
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
                        aria-label="Guided answer"
                        placeholder="?"
                        className="min-h-[56px] w-24 rounded-xl border-2 border-dashed border-rose-400 bg-rose-50 px-3 text-center text-lg font-black tabular-nums text-rose-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleGuidedCheck()}
                        disabled={guidedDone}
                        className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-sm font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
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
                      New Problem
                    </button>
                  </div>

                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {tab === 'solid-shapes'
                        ? shapeSpec.description
                        : compareSubMode === 'sort'
                          ? `Touch each item in the ${guidedTargetCat.label} row to count how many.`
                          : `Count from 0 to the end of ${activeMeasurePreset.labelA}.`}
                    </div>
                  )}

                  {guidedFeedback && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                        earlyReaderMode ? 'text-sm font-black' : 'text-xs font-bold'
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
                  { id: 'all', label: 'All Unit 7' },
                  { id: 'solid-shapes', label: 'Solid Shapes (3D)' },
                  { id: 'compare-sort', label: 'Compare & Sort' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateGkUnit7SprintProblem(f.id, Math.random, getGkUnit7SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
                    sprintCheckLockRef.current = false;
                    setSprintSolved(false);
                  }}
                  aria-pressed={sprintFilter === f.id}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                    sprintFilter === f.id
                      ? 'border-rose-700 bg-rose-700 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 rounded-2xl border border-[var(--border-warm)] bg-white p-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex justify-start sm:justify-center">
                  {sprintProblem.kind === 'solid-faces' && sprintProblem.shapeId ? (
                    <ShapePartitionSvg
                      shape={sprintProblem.shapeId}
                      highlightFaces={sprintSolved}
                      hideFraction={!sprintSolved}
                    />
                  ) : sprintProblem.kind === 'sort-count' && sprintProblem.sortSet ? (
                    <UnscaledGraphSvg
                      graphType="picture"
                      title={sprintProblem.sortSet.title}
                      categories={sprintProblem.sortSet.categories}
                      maxCount={8}
                      hideCounts={!sprintSolved}
                    />
                  ) : sprintProblem.measurePreset ? (
                    <GkCompareVisualSvg
                      preset={sprintProblem.measurePreset}
                      aligned={true}
                      hideValues={!sprintSolved}
                    />
                  ) : null}
                </div>
              </div>

              <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-sm font-bold text-[var(--ink)]'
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

                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                  {sprintTileChoices.map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={sprintSolved}
                      onClick={() => {
                        setSprintInput(String(n));
                        handleSprintCheck(String(n));
                      }}
                      className="min-h-[56px] cursor-pointer rounded-xl border-2 border-rose-200 bg-white text-base font-black tabular-nums text-rose-950 transition hover:border-rose-500 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {n}
                    </button>
                  ))}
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
                    className="min-h-[56px] w-24 rounded-xl border-2 border-dashed border-rose-400 bg-rose-50 px-3 text-center text-lg font-black tabular-nums text-rose-950"
                  />
                  <button
                    type="button"
                    onClick={() => handleSprintCheck()}
                    disabled={sprintSolved}
                    className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-sm font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Check
                  </button>
                </div>

                {sprintFeedback && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      earlyReaderMode ? 'text-sm font-black' : 'text-xs font-bold'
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
                  className="inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-sm font-extrabold text-[var(--ink)] hover:bg-rose-50/50"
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
