import { articlePhrase } from '../../utils/grammar.ts';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Lightbulb,
  Pause,
  Play,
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
  AnalogClockK2Svg,
  ShapePartitionSvg,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  G1_CLOCK_PRESETS,
  G1_COMPOSITE_SHAPES,
  G1_SHAPES_2D,
  G1_SHAPES_3D,
  G1_SHARES_PRESETS,
  buildG1SharesSteps,
  buildG1TimeSteps,
  formatG1AttributeWord,
  formatG1ShareWord,
  formatG1Time,
  generateG1Unit7SprintProblem,
  getG1SharesFeedback,
  getG1TimeFeedback,
  getG1Unit7SprintKey,
  parseG1TimeInput,
  validateG1Time,
  type G1CompositeShapeSpec,
  type G1Shape2DSpec,
  type G1Shape3DSpec,
  type G1Unit7SprintProblem,
  type G1Unit7Tab,
} from '../../math/g1GeometryTime.ts';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import {
  G1CompositeShapeSvg,
  G1ShapeAttributeSvg,
  type G1ShapeColorTheme,
  type G1ShapeRotation,
} from './components/G1ShapeCompositeSvg.tsx';
import { buildG1GeometryTimeWorksheet } from './worksheet.ts';

interface GeometryTimeStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Hour Hand', swatchClass: 'role-amber' },
  { label: 'Minute Hand', swatchClass: 'role-indigo' },
  { label: '2D / 3D Shape', swatchClass: 'role-emerald' },
  { label: 'Shaded Share', swatchClass: 'role-rose' },
];

function parseTab(raw?: string): G1Unit7Tab {
  return raw === 'telling-time' ? 'telling-time' : 'shapes-shares';
}

const ROTATION_OPTIONS: readonly G1ShapeRotation[] = [0, 45, 90, 180];
const COLOR_OPTIONS: ReadonlyArray<{ id: G1ShapeColorTheme; label: string }> = [
  { id: 'emerald', label: 'Green' },
  { id: 'amber', label: 'Gold' },
  { id: 'indigo', label: 'Blue' },
  { id: 'rose', label: 'Pink' },
];

export function GeometryTimeStudio({ params, updateParams }: GeometryTimeStudioProps) {
  // Tab 1: Shapes & Shares state
  const [shapeDimension, setShapeDimension] = useState<'2d' | '3d'>('2d');
  const [selected2D, setSelected2D] = useState<G1Shape2DSpec>(G1_SHAPES_2D[3]); // Trapezoid
  const [selected3D, setSelected3D] = useState<G1Shape3DSpec>(G1_SHAPES_3D[0]); // Cube
  const [rotationDeg, setRotationDeg] = useState<G1ShapeRotation>(0);
  const [colorTheme, setColorTheme] = useState<G1ShapeColorTheme>('emerald');
  const [selectedComposite, setSelectedComposite] = useState<G1CompositeShapeSpec>(
    G1_COMPOSITE_SHAPES[0]
  );
  const [compositeAssembled, setCompositeAssembled] = useState<boolean>(true);

  const [shareShape, setShareShape] = useState<'circle' | 'rectangle' | 'square'>('circle');
  const [shareParts, setShareParts] = useState<2 | 4>(2);
  const [shadedParts, setShadedParts] = useState<number>(1);

  // Tab 2: Telling Time state
  const [clockHour, setClockHour] = useState<number>(7);
  const [clockMinute, setClockMinute] = useState<0 | 30>(30);
  const [timeDraft, setTimeDraft] = useState<string>('7:30');
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState<number>(0);

  // Guided state
  const [guidedIdx, setGuidedIdx] = useState<number>(0);
  const [guidedShareKind, setGuidedShareKind] = useState<'shares' | 'attribute'>('shares');
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | G1Unit7Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G1Unit7SprintProblem>(() =>
    generateG1Unit7SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Demo derivations
  const sharesDemoSteps = useMemo(
    () => buildG1SharesSteps(shareShape, shareParts, shadedParts),
    [shareShape, shareParts, shadedParts]
  );
  const timeDemoSteps = useMemo(
    () => buildG1TimeSteps(clockHour, clockMinute),
    [clockHour, clockMinute]
  );

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoSteps = currentTabFromParams === 'telling-time' ? timeDemoSteps : sharesDemoSteps;

  const guidedSharesItem = G1_SHARES_PRESETS[guidedIdx % G1_SHARES_PRESETS.length];
  const guidedAttr2D = G1_SHAPES_2D[guidedIdx % G1_SHAPES_2D.length];
  const guidedClockItem = G1_CLOCK_PRESETS[guidedIdx % G1_CLOCK_PRESETS.length];

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = demoSteps[speechStep] ?? demoSteps[0];
      return s ? `${s.title}. ${s.narration}` : null;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'telling-time') {
        return `Read the clock for ${guidedClockItem.context}. Write the time like 3:00 or 7:30.`;
      }
      if (guidedShareKind === 'shares') {
        return `This ${guidedSharesItem.shape} is cut into ${guidedSharesItem.parts} equal shares. What are the equal shares called?`;
      }
      return `How many straight sides does ${articlePhrase(guidedAttr2D.name.toLowerCase())} have?`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'telling-time') {
      return clockMinute === 0
        ? `The clock shows ${formatG1Time(clockHour, clockMinute)}, or ${clockHour} o’clock.`
        : `The clock shows ${formatG1Time(clockHour, clockMinute)}, or half past ${clockHour}.`;
    }
    if (shapeDimension === '2d') {
      return `${selected2D.name}: ${selected2D.definingAttributes.join(', ')}. ${selected2D.nonDefiningNote}`;
    }
    return `${selected3D.name}: ${selected3D.definingAttributes.join(', ')}.`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    demoSteps,
    speechStep,
    guidedFeedback,
    guidedClockItem,
    guidedShareKind,
    guidedSharesItem,
    guidedAttr2D,
    sprintFeedback,
    sprintProblem,
    clockHour,
    clockMinute,
    shapeDimension,
    selected2D,
    selected3D,
  ]);

  const checkGuidedRef = useRef<(override?: string) => void>(() => {});
  const checkSprintRef = useRef<(override?: string) => void>(() => {});

  const keypadHandler = useMemo(() => {
    if (
      currentModeFromParams === 'guided' &&
      !guidedDone &&
      (currentTabFromParams === 'telling-time' || guidedShareKind === 'attribute')
    ) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkGuidedRef.current();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 5 ? v + key : v));
      };
    }
    if (
      currentModeFromParams === 'sprint' &&
      !sprintSolved &&
      sprintProblem.kind !== 'equal-shares'
    ) {
      return (key: KeypadKey) => {
        if (key === 'ENTER') checkSprintRef.current();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 5 ? v + key : v));
      };
    }
    return null;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    guidedDone,
    guidedShareKind,
    sprintSolved,
    sprintProblem.kind,
  ]);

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
  } = useStudioShell<G1Unit7Tab>({
    grade: 1,
    params,
    updateParams,
    buildWorksheet: buildG1GeometryTimeWorksheet,
    defaultMode: 'explore',
    defaultTab: 'shapes-shares',
    parseTab,
    demoStepCount: demoSteps.length,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  const resetGuidedState = useCallback(() => {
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
    setSprintInput('');
    setSprintFeedback(null);
    sprintCheckLockRef.current = false;
    setSprintSolved(false);
  };

  const handleTabChange = (nextTab: G1Unit7Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    setCustomError(null);
    resetGuidedState();
  };

  const handleStepClockHalfHour = (deltaMinutes: number) => {
    playSound('click');
    const totalMins = ((clockHour % 12) * 60 + clockMinute + deltaMinutes + 720) % 720;
    const nextH = Math.floor(totalMins / 60) === 0 ? 12 : Math.floor(totalMins / 60);
    const nextM: 0 | 30 = totalMins % 60 >= 30 ? 30 : 0;
    setClockHour(nextH);
    setClockMinute(nextM);
    setTimeDraft(formatG1Time(nextH, nextM));
    setCustomError(null);
    setDemoStep(0);
    setSpeechStep(0);
  };

  const handleLoadTimeCustom = () => {
    const parsed = parseG1TimeInput(timeDraft);
    if (!parsed) {
      playSound('nudge');
      setCustomError('Write a Grade 1 time like 3:00 or 7:30.');
      return;
    }
    const check = validateG1Time(parsed.hour, parsed.minute);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Use :00 or :30.');
      return;
    }
    playSound('step');
    setClockHour(parsed.hour);
    setClockMinute(parsed.minute as 0 | 30);
    setTimeDraft(formatG1Time(parsed.hour, parsed.minute as 0 | 30));
    setCustomError(null);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
  };

  const handleGuidedCheck = useCallback(
    (override?: string) => {
      if (guidedDone) return;
      const guess = override ?? guidedInput;

      if (tab === 'telling-time') {
        const fb = getG1TimeFeedback(guess, guidedClockItem.hour, guidedClockItem.minute);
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

      if (guidedShareKind === 'shares') {
        const fb = getG1SharesFeedback(guess, guidedSharesItem.parts, guidedSharesItem.shadedParts);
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

      const cleaned = guess.trim();
      if (!/^\d+$/.test(cleaned)) {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: 'Enter a whole number of straight sides.' });
        return;
      }
      const val = Number.parseInt(cleaned, 10);
      if (val === guidedAttr2D.straightSides) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({
          kind: 'ok',
          text: `Yes! ${articlePhrase(guidedAttr2D.name.toLowerCase(), true)} always has ${formatG1AttributeWord(
            guidedAttr2D.straightSides,
            'straight side'
          )}.`,
        });
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'err',
          text: `Count only the straight sides on the ${guidedAttr2D.name.toLowerCase()} (${guidedAttr2D.curvedSides > 0 ? 'curved edges do not count as straight sides' : 'trace each edge'}).`,
        });
      }
    },
    [
      guidedDone,
      guidedInput,
      tab,
      guidedClockItem,
      guidedShareKind,
      guidedSharesItem,
      guidedAttr2D,
      playSound,
    ]
  );

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    setGuidedIdx((idx) => idx + 1);
    if (tab === 'shapes-shares') {
      setGuidedShareKind((prev) => (prev === 'shares' ? 'attribute' : 'shares'));
    }
    resetGuidedState();
  };

  const handleSprintCheck = useCallback(
    (override?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const guess = override ?? sprintInput;

      let fb: { ok: boolean; kind: string; message: string };
      if (sprintProblem.kind === 'telling-time') {
        fb = getG1TimeFeedback(guess, sprintProblem.hour, sprintProblem.minute);
      } else if (sprintProblem.kind === 'equal-shares') {
        fb = getG1SharesFeedback(guess, sprintProblem.parts, sprintProblem.shadedParts);
      } else {
        const cleaned = guess.trim();
        const expected = Number.parseInt(sprintProblem.answer, 10);
        if (!/^\d+$/.test(cleaned)) {
          fb = { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
        } else if (Number.parseInt(cleaned, 10) === expected) {
          fb = {
            ok: true,
            kind: 'correct',
            message: `Correct! The answer is ${expected}.`,
          };
        } else {
          fb = {
            ok: false,
            kind: 'wrong',
            message: sprintProblem.is3D
              ? 'Count only the flat faces on the 3D shape.'
              : 'Count the defining sides or corners carefully.',
          };
        }
      }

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
    },
    [sprintSolved, sprintInput, sprintProblem, playSound]
  );

  checkSprintRef.current = handleSprintCheck;

  const handleNextSprint = (nextFilter: 'all' | G1Unit7Tab = sprintFilter) => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateG1Unit7SprintProblem(nextFilter, Math.random, getG1Unit7SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyContext = useMemo(() => {
    if (tab === 'telling-time') {
      const h = mode === 'guided' ? guidedClockItem.hour : clockHour;
      const m = mode === 'guided' ? guidedClockItem.minute : clockMinute;
      const label = mode === 'guided' ? guidedClockItem.context : 'Reading Group';
      const spec: WordProblemSpec = {
        kind: 'g1-geometry-time',
        sub: 'time',
        label,
        valueA: h,
        valueB: m,
      };
      return buildWordProblem(spec);
    }

    if (mode === 'guided' && guidedShareKind === 'attribute') {
      const spec: WordProblemSpec = {
        kind: 'g1-geometry-time',
        sub: 'shapes',
        label: guidedAttr2D.name.toLowerCase(),
        valueA: guidedAttr2D.straightSides,
        valueB: guidedAttr2D.corners,
      };
      return buildWordProblem(spec);
    }

    if (mode === 'explore' && shapeDimension === '3d') {
      const spec: WordProblemSpec = {
        kind: 'g1-geometry-time',
        sub: 'shapes',
        label: selected3D.name.toLowerCase(),
        valueA: selected3D.flatFaces,
      };
      return buildWordProblem(spec);
    }

    const activeShape = mode === 'guided' ? guidedSharesItem.shape : shareShape;
    const activeParts = mode === 'guided' ? guidedSharesItem.parts : shareParts;
    const activeShaded = mode === 'guided' ? guidedSharesItem.shadedParts : shadedParts;
    const spec: WordProblemSpec = {
      kind: 'g1-geometry-time',
      sub: 'shares',
      label: activeShape,
      valueA: activeParts,
      valueB: activeShaded,
    };
    return buildWordProblem(spec);
  }, [
    tab,
    mode,
    guidedClockItem,
    clockHour,
    clockMinute,
    guidedShareKind,
    guidedAttr2D,
    shapeDimension,
    selected3D,
    guidedSharesItem,
    shareShape,
    shareParts,
    shadedParts,
  ]);

  const activeTimeStep = timeDemoSteps[demoStep] ?? timeDemoSteps[0];
  const activeSharesStep = sharesDemoSteps[demoStep] ?? sharesDemoSteps[0];

  const guidedPrompt =
    tab === 'telling-time'
      ? `Read the clock for ${guidedClockItem.context}. Write the time (like 3:00 or 7:30).`
      : guidedShareKind === 'shares'
        ? `This ${guidedSharesItem.shape} has ${guidedSharesItem.parts} equal shares. What are the equal shares called?`
        : `How many straight sides does this ${guidedAttr2D.name.toLowerCase()} have?`;

  const guidedHint =
    tab === 'telling-time'
      ? guidedClockItem.minute === 0
        ? 'The long minute hand points to 12 (:00). Read the number the short hour hand points to.'
        : 'The long minute hand points to 6 (:30). The short hour hand is halfway between two numbers — pick the hour it just passed!'
      : guidedShareKind === 'shares'
        ? 'Count how many equal shares make the whole shape to name them.'
        : 'Count only the flat straight edges (turning or recoloring a shape never changes its straight sides).';

  const sprint2DSpec =
    sprintProblem.kind === 'shape-attribute' && !sprintProblem.is3D
      ? G1_SHAPES_2D.find((s) => s.id === sprintProblem.shapeId) ?? G1_SHAPES_2D[0]
      : null;

  return (
    <section className="@container mx-auto max-w-6xl space-y-4">
      <div className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-800">
              Grade 1 · Unit 7 · 1.G.A.1–3, 1.MD.B.3
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Shapes &amp; Telling Time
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
              aria-label="Unit 7 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'shapes-shares', label: 'Shapes & Equal Shares' },
                  { id: 'telling-time', label: 'Time (Hour & Half-Hour)' },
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
          title="Shape Attributes, Equal Shares & Half-Hour Clocks"
          steps={[
            {
              label: 'Defining Attributes',
              detail: 'Count straight sides, corners, and flat faces — color, size, and turning never change a shape.',
              roleClass: 'role-emerald',
            },
            {
              label: 'Halves & Fourths',
              detail: '2 equal shares are halves and 4 equal shares are fourths (quarters); more equal shares make smaller pieces.',
              roleClass: 'role-rose',
            },
            {
              label: 'Hour & Half-Hour',
              detail: 'Long hand at 12 means :00; long hand at 6 means :30 and the short hand sits halfway past the hour.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="At half past (like 7:30), the short hour hand is halfway between 7 and 8 — it has NOT reached 8 yet, so it is 7:30, not 8:30!"
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyContext} />
          </div>
        )}

        {/* TAB 1: SHAPES & EQUAL SHARES */}
        {mode !== 'sprint' && tab === 'shapes-shares' && (
          <div className="space-y-4">
            {mode === 'explore' && (
              <div className="grid gap-4 @min-[900px]:grid-cols-2">
                {/* 2D & 3D Attributes Card */}
                <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: '2d', label: '2D Flat Shapes' },
                          { id: '3d', label: '3D Solid Shapes' },
                        ] as const
                      ).map((dim) => (
                        <button
                          key={dim.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setShapeDimension(dim.id);
                          }}
                          aria-pressed={shapeDimension === dim.id}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                            shapeDimension === dim.id
                              ? 'border-sky-700 bg-sky-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                          }`}
                        >
                          {dim.label}
                        </button>
                      ))}
                    </div>
                    <SpeakButton
                      text={
                        shapeDimension === '2d'
                          ? `${selected2D.name}: ${selected2D.definingAttributes.join(', ')}.`
                          : `${selected3D.name}: ${selected3D.definingAttributes.join(', ')}.`
                      }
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
                    {shapeDimension === '2d'
                      ? `${selected2D.name}: ${selected2D.definingAttributes.join(', ')}.`
                      : `${selected3D.name}: ${selected3D.definingAttributes.join(', ')}.`}
                  </p>

                  {shapeDimension === '2d' ? (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {G1_SHAPES_2D.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setSelected2D(s);
                            }}
                            aria-pressed={selected2D.id === s.id}
                            className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                              selected2D.id === s.id
                                ? 'border-sky-700 bg-sky-700 text-white'
                                : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                            }`}
                          >
                            {s.name}
                          </button>
                        ))}
                      </div>

                      <div className="flex justify-center">
                        <G1ShapeAttributeSvg
                          shape={selected2D}
                          rotationDeg={rotationDeg}
                          colorTheme={colorTheme}
                        />
                      </div>

                      <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                        <div className="text-[11px] font-black uppercase tracking-wide text-slate-700">
                          Test Non-Defining Changes (Turn &amp; Color)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ROTATION_OPTIONS.map((deg) => (
                            <button
                              key={deg}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setRotationDeg(deg);
                              }}
                              aria-pressed={rotationDeg === deg}
                              className={`inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-extrabold ${
                                rotationDeg === deg
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : 'border-[var(--border-warm)] bg-slate-50 text-slate-800'
                              }`}
                            >
                              {deg}°
                            </button>
                          ))}
                          {COLOR_OPTIONS.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setColorTheme(c.id);
                              }}
                              aria-pressed={colorTheme === c.id}
                              className={`inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-extrabold ${
                                colorTheme === c.id
                                  ? 'border-sky-700 bg-sky-700 text-white'
                                  : 'border-[var(--border-warm)] bg-slate-50 text-slate-800'
                              }`}
                            >
                              {c.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {G1_SHAPES_3D.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setSelected3D(s);
                            }}
                            aria-pressed={selected3D.id === s.id}
                            className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                              selected3D.id === s.id
                                ? 'border-sky-700 bg-sky-700 text-white'
                                : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                            }`}
                          >
                            {s.name}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-center">
                        <ShapePartitionSvg shape={selected3D.id} highlightFaces />
                      </div>
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {selected3D.definingAttributes.map((attr) => (
                          <span
                            key={attr}
                            className="rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800"
                          >
                            {attr}
                          </span>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Composite Shapes + Equal Shares Card */}
                <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5 sm:p-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wide text-slate-800">
                        Compose Shapes (1.G.A.2)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setCompositeAssembled((prev) => !prev);
                        }}
                        aria-pressed={compositeAssembled}
                        className="min-h-[48px] cursor-pointer rounded-xl border border-indigo-500 bg-indigo-50 px-3 text-xs font-extrabold text-indigo-950 hover:bg-indigo-100"
                      >
                        {compositeAssembled ? 'Separate Pieces' : 'Combine Pieces'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {G1_COMPOSITE_SHAPES.map((comp) => (
                        <button
                          key={comp.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setSelectedComposite(comp);
                          }}
                          aria-pressed={selectedComposite.id === comp.id}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-2.5 text-xs font-extrabold ${
                            selectedComposite.id === comp.id
                              ? 'border-sky-700 bg-sky-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                          }`}
                        >
                          {comp.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-center">
                      <G1CompositeShapeSvg
                        composite={selectedComposite}
                        assembled={compositeAssembled}
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-[var(--border-warm)] pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wide text-slate-800">
                        Equal Shares: Halves &amp; Fourths (1.G.A.3)
                      </span>
                      <SpeakButton
                        text={`${formatG1ShareWord(
                          shadedParts,
                          shareParts === 2 ? 'half' : 'fourth'
                        )} of the ${shareShape} is shaded.`}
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
                      {`${formatG1ShareWord(
                        shadedParts,
                        shareParts === 2 ? 'half' : 'fourth'
                      )} of the ${shareShape} is shaded.`}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(['circle', 'rectangle', 'square'] as const).map((sh) => (
                        <button
                          key={sh}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setShareShape(sh);
                          }}
                          aria-pressed={shareShape === sh}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold capitalize ${
                            shareShape === sh
                              ? 'border-sky-700 bg-sky-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-sky-50'
                          }`}
                        >
                          {sh}
                        </button>
                      ))}
                      {([2, 4] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setShareParts(p);
                            setShadedParts((prev) => Math.min(p, Math.max(1, prev)));
                          }}
                          aria-pressed={shareParts === p}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                            shareParts === p
                              ? 'border-rose-600 bg-rose-600 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-rose-50'
                          }`}
                        >
                          {p === 2 ? 'Halves (2)' : 'Fourths / Quarters (4)'}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-center">
                      <ShapePartitionSvg
                        shape={shareShape}
                        parts={shareParts}
                        shadedParts={shadedParts}
                        interactive
                        onTogglePart={(idx) => {
                          playSound('click');
                          setShadedParts(idx + 1 === shadedParts ? idx : idx + 1);
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {mode === 'demo' && (
              <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {G1_SHARES_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setShareShape(preset.shape);
                          setShareParts(preset.parts);
                          setShadedParts(preset.shadedParts);
                          setDemoStep(0);
                          setSpeechStep(0);
                          setAutoPlay(false);
                        }}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 text-xs font-extrabold text-slate-800 hover:bg-sky-50"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <ShapePartitionSvg
                    shape={shareShape}
                    parts={shareParts}
                    shadedParts={shadedParts}
                    hideFraction={!activeSharesStep.revealFraction}
                  />
                </div>

                <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {activeSharesStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${activeSharesStep.title}. ${activeSharesStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">
                      {activeSharesStep.title}
                    </div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold text-[var(--ink-muted)]'
                      }
                    >
                      {activeSharesStep.narration}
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
                </div>
              </div>
            )}

            {mode === 'guided' && (
              <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'shares', label: 'Equal Shares' },
                        { id: 'attribute', label: 'Shape Attributes' },
                      ] as const
                    ).map((gk) => (
                      <button
                        key={gk.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGuidedShareKind(gk.id);
                          resetGuidedState();
                        }}
                        aria-pressed={guidedShareKind === gk.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                          guidedShareKind === gk.id
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-slate-800'
                        }`}
                      >
                        {gk.label}
                      </button>
                    ))}
                  </div>

                  {guidedShareKind === 'shares' ? (
                    <ShapePartitionSvg
                      shape={guidedSharesItem.shape}
                      parts={guidedSharesItem.parts}
                      shadedParts={guidedSharesItem.shadedParts}
                      hideFraction={!guidedDone}
                    />
                  ) : (
                    <G1ShapeAttributeSvg
                      shape={guidedAttr2D}
                      rotationDeg={45}
                      hideAttributes={!guidedDone}
                    />
                  )}
                </div>

                <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Guided Practice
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

                    {guidedShareKind === 'shares' && !guidedDone && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {(['halves', 'fourths', 'quarters'] as const).map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => handleGuidedCheck(choice)}
                            className="min-h-[48px] flex-1 cursor-pointer rounded-xl border-2 border-sky-600 bg-white px-3 text-sm font-extrabold capitalize text-sky-950 hover:bg-sky-50"
                          >
                            {choice}
                          </button>
                        ))}
                      </div>
                    )}

                    {guidedShareKind === 'attribute' && (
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
                          aria-label="Number of straight sides"
                          placeholder="?"
                          className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                        />
                        <button
                          type="button"
                          onClick={() => handleGuidedCheck()}
                          disabled={guidedDone}
                          className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Check
                        </button>
                      </div>
                    )}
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
                      New Shape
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
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TELLING TIME (HOUR & HALF-HOUR) */}
        {mode !== 'sprint' && tab === 'telling-time' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex min-w-0 flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
              <AnalogClockK2Svg
                hour={mode === 'guided' ? guidedClockItem.hour : clockHour}
                minute={mode === 'guided' ? guidedClockItem.minute : clockMinute}
                precision="half-hour"
                hideDigital={
                  (mode === 'demo' && !activeTimeStep.revealDigital) ||
                  (mode === 'guided' && !guidedDone)
                }
                interactive={mode === 'explore'}
                onStepMinutes={handleStepClockHalfHour}
              />

              {mode === 'explore' && (
                <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-2.5">
                  <span
                    className={
                      earlyReaderMode
                        ? 'tabular-nums text-base font-black leading-snug text-sky-950 sm:text-lg'
                        : 'tabular-nums text-sm font-black text-sky-950'
                    }
                  >
                    {formatG1Time(clockHour, clockMinute)} ·{' '}
                    {clockMinute === 0 ? `${clockHour} o’clock` : `Half past ${clockHour}`}
                  </span>
                  <SpeakButton
                    text={speechText ?? ''}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-xs font-black uppercase tracking-wide text-slate-800">
                    Hour &amp; Half-Hour Presets
                  </h2>
                  <div className="grid gap-2">
                    {G1_CLOCK_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setClockHour(preset.hour);
                          setClockMinute(preset.minute);
                          setTimeDraft(formatG1Time(preset.hour, preset.minute));
                          setCustomError(null);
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
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {activeTimeStep.stepNumber} of {demoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${activeTimeStep.title}. ${activeTimeStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{activeTimeStep.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold text-[var(--ink-muted)]'
                      }
                    >
                      {activeTimeStep.narration}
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
                    <div className="text-xs font-extrabold text-slate-800">
                      Set Custom Time (:00 or :30)
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label="Custom clock time"
                        value={timeDraft}
                        onChange={(e) => setTimeDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleLoadTimeCustom();
                        }}
                        className="min-h-[44px] w-24 rounded-xl border border-slate-300 px-2 text-center text-sm font-black tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={handleLoadTimeCustom}
                        className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800"
                      >
                        Load Clock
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
                      Guided Clock Reading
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
                        aria-label="Clock time"
                        placeholder="?:??"
                        className="min-h-[44px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleGuidedCheck()}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>
                    {!guidedDone && (
                      <div className="mt-2 flex gap-1.5">
                        {([':00', ':30'] as const).map((suffix) => (
                          <button
                            key={suffix}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setGuidedInput((prev) => {
                                const hourPart = prev.replace(/[^0-9]/g, '').slice(0, 2);
                                return hourPart ? `${hourPart}${suffix}` : suffix;
                              });
                              guidedInputRef.current?.focus();
                            }}
                            className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-indigo-300 bg-indigo-50 text-xs font-black text-indigo-950 hover:bg-indigo-100"
                          >
                            Add {suffix}
                          </button>
                        ))}
                      </div>
                    )}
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
                      New Clock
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
                  { id: 'shapes-shares', label: 'Shapes & Shares' },
                  { id: 'telling-time', label: 'Telling Time' },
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
              <div className="flex min-w-0 flex-col items-center justify-center gap-3">
                {sprintProblem.kind === 'telling-time' && (
                  <AnalogClockK2Svg
                    hour={sprintProblem.hour}
                    minute={sprintProblem.minute}
                    precision="half-hour"
                    hideDigital={!sprintSolved}
                  />
                )}
                {sprintProblem.kind === 'equal-shares' && (
                  <ShapePartitionSvg
                    shape={sprintProblem.shape}
                    parts={sprintProblem.parts}
                    shadedParts={sprintProblem.shadedParts}
                    hideFraction={!sprintSolved}
                  />
                )}
                {sprintProblem.kind === 'shape-attribute' &&
                  (sprintProblem.is3D ? (
                    <ShapePartitionSvg
                      shape={sprintProblem.shapeId as G1Shape3DSpec['id']}
                      highlightFaces
                      hideFraction={!sprintSolved}
                    />
                  ) : (
                    sprint2DSpec && (
                      <G1ShapeAttributeSvg
                        shape={sprint2DSpec}
                        hideAttributes={!sprintSolved}
                      />
                    )
                  ))}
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

                {sprintProblem.kind === 'equal-shares' ? (
                  !sprintSolved && (
                    <div className="flex flex-wrap gap-2">
                      {(['halves', 'fourths', 'quarters'] as const).map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          onClick={() => handleSprintCheck(choice)}
                          className="min-h-[48px] flex-1 cursor-pointer rounded-xl border-2 border-sky-600 bg-white px-3 text-sm font-extrabold capitalize text-sky-950 hover:bg-sky-50"
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="space-y-2">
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
                        placeholder={sprintProblem.kind === 'telling-time' ? '?:??' : '?'}
                        className="min-h-[44px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleSprintCheck()}
                        disabled={sprintSolved}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check
                      </button>
                    </div>

                    {sprintProblem.kind === 'telling-time' && !sprintSolved && (
                      <div className="flex gap-1.5">
                        {([':00', ':30'] as const).map((suffix) => (
                          <button
                            key={suffix}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setSprintInput((prev) => {
                                const hourPart = prev.replace(/[^0-9]/g, '').slice(0, 2);
                                return hourPart ? `${hourPart}${suffix}` : suffix;
                              });
                              sprintInputRef.current?.focus();
                            }}
                            className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-indigo-300 bg-indigo-50 text-xs font-black text-indigo-950 hover:bg-indigo-100"
                          >
                            Add {suffix}
                          </button>
                        ))}
                      </div>
                    )}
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
