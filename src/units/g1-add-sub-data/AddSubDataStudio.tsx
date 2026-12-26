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
  NumberBondSvg,
  TenFrameSvg,
  UnscaledGraphSvg,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  G1_DATA_DATASETS,
  WITHIN_10_PRESETS,
  buildG1DataQuestion,
  formatG1ItemWord,
  generateG1Unit1SprintProblem,
  getG1DataFeedback,
  getG1Unit1SprintKey,
  getWithin10Feedback,
  solveWithin10,
  validateWithin10,
  type G1DataQuestionKind,
  type G1Unit1SprintProblem,
  type G1Unit1Tab,
  type Within10Op,
} from '../../math/g1AddSubData.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { TallyChartSvg } from './components/TallyChartSvg.tsx';
import { buildG1AddSubDataWorksheet } from './worksheet.ts';

interface AddSubDataStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'First Part', swatchClass: 'role-amber' },
  { label: 'Second Part', swatchClass: 'role-rose' },
  { label: 'Total / Whole', swatchClass: 'role-emerald' },
  { label: 'Strategy Cue', swatchClass: 'role-indigo' },
];

const DATA_QUESTION_KINDS: ReadonlyArray<{ id: G1DataQuestionKind; label: string }> = [
  { id: 'total-two', label: 'Combine 2' },
  { id: 'total-all', label: 'All 3 Total' },
  { id: 'how-many-more', label: 'How Many More' },
  { id: 'how-many-fewer', label: 'How Many Fewer' },
  { id: 'most', label: 'Most' },
  { id: 'fewest', label: 'Fewest' },
];

function parseTab(raw?: string): G1Unit1Tab {
  return raw === 'data-charts' ? 'data-charts' : 'within-10';
}

function parseOp(raw?: string): Within10Op {
  return raw === 'sub' ? 'sub' : 'add';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function AddSubDataStudio({ params, updateParams }: AddSubDataStudioProps) {
  const [op, setOp] = useState<Within10Op>(() => parseOp(params.op));
  const [a, setA] = useState<number>(() => parseBoundedInt(params.a, 6, 0, 10));
  const [b, setB] = useState<number>(() => parseBoundedInt(params.b, 4, 0, 10));

  const [draftA, setDraftA] = useState(() => String(parseBoundedInt(params.a, 6, 0, 10)));
  const [draftB, setDraftB] = useState(() => String(parseBoundedInt(params.b, 4, 0, 10)));
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);

  // Data tab state
  const [datasetIdx, setDatasetIdx] = useState(0);
  const [chartView, setChartView] = useState<'tally' | 'graph'>('tally');
  const [editableCounts, setEditableCounts] = useState<number[]>(() =>
    G1_DATA_DATASETS[0].categories.map((c) => c.count)
  );
  const [dataKind, setDataKind] = useState<G1DataQuestionKind>('how-many-more');
  const [catAIdx, setCatAIdx] = useState(0);
  const [catBIdx, setCatBIdx] = useState(1);

  // Guided state
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | G1Unit1Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G1Unit1SprintProblem>(() =>
    generateG1Unit1SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const within10Sol = useMemo(() => {
    const check = validateWithin10(op, a, b);
    if (check.valid) return solveWithin10(op, a, b);
    return solveWithin10('add', 6, 4);
  }, [op, a, b]);

  const activeDataset = useMemo(() => {
    const base = G1_DATA_DATASETS[datasetIdx] ?? G1_DATA_DATASETS[0];
    return {
      ...base,
      categories: [
        { label: base.categories[0].label, count: editableCounts[0] ?? base.categories[0].count },
        { label: base.categories[1].label, count: editableCounts[1] ?? base.categories[1].count },
        { label: base.categories[2].label, count: editableCounts[2] ?? base.categories[2].count },
      ] as typeof base.categories,
    };
  }, [datasetIdx, editableCounts]);

  const activeDataQuestion = useMemo(
    () =>
      buildG1DataQuestion(
        activeDataset,
        dataKind,
        catAIdx,
        catBIdx,
        chartView === 'tally' ? 'tally' : activeDataset.graphType
      ),
    [activeDataset, dataKind, catAIdx, catBIdx, chartView]
  );

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoStepCount =
    currentTabFromParams === 'data-charts'
      ? activeDataQuestion.steps.length
      : within10Sol.steps.length;

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      if (currentTabFromParams === 'data-charts') {
        const s = activeDataQuestion.steps[speechStep] ?? activeDataQuestion.steps[0];
        return s ? `${s.title}. ${s.narration}` : activeDataQuestion.prompt;
      }
      const s = within10Sol.steps[speechStep] ?? within10Sol.steps[0];
      return s ? `${s.title}. ${s.narration}` : within10Sol.equationText;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'data-charts') return activeDataQuestion.prompt;
      return `Solve ${within10Sol.questionEquationText}. ${within10Sol.guidedHint}`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'data-charts') {
      return activeDataQuestion.prompt;
    }
    return `${within10Sol.equationText}. ${within10Sol.strategyLabel}.`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    activeDataQuestion,
    within10Sol,
    speechStep,
    guidedFeedback,
    sprintFeedback,
    sprintProblem,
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
  } = useStudioShell<G1Unit1Tab>({
    grade: 1,
    params,
    updateParams,
    buildWorksheet: buildG1AddSubDataWorksheet,
    defaultMode: 'explore',
    defaultTab: 'within-10',
    parseTab,
    demoStepCount,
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

  const handleTabChange = (nextTab: G1Unit1Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const applyWithin10Values = useCallback(
    (nextOp: Within10Op, nextA: number, nextB: number) => {
      const check = validateWithin10(nextOp, nextA, nextB);
      if (!check.valid) return false;
      setOp(nextOp);
      setA(nextA);
      setB(nextB);
      setDraftA(String(nextA));
      setDraftB(String(nextB));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({ op: nextOp, a: String(nextA), b: String(nextB) });
      return true;
    },
    [resetGuidedState, setAutoPlay, setDemoStep, updateParams]
  );

  const handleOpChange = (nextOp: Within10Op) => {
    playSound('click');
    if (nextOp === 'add') applyWithin10Values('add', 6, 4);
    else applyWithin10Values('sub', 10, 3);
  };

  const handleToggleTenFrameSlot = (slotIdx: number) => {
    if (mode !== 'explore' || tab !== 'within-10') return;
    playSound('click');
    const targetCount = slotIdx + 1;
    if (op === 'add') {
      if (targetCount <= a) {
        const nextA = Math.max(0, targetCount - 1);
        applyWithin10Values('add', nextA, Math.min(b, 10 - nextA));
      } else {
        const nextB = Math.min(10 - a, targetCount - a);
        applyWithin10Values('add', a, nextB === b ? Math.max(0, b - 1) : nextB);
      }
    } else {
      const nextA = Math.max(b, targetCount);
      applyWithin10Values('sub', nextA, b);
    }
  };

  const handleSelectDataset = (idx: number) => {
    playSound('click');
    const ds = G1_DATA_DATASETS[idx] ?? G1_DATA_DATASETS[0];
    setDatasetIdx(idx);
    setEditableCounts(ds.categories.map((c) => c.count));
    setCatAIdx(0);
    setCatBIdx(1);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const handleApplyCustomDemo = () => {
    const numA = Number.parseInt(draftA.trim(), 10);
    const numB = Number.parseInt(draftB.trim(), 10);
    const check = validateWithin10(op, numA, numB);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your numbers.');
      return;
    }
    playSound('step');
    applyWithin10Values(op, numA, numB);
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    if (tab === 'data-charts') {
      const fb = getG1DataFeedback(guidedInput, activeDataQuestion);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: `${fb.message} Answer: ${activeDataQuestion.answer}.` });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    const fb = getWithin10Feedback(guidedInput, within10Sol);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  }, [guidedDone, tab, guidedInput, activeDataQuestion, within10Sol, playSound]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    if (tab === 'data-charts') {
      const nextDs = (datasetIdx + 1) % G1_DATA_DATASETS.length;
      const nextKindIdx =
        (DATA_QUESTION_KINDS.findIndex((k) => k.id === dataKind) + 1) % DATA_QUESTION_KINDS.length;
      handleSelectDataset(nextDs);
      setDataKind(DATA_QUESTION_KINDS[nextKindIdx].id);
      return;
    }
    const next = generateG1Unit1SprintProblem('within-10');
    if (next.kind === 'within-10') {
      applyWithin10Values(next.solution.op, next.solution.a, next.solution.b);
    }
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved) return;
    const fb =
      sprintProblem.kind === 'within-10'
        ? getWithin10Feedback(sprintInput, sprintProblem.solution)
        : getG1DataFeedback(sprintInput, sprintProblem.question);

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
      generateG1Unit1SprintProblem(sprintFilter, Math.random, getG1Unit1SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(() => {
    if (tab === 'data-charts') {
      const catB =
        activeDataQuestion.catB ??
        activeDataset.categories.find((c) => c.label !== activeDataQuestion.catA.label) ??
        activeDataset.categories[1];
      return buildWordProblem({
        kind: 'g1-add-sub-data',
        sub: 'data',
        title: activeDataset.title,
        catA: activeDataQuestion.catA.label,
        countA: activeDataQuestion.catA.count,
        catB: catB.label,
        countB: catB.count,
      });
    }
    return buildWordProblem({
      kind: 'g1-add-sub-data',
      sub: 'within-10',
      op,
      a,
      b,
    });
  }, [tab, activeDataQuestion, activeDataset, op, a, b]);

  const currentWithin10Demo = within10Sol.steps[demoStep] ?? within10Sol.steps[0];
  const currentDataDemo = activeDataQuestion.steps[demoStep] ?? activeDataQuestion.steps[0];

  const hideWithin10Answer =
    (mode === 'demo' && !currentWithin10Demo.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const tenFrameCounts = (() => {
    if (mode === 'demo') {
      if (!currentWithin10Demo.revealPartA) return { countA: 0, countB: 0 };
      if (within10Sol.op === 'sub') {
        if (!currentWithin10Demo.revealPartB) return { countA: within10Sol.a, countB: 0 };
        if (!currentWithin10Demo.revealAnswer) return { countA: within10Sol.answer, countB: within10Sol.b };
        return { countA: within10Sol.answer, countB: 0 };
      }
      if (!currentWithin10Demo.revealPartB) return { countA: within10Sol.a, countB: 0 };
      return { countA: within10Sol.tenFrameA, countB: within10Sol.tenFrameB };
    }
    if (mode === 'guided' && !guidedDone && within10Sol.op === 'sub') {
      return { countA: within10Sol.a, countB: 0 };
    }
    if (mode === 'guided' && guidedDone && within10Sol.op === 'sub') {
      return { countA: within10Sol.answer, countB: 0 };
    }
    return { countA: within10Sol.tenFrameA, countB: within10Sol.tenFrameB };
  })();

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-800">
              Grade 1 · Unit 1 · 1.OA.C.5–6, 1.MD.C.4
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Add, Subtract &amp; Organize Data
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
              aria-label="Unit 1 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'within-10', label: 'Within 10' },
                  { id: 'data-charts', label: 'Tally & Data Charts' },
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
          onDownloadPdf={triggerDownloadPdf}
          pdfLoading={pdfLoading}
          pdfNotice={pdfNotice}
        />

        <QuickTipCard
          title="Count On, Make 10 & Read Tallies"
          steps={[
            {
              label: 'Use the 10-Frame',
              detail: 'Fill the top row of 5 first, then count on to find totals up to 10.',
              roleClass: 'role-amber',
            },
            {
              label: 'Take Away Cleanly',
              detail: 'Start with the whole in the 10-frame and cross out the part taken away.',
              roleClass: 'role-rose',
            },
            {
              label: 'Group Tallies by 5',
              detail: 'A bundle with a slash equals 5. Count 5s first, then count extra marks.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake='When asked "How many more?", compare the two categories by subtracting instead of adding both counts together.'
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyProblem} />
          </div>
        )}

        {/* TAB 1: WITHIN 10 */}
        {mode !== 'sprint' && tab === 'within-10' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'add', label: 'Add (+)' },
                      { id: 'sub', label: 'Subtract (−)' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpChange(item.id)}
                      aria-pressed={op === item.id}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        op === item.id
                          ? 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-black tabular-nums text-slate-900">
                  {hideWithin10Answer ? within10Sol.questionEquationText : within10Sol.equationText}
                </span>
              </div>

              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex flex-wrap items-start justify-start gap-4 sm:justify-center">
                  <TenFrameSvg
                    variant="10-frame"
                    countA={tenFrameCounts.countA}
                    countB={tenFrameCounts.countB}
                    hideCount={hideWithin10Answer}
                    interactive={mode === 'explore'}
                    onToggleSlot={handleToggleTenFrameSlot}
                  />
                  <NumberBondSvg
                    whole={hideWithin10Answer && op === 'add' ? null : op === 'add' ? within10Sol.answer : within10Sol.a}
                    partA={
                      hideWithin10Answer && op === 'sub'
                        ? null
                        : op === 'add'
                          ? within10Sol.a
                          : within10Sol.answer
                    }
                    partB={within10Sol.b}
                    unknownSlot={hideWithin10Answer ? (op === 'add' ? 'whole' : 'partA') : null}
                  />
                </div>
              </div>

              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-base font-black tabular-nums text-sky-950">
                      {within10Sol.equationText} ·{' '}
                      <span className="text-indigo-800">{within10Sol.strategyLabel}</span>
                    </div>
                    <SpeakButton
                      text={within10Sol.steps[2].narration}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-xs font-bold text-[var(--ink-muted)] sm:text-sm'
                    }
                  >
                    {within10Sol.steps[2].narration}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-900">
                        {op === 'sub' ? 'Whole:' : 'First:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyWithin10Values(op, Math.max(op === 'sub' ? b : 0, a - 1), b);
                        }}
                        aria-label="Decrease first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                        {a}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxA = op === 'add' ? 10 - b : 10;
                          applyWithin10Values(op, Math.min(maxA, a + 1), b);
                        }}
                        aria-label="Increase first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-rose-900">
                        {op === 'sub' ? 'Take:' : 'Second:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyWithin10Values(op, a, Math.max(0, b - 1));
                        }}
                        aria-label="Decrease second number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-white text-rose-950 hover:bg-rose-50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-base font-black tabular-nums">
                        {b}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxB = op === 'add' ? 10 - a : a;
                          applyWithin10Values(op, a, Math.min(maxB, b + 1));
                        }}
                        aria-label="Increase second number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-rose-400 bg-white text-rose-950 hover:bg-rose-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Within 10 Presets
                  </h2>
                  <div className="grid gap-2">
                    {WITHIN_10_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyWithin10Values(preset.op, preset.a, preset.b);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          op === preset.op && a === preset.a && b === preset.b
                            ? 'border-sky-600 bg-sky-50 text-sky-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-sky-50/40'
                        }`}
                      >
                        <div className="text-xs font-black">{preset.label}</div>
                        <div className="text-[11px] font-medium text-[var(--ink-muted)]">{preset.note}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {currentWithin10Demo.stepNumber} of {within10Sol.steps.length}
                    </span>
                    <SpeakButton
                      text={`${currentWithin10Demo.title}. ${currentWithin10Demo.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentWithin10Demo.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }
                    >
                      {currentWithin10Demo.narration}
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
                      disabled={demoStep >= within10Sol.steps.length - 1}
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
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Numbers (0–10)</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftA}
                        onChange={(e) => setDraftA(e.target.value)}
                        aria-label="First number"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <span className="text-sm font-black">{op === 'sub' ? '−' : '+'}</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftB}
                        onChange={(e) => setDraftB(e.target.value)}
                        aria-label="Second number"
                        className="min-h-[44px] w-16 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCustomDemo}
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
                      Guided Practice
                    </span>
                    <SpeakButton
                      text={`Solve ${within10Sol.questionEquationText}`}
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
                      {earlyReaderMode
                        ? `Find the answer: ${within10Sol.questionEquationText}`
                        : `Solve: ${within10Sol.questionEquationText}`}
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
                        aria-label="Guided answer"
                        placeholder="?"
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-sky-400/80 bg-sky-50 px-3 text-center text-base font-black tabular-nums text-sky-950"
                      />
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
                      New Problem
                    </button>
                  </div>

                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {within10Sol.guidedHint}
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

        {/* TAB 2: TALLY & DATA CHARTS */}
        {mode !== 'sprint' && tab === 'data-charts' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {G1_DATA_DATASETS.map((ds, idx) => (
                    <button
                      key={ds.id}
                      type="button"
                      onClick={() => handleSelectDataset(idx)}
                      aria-pressed={datasetIdx === idx}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        datasetIdx === idx
                          ? 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                      }`}
                    >
                      {ds.title}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'tally', label: 'Tally Chart' },
                      { id: 'graph', label: '1:1 Chart' },
                    ] as const
                  ).map((vw) => (
                    <button
                      key={vw.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setChartView(vw.id);
                      }}
                      aria-pressed={chartView === vw.id}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                        chartView === vw.id
                          ? 'border-sky-600 bg-sky-50 text-sky-950'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                      }`}
                    >
                      {vw.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex justify-start sm:justify-center">
                  {chartView === 'tally' ? (
                    <TallyChartSvg
                      title={activeDataset.title}
                      categories={activeDataset.categories}
                      maxCount={9}
                      hideCounts={
                        (mode === 'demo' && !currentDataDemo.revealAnswer) ||
                        (mode === 'guided' && !guidedDone)
                      }
                      interactive={mode === 'explore'}
                      onSetCategoryCount={(index, nextCount) => {
                        playSound('click');
                        setEditableCounts((prev) =>
                          prev.map((v, i) => (i === index ? nextCount : v))
                        );
                      }}
                    />
                  ) : (
                    <UnscaledGraphSvg
                      graphType={activeDataset.graphType}
                      title={activeDataset.title}
                      categories={activeDataset.categories}
                      maxCount={10}
                      hideCounts={
                        (mode === 'demo' && !currentDataDemo.revealAnswer) ||
                        (mode === 'guided' && !guidedDone)
                      }
                      interactive={mode === 'explore'}
                      onSetCategoryCount={(index, nextCount) => {
                        playSound('click');
                        setEditableCounts((prev) =>
                          prev.map((v, i) => (i === index ? nextCount : v))
                        );
                      }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-slate-800">
                      Data Questions
                    </span>
                    <SpeakButton
                      text={`${activeDataQuestion.prompt} Answer: ${formatG1ItemWord(
                        activeDataQuestion.answer,
                        activeDataset.itemSingular,
                        activeDataset.itemPlural
                      )}.`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {DATA_QUESTION_KINDS.map((qk) => (
                      <button
                        key={qk.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setDataKind(qk.id);
                        }}
                        aria-pressed={dataKind === qk.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
                          dataKind === qk.id
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {qk.label}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <p
                      className={
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-extrabold text-[var(--ink)]'
                      }
                    >
                      {activeDataQuestion.prompt}
                    </p>
                    <p className="mt-1.5 text-sm font-black text-sky-800">
                      Answer:{' '}
                      {formatG1ItemWord(
                        activeDataQuestion.answer,
                        activeDataset.itemSingular,
                        activeDataset.itemPlural
                      )}
                    </p>
                  </div>
                </div>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Step {currentDataDemo.stepNumber} of {activeDataQuestion.steps.length}
                    </span>
                    <SpeakButton
                      text={`${currentDataDemo.title}. ${currentDataDemo.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-sky-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentDataDemo.title}</div>
                    <p
                      className={
                        earlyReaderMode
                          ? 'mt-1 text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'mt-1 text-xs font-semibold text-[var(--ink-muted)]'
                      }
                    >
                      {currentDataDemo.narration}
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
                      disabled={demoStep >= activeDataQuestion.steps.length - 1}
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
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-sky-900">
                      Guided Data Question
                    </span>
                    <SpeakButton
                      text={activeDataQuestion.prompt}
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
                      {activeDataQuestion.prompt}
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
                        aria-label="Data chart answer"
                        placeholder="?"
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-sky-400/80 bg-sky-50 px-3 text-center text-base font-black tabular-nums text-sky-950"
                      />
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
                      New Problem
                    </button>
                  </div>

                  {guidedShowStep && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs font-bold text-amber-950">
                      {activeDataQuestion.steps[1]?.promptTip ??
                        (chartView === 'tally'
                          ? 'Count each tally mark carefully starting from 0.'
                          : activeDataset.graphType === 'picture'
                            ? 'Count each picture symbol carefully starting from 0.'
                            : 'Count each bar square carefully starting from 0.')}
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
                  { id: 'within-10', label: 'Within 10' },
                  { id: 'data-charts', label: 'Data Charts' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateG1Unit1SprintProblem(f.id, Math.random, getG1Unit1SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
                    sprintCheckLockRef.current = false;
                    setSprintSolved(false);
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
              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex justify-start sm:justify-center">
                  {sprintProblem.kind === 'within-10' ? (
                    <TenFrameSvg
                      variant="10-frame"
                      countA={
                        !sprintSolved && sprintProblem.solution.op === 'sub'
                          ? sprintProblem.solution.a
                          : sprintProblem.solution.tenFrameA
                      }
                      countB={
                        sprintProblem.solution.op === 'sub'
                          ? 0
                          : sprintProblem.solution.tenFrameB
                      }
                      hideCount={!sprintSolved}
                    />
                  ) : (
                    <TallyChartSvg
                      title={sprintProblem.question.dataset.title}
                      categories={sprintProblem.question.dataset.categories}
                      maxCount={9}
                      hideCounts={!sprintSolved}
                    />
                  )}
                </div>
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
                    className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-sky-400/80 bg-sky-50 px-3 text-center text-base font-black tabular-nums text-sky-950"
                  />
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
                  onClick={handleNextSprint}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-sky-50/50"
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
