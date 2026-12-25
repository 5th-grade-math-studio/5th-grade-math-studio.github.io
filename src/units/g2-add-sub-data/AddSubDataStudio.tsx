import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { ExploreRevealToggle } from '../../components/ExploreRevealToggle.tsx';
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
  RekenrekSvg,
  TenFrameSvg,
  UnscaledGraphSvg,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  GRAPH_DATASETS,
  WITHIN_20_PRESETS,
  buildGraphQuestion,
  buildWithin20DemoSteps,
  generateG2Unit1SprintProblem,
  getG2Unit1SprintKey,
  getUnscaledGraphFeedback,
  getWithin20Feedback,
  solveWithin20,
  splitToRekenrekRows,
  validateWithin20,
  type G2Unit1SprintProblem,
  type G2Unit1Tab,
  type GraphQuestionKind,
  type Within20Op,
} from '../../math/g2AddSubData.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildG2AddSubDataWorksheet } from './worksheet.ts';

interface AddSubDataStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'First Part', swatchClass: 'role-amber' },
  { label: 'Second Part', swatchClass: 'role-rose' },
  { label: 'Whole / Total', swatchClass: 'role-emerald' },
  { label: 'Bridge / 10', swatchClass: 'role-indigo' },
];

const GRAPH_QUESTION_KINDS: Array<{ id: GraphQuestionKind; label: string }> = [
  { id: 'how-many-more', label: 'How Many More' },
  { id: 'how-many-fewer', label: 'How Many Fewer' },
  { id: 'total-two', label: 'Combine Two' },
  { id: 'most', label: 'Most Popular' },
  { id: 'fewest', label: 'Fewest' },
];

function parseTab(raw?: string): G2Unit1Tab {
  return raw === 'graphs' ? 'graphs' : 'within-20';
}

function parseOp(raw?: string): Within20Op {
  if (raw === 'sub' || raw === 'missing-addend') return raw;
  return 'add';
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function AddSubDataStudio({ params, updateParams }: AddSubDataStudioProps) {
  const [op, setOp] = useState<Within20Op>(() => parseOp(params.op));
  const [a, setA] = useState<number>(() => parseBoundedInt(params.a, 8, 0, 20));
  const [b, setB] = useState<number>(() => parseBoundedInt(params.b, 5, 0, 20));
  const [visualModel, setVisualModel] = useState<'ten-frame' | 'rekenrek'>('ten-frame');

  // Custom loader draft for Demo
  const [draftA, setDraftA] = useState(() => String(parseBoundedInt(params.a, 8, 0, 20)));
  const [draftB, setDraftB] = useState(() => String(parseBoundedInt(params.b, 5, 0, 20)));
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState(0);
  const [exploreRevealed, setExploreRevealed] = useState(false);
  const [exploreGraphRevealed, setExploreGraphRevealed] = useState(false);

  // Graphs tab state
  const [datasetIdx, setDatasetIdx] = useState(0);
  const [graphType, setGraphType] = useState<'picture' | 'bar'>(() => GRAPH_DATASETS[0].graphType);
  const [editableCounts, setEditableCounts] = useState<number[]>(() =>
    GRAPH_DATASETS[0].categories.map((c) => c.count)
  );
  const [graphKind, setGraphKind] = useState<GraphQuestionKind>('how-many-more');
  const [catAIdx, setCatAIdx] = useState(0);
  const [catBIdx, setCatBIdx] = useState(1);

  // Guided state
  const [guidedStep, setGuidedStep] = useState<1 | 2>(1);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [guidedShowStep, setGuidedShowStep] = useState(false);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | G2Unit1Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G2Unit1SprintProblem>(() =>
    generateG2Unit1SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Validated within-20 solution
  const within20Sol = useMemo(() => {
    const check = validateWithin20(op, a, b);
    if (check.valid) return solveWithin20(op, a, b);
    return solveWithin20('add', 8, 5);
  }, [op, a, b]);

  const within20DemoSteps = useMemo(() => buildWithin20DemoSteps(within20Sol), [within20Sol]);

  const activeDataset = useMemo(() => {
    const base = GRAPH_DATASETS[datasetIdx] ?? GRAPH_DATASETS[0];
    return {
      ...base,
      graphType,
      categories: base.categories.map((c, idx) => ({
        label: c.label,
        count: editableCounts[idx] ?? c.count,
      })),
    };
  }, [datasetIdx, graphType, editableCounts]);

  const activeGraphQuestion = useMemo(
    () => buildGraphQuestion(activeDataset, graphKind, catAIdx, catBIdx),
    [activeDataset, graphKind, catAIdx, catBIdx]
  );

  const graphDemoSteps = useMemo(() => {
    const q = activeGraphQuestion;
    const step1 = {
      stepNumber: 1,
      title: `Read ${q.catA.label}`,
      narration: `Count the 1:1 ${activeDataset.graphType === 'picture' ? 'circles' : 'bar squares'} for ${q.catA.label}: ${q.catA.count} ${activeDataset.itemWord}.`,
      revealAnswer: false,
    };
    const step2 = {
      stepNumber: 2,
      title: q.catB ? `Compare with ${q.catB.label}` : 'Check all categories',
      narration: q.catB
        ? `${q.catB.label} has ${q.catB.count} ${activeDataset.itemWord}. ${
            q.kind === 'total-two'
              ? `Combine ${q.catA.count} and ${q.catB.count} together.`
              : `Find the difference between ${q.catA.count} and ${q.catB.count}.`
          }`
        : `Compare all 4 ${activeDataset.graphType === 'picture' ? 'rows' : 'bars'} side by side to find the ${q.kind === 'most' ? 'longest' : 'shortest'} category.`,
      revealAnswer: false,
    };
    const step3 = {
      stepNumber: 3,
      title: 'Answer the data question',
      narration: `${q.prompt} Answer: ${q.answer} ${activeDataset.itemWord}.`,
      revealAnswer: true,
    };
    return [step1, step2, step3];
  }, [activeGraphQuestion, activeDataset]);

  // Pre-declare tab from params to derive demoStepCount cleanly
  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const demoStepCount =
    currentTabFromParams === 'graphs' ? graphDemoSteps.length : within20DemoSteps.length;

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      if (currentTabFromParams === 'graphs') {
        const s = graphDemoSteps[speechStep] ?? graphDemoSteps[0];
        return s ? `${s.title}. ${s.narration}` : null;
      }
      const s = within20DemoSteps[speechStep] ?? within20DemoSteps[0];
      return s ? `${s.title}. ${s.narration}` : within20Sol.makeTenPlan.summary;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'graphs') return activeGraphQuestion.prompt;
      const isBridge =
        (within20Sol.makeTenPlan.kind === 'make-ten-add' ||
          within20Sol.makeTenPlan.kind === 'back-to-ten-sub' ||
          within20Sol.makeTenPlan.kind === 'count-up-to-ten') &&
        within20Sol.makeTenPlan.toTen > 0;
      if (isBridge && guidedStep === 1) {
        return within20Sol.op === 'sub'
          ? `Step 1: From ${within20Sol.a}, how many do you take away to land on 10?`
          : `Step 1: From ${Math.max(within20Sol.op === 'missing-addend' ? within20Sol.a : within20Sol.partA, within20Sol.op === 'add' ? within20Sol.partB : 0)}, how many more fill the 10-frame to 10?`;
      }
      return `Solve ${within20Sol.questionEquationText}. ${within20Sol.makeTenPlan.guidedHint}`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'graphs') {
      return exploreGraphRevealed
        ? `${activeGraphQuestion.prompt} Answer: ${activeGraphQuestion.answer} ${activeDataset.itemWord}.`
        : activeGraphQuestion.prompt;
    }
    if (within20Sol.op === 'missing-addend' && !exploreRevealed) {
      return `Solve ${within20Sol.questionEquationText}. Start at ${within20Sol.a} and bridge through 10 to reach ${within20Sol.b}. How many more fill the missing part?`;
    }
    return `${within20Sol.equationText}. ${within20Sol.makeTenPlan.summary}`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    graphDemoSteps,
    within20DemoSteps,
    speechStep,
    within20Sol,
    guidedFeedback,
    guidedStep,
    activeGraphQuestion,
    activeDataset.itemWord,
    exploreGraphRevealed,
    exploreRevealed,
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
  } = useStudioShell<G2Unit1Tab>({
    grade: 2,
    params,
    updateParams,
    buildWorksheet: buildG2AddSubDataWorksheet,
    defaultMode: 'explore',
    defaultTab: 'within-20',
    parseTab,
    demoStepCount,
    onDemoStepChange: setSpeechStep,
    speechText,
    keypadHandler,
  });

  useEffect(() => {
    setExploreRevealed(false);
    setExploreGraphRevealed(false);
  }, [mode, tab]);

  const resetGuidedState = useCallback(() => {
    setGuidedStep(1);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedShowStep(false);
    setGuidedDone(false);
  }, []);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setExploreRevealed(false);
    setExploreGraphRevealed(false);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    setCustomError(null);
    resetGuidedState();
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
  };

  const handleTabChange = (nextTab: G2Unit1Tab) => {
    playSound('click');
    setTab(nextTab);
    setExploreRevealed(false);
    setExploreGraphRevealed(false);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const applyWithin20Values = useCallback(
    (nextOp: Within20Op, nextA: number, nextB: number) => {
      const check = validateWithin20(nextOp, nextA, nextB);
      if (!check.valid) return false;
      setOp(nextOp);
      setA(nextA);
      setB(nextB);
      setDraftA(String(nextA));
      setDraftB(String(nextB));
      setCustomError(null);
      setExploreRevealed(false);
      setDemoStep(0);
      setAutoPlay(false);
      resetGuidedState();
      updateParams({ op: nextOp, a: String(nextA), b: String(nextB) });
      return true;
    },
    [resetGuidedState, setAutoPlay, setDemoStep, updateParams]
  );

  const handleOpChange = (nextOp: Within20Op) => {
    playSound('click');
    setExploreRevealed(false);
    if (nextOp === 'add') {
      applyWithin20Values('add', 8, 5);
    } else if (nextOp === 'sub') {
      applyWithin20Values('sub', 14, 6);
    } else {
      applyWithin20Values('missing-addend', 9, 16);
    }
  };

  const handleToggleTenFrameSlot = (slotIdx: number) => {
    if (mode !== 'explore' || tab !== 'within-20') return;
    playSound('click');
    const targetCount = slotIdx + 1;
    if (op === 'add') {
      if (targetCount <= a) {
        const nextA = Math.max(0, targetCount - 1);
        applyWithin20Values('add', nextA, Math.min(b, 20 - nextA));
      } else {
        const nextB = Math.min(20 - a, targetCount - a);
        applyWithin20Values('add', a, nextB === b ? Math.max(0, b - 1) : nextB);
      }
    } else if (op === 'sub') {
      const nextA = Math.max(b, targetCount);
      applyWithin20Values('sub', nextA, b);
    } else {
      const nextB = Math.max(a, targetCount);
      applyWithin20Values('missing-addend', a, nextB);
    }
  };

  const handleSlideRekenrek = (rowIdx: number, nextLeft: number) => {
    if (mode !== 'explore' || tab !== 'within-20') return;
    playSound('click');
    if (op === 'add') {
      if (a <= 10 && b <= 10) {
        if (rowIdx === 0) applyWithin20Values('add', nextLeft, Math.min(b, 20 - nextLeft));
        else applyWithin20Values('add', a, Math.min(nextLeft, 20 - a));
      } else {
        const rows = within20Sol.rekenrekRows;
        const nextTotal = rowIdx === 0 ? nextLeft + rows[1] : rows[0] + nextLeft;
        const clamped = Math.max(0, Math.min(20, nextTotal));
        if (clamped >= a) applyWithin20Values('add', a, clamped - a);
        else applyWithin20Values('add', clamped, 0);
      }
    } else if (op === 'sub') {
      const total = rowIdx === 0 ? nextLeft + within20Sol.rekenrekRows[1] : within20Sol.rekenrekRows[0] + nextLeft;
      const clampedTotal = Math.max(0, Math.min(20 - b, total));
      applyWithin20Values('sub', clampedTotal + b, b);
    } else {
      const nextB = Math.max(a, a + nextLeft);
      if (nextB <= 20) applyWithin20Values('missing-addend', a, nextB);
    }
  };

  const handleSelectDataset = (idx: number) => {
    playSound('click');
    const ds = GRAPH_DATASETS[idx] ?? GRAPH_DATASETS[0];
    setDatasetIdx(idx);
    setGraphType(ds.graphType);
    setEditableCounts(ds.categories.map((c) => c.count));
    setCatAIdx(0);
    setCatBIdx(1);
    setExploreGraphRevealed(false);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuidedState();
  };

  const handleApplyCustomDemo = () => {
    const numA = Number.parseInt(draftA.trim(), 10);
    const numB = Number.parseInt(draftB.trim(), 10);
    const check = validateWithin20(op, numA, numB);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Check your numbers.');
      return;
    }
    playSound('step');
    applyWithin20Values(op, numA, numB);
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    if (tab === 'graphs') {
      const fb = getUnscaledGraphFeedback(guidedInput, activeGraphQuestion);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: `${fb.message} Answer: ${activeGraphQuestion.answer}.` });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    const usesBridgeStep =
      (within20Sol.makeTenPlan.kind === 'make-ten-add' ||
        within20Sol.makeTenPlan.kind === 'back-to-ten-sub' ||
        within20Sol.makeTenPlan.kind === 'count-up-to-ten') &&
      within20Sol.makeTenPlan.toTen > 0;
    if (usesBridgeStep && guidedStep === 1) {
      const trimmed = guidedInput.trim();
      if (!trimmed || !/^\d+$/.test(trimmed)) {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: 'Enter a whole number first.' });
        return;
      }
      const val = Number.parseInt(trimmed, 10);
      if (val === within20Sol.makeTenPlan.toTen) {
        playSound('correct');
        setGuidedFeedback({
          kind: 'ok',
          text: `Yes! ${within20Sol.makeTenPlan.toTen} gets us right to 10. Now find the final answer!`,
        });
        setGuidedStep(2);
        setGuidedInput('');
        setGuidedShowStep(false);
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'err',
          text:
            op === 'sub'
              ? `Count how many ones sit past 10 in ${within20Sol.a} to jump back to 10.`
              : `Look at the empty slots in the first 10-frame to see how many fill up to 10.`,
        });
      }
      return;
    }

    const fb = getWithin20Feedback(guidedInput, within20Sol);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ kind: 'ok', text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  }, [guidedDone, tab, guidedInput, activeGraphQuestion, within20Sol, guidedStep, op, playSound]);

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    if (tab === 'graphs') {
      const nextDs = (datasetIdx + 1) % GRAPH_DATASETS.length;
      const nextKind = GRAPH_QUESTION_KINDS[(GRAPH_QUESTION_KINDS.findIndex((k) => k.id === graphKind) + 1) % GRAPH_QUESTION_KINDS.length].id;
      handleSelectDataset(nextDs);
      setGraphKind(nextKind);
      return;
    }
    const next = generateG2Unit1SprintProblem('within-20');
    if (next.kind === 'within-20') {
      applyWithin20Values(next.solution.op, next.solution.a, next.solution.b);
    }
  };

  const handleSprintCheck = useCallback(() => {
    if (sprintSolved) return;
    const fb =
      sprintProblem.kind === 'within-20'
        ? getWithin20Feedback(sprintInput, sprintProblem.solution)
        : getUnscaledGraphFeedback(sprintInput, sprintProblem.question);

    if (fb.ok) {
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
    setSprintProblem((prev) =>
      generateG2Unit1SprintProblem(sprintFilter, Math.random, getG2Unit1SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(() => {
    if (tab === 'graphs') {
      const catB = activeGraphQuestion.catB ?? activeDataset.categories[1];
      return buildWordProblem({
        kind: 'g2-add-sub-data',
        sub: 'graph',
        title: activeDataset.title,
        catA: activeGraphQuestion.catA.label,
        countA: activeGraphQuestion.catA.count,
        catB: catB.label,
        countB: catB.count,
      });
    }
    return buildWordProblem({
      kind: 'g2-add-sub-data',
      sub: 'within-20',
      op,
      a,
      b,
    });
  }, [tab, activeGraphQuestion, activeDataset, op, a, b]);

  const currentWithin20Demo = within20DemoSteps[demoStep] ?? within20DemoSteps[0];
  const currentGraphDemo = graphDemoSteps[demoStep] ?? graphDemoSteps[0];

  const isExploreMissingAddend = mode === 'explore' && op === 'missing-addend';
  const hideWithin20VisualAnswer =
    (isExploreMissingAddend && !exploreRevealed) ||
    (mode === 'demo' && !currentWithin20Demo.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const displaySol =
    mode === 'sprint' && sprintProblem.kind === 'within-20' ? sprintProblem.solution : within20Sol;

  const usesBridgeStep =
    (within20Sol.makeTenPlan.kind === 'make-ten-add' ||
      within20Sol.makeTenPlan.kind === 'back-to-ten-sub' ||
      within20Sol.makeTenPlan.kind === 'count-up-to-ten') &&
    within20Sol.makeTenPlan.toTen > 0;
  const guidedPromptText =
    tab === 'graphs'
      ? activeGraphQuestion.prompt
      : usesBridgeStep && guidedStep === 1
        ? op === 'sub'
          ? `Step 1: From ${within20Sol.a}, how many do you take away to land on 10?`
          : `Step 1: From ${Math.max(within20Sol.op === 'missing-addend' ? within20Sol.a : within20Sol.partA, within20Sol.op === 'add' ? within20Sol.partB : 0)}, how many more fill the 10-frame to 10?`
        : `Solve: ${within20Sol.questionEquationText}`;

  const guidedStepHintText =
    tab === 'graphs'
      ? `Count every 1:1 ${activeDataset.graphType === 'picture' ? 'circle' : 'square'} from 0 for each category in the question.`
      : usesBridgeStep && guidedStep === 1
        ? op === 'sub'
          ? `Look at the ones in ${within20Sol.a} above 10.`
          : 'Count the empty boxes inside the first 10-frame.'
        : within20Sol.makeTenPlan.guidedHint;

  const tenFrameCounts = (() => {
    if (isExploreMissingAddend && !exploreRevealed) {
      return { countA: displaySol.a, countB: 0 };
    }
    if (mode === 'demo') {
      if (!currentWithin20Demo.revealPartA) return { countA: 0, countB: 0 };
      if (displaySol.op === 'sub') {
        if (!currentWithin20Demo.revealPartB) return { countA: displaySol.a, countB: 0 };
        if (!currentWithin20Demo.revealAnswer) return { countA: displaySol.answer, countB: displaySol.b };
        return { countA: displaySol.answer, countB: 0 };
      }
      if (!currentWithin20Demo.revealPartB) return { countA: displaySol.a, countB: 0 };
      return { countA: displaySol.tenFrameA, countB: displaySol.tenFrameB };
    }
    if (mode === 'guided' && !guidedDone) {
      if (displaySol.op === 'sub' || displaySol.op === 'missing-addend') {
        return { countA: displaySol.a, countB: 0 };
      }
    }
    if (mode === 'guided' && guidedDone && displaySol.op === 'sub') {
      return { countA: displaySol.answer, countB: 0 };
    }
    return { countA: displaySol.tenFrameA, countB: displaySol.tenFrameB };
  })();

  const rekenrekDisplayRows: [number, number] = (() => {
    if (isExploreMissingAddend && !exploreRevealed) {
      return splitToRekenrekRows(displaySol.a);
    }
    if (mode === 'demo') {
      if (!currentWithin20Demo.revealPartA) return [0, 0];
      if (displaySol.op === 'sub') {
        return currentWithin20Demo.revealMakeTen
          ? displaySol.rekenrekRows
          : splitToRekenrekRows(displaySol.a);
      }
      if (!currentWithin20Demo.revealPartB) return splitToRekenrekRows(displaySol.a);
      return displaySol.rekenrekRows;
    }
    if (mode === 'guided' && !guidedDone) {
      if (displaySol.op === 'sub' || displaySol.op === 'missing-addend') {
        return splitToRekenrekRows(displaySol.a);
      }
    }
    return displaySol.rekenrekRows;
  })();

  return (
    <section className="mx-auto max-w-6xl space-y-4">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-900">
              Grade 2 · Unit 1 · 2.OA.A.1, 2.OA.B.2, 2.MD.D.10
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Add, Subtract &amp; Picture/Bar Graphs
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
              aria-label="Unit 1 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'within-20', label: 'Fluency Within 20' },
                  { id: 'graphs', label: 'Picture & Bar Graphs' },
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
          title="Make a 10 & Read 1:1 Graphs"
          steps={[
            {
              label: 'Make a 10',
              detail: 'Fill the first 10-frame (or top Rekenrek row) to 10 before counting extras.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Part-Part-Whole',
              detail: 'Put two parts together to find the whole, or subtract a known part from the whole.',
              roleClass: 'role-amber',
            },
            {
              label: 'Count 1:1 Data',
              detail: 'Each picture symbol or bar square stands for 1 item. Compare bars to find how many more.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake='When a graph asks "How many more?", compare the two bars by subtracting instead of adding them together.'
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyProblem} />
          </div>
        )}

        {/* TAB 1: WITHIN 20 (EXPLORE / DEMO / GUIDED) */}
        {mode !== 'sprint' && tab === 'within-20' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'add', label: 'Add (+)' },
                      { id: 'sub', label: 'Subtract (−)' },
                      { id: 'missing-addend', label: 'Missing Part (?)' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpChange(item.id)}
                      aria-pressed={op === item.id}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        op === item.id
                          ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setVisualModel('ten-frame');
                    }}
                    aria-pressed={visualModel === 'ten-frame'}
                    className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      visualModel === 'ten-frame'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    20-Frame
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setVisualModel('rekenrek');
                    }}
                    aria-pressed={visualModel === 'rekenrek'}
                    className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      visualModel === 'rekenrek'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    Rekenrek
                  </button>
                </div>
              </div>

              {/* Manipulative Canvas */}
              <div className="flex flex-wrap items-start justify-center gap-4">
                {visualModel === 'ten-frame' ? (
                  <TenFrameSvg
                    variant="20-frame"
                    countA={tenFrameCounts.countA}
                    countB={tenFrameCounts.countB}
                    hideCount={hideWithin20VisualAnswer}
                    interactive={mode === 'explore' && (op !== 'missing-addend' || exploreRevealed)}
                    onToggleSlot={handleToggleTenFrameSlot}
                  />
                ) : (
                  <RekenrekSvg
                    variant="20-bead"
                    rows={rekenrekDisplayRows}
                    hideTotal={hideWithin20VisualAnswer}
                    interactive={mode === 'explore' && (op !== 'missing-addend' || exploreRevealed)}
                    onSlideRow={handleSlideRekenrek}
                  />
                )}

                <NumberBondSvg
                  whole={
                    hideWithin20VisualAnswer && op === 'add'
                      ? null
                      : displaySol.whole
                  }
                  partA={
                    hideWithin20VisualAnswer && op === 'sub'
                      ? null
                      : displaySol.partA
                  }
                  partB={
                    hideWithin20VisualAnswer && op === 'missing-addend'
                      ? null
                      : displaySol.partB
                  }
                  unknownSlot={
                    hideWithin20VisualAnswer
                      ? op === 'add'
                        ? 'whole'
                        : op === 'sub'
                          ? 'partA'
                          : 'partB'
                      : null
                  }
                  highlightSlot={isExploreMissingAddend && exploreRevealed ? 'partB' : null}
                  onUnknownClick={
                    isExploreMissingAddend && !exploreRevealed
                      ? () => {
                          playSound('click');
                          setExploreRevealed(true);
                        }
                      : undefined
                  }
                />
              </div>

              {/* Explore steppers & strategy banner */}
              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 text-base font-black tabular-nums text-emerald-950">
                      {op === 'missing-addend' ? (
                        <>
                          <span>{within20Sol.a} +</span>
                          {exploreRevealed ? (
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {within20Sol.answer}
                            </span>
                          ) : (
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?
                            </span>
                          )}
                          <span>= {within20Sol.b}</span>
                          {exploreRevealed && (
                            <span className="text-indigo-800">· {within20Sol.strategyLabel}</span>
                          )}
                        </>
                      ) : (
                        <>
                          <span>{within20Sol.equationText} ·</span>
                          <span className="text-indigo-800">{within20Sol.strategyLabel}</span>
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {op === 'missing-addend' && (
                        <ExploreRevealToggle
                          revealed={exploreRevealed}
                          onToggle={() => {
                            playSound('click');
                            setExploreRevealed((v) => !v);
                          }}
                          accent="emerald"
                          className="min-h-[48px]"
                        />
                      )}
                      <SpeakButton
                        text={
                          op === 'missing-addend' && !exploreRevealed
                            ? `Solve ${within20Sol.questionEquationText}. Start at ${within20Sol.a} and bridge through 10 to reach ${within20Sol.b}. How many more fill the missing part?`
                            : `${within20Sol.equationText}. ${within20Sol.makeTenPlan.summary}`
                        }
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  </div>
                  <p
                    className={
                      earlyReaderMode
                        ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                        : 'text-xs font-bold text-[var(--ink-muted)] sm:text-sm'
                    }
                  >
                    {op === 'missing-addend' && !exploreRevealed
                      ? `Start at ${within20Sol.a} and bridge through 10 to reach ${within20Sol.b}. How many more fill the missing part?`
                      : within20Sol.makeTenPlan.summary}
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
                          applyWithin20Values(op, Math.max(op === 'sub' ? b : 0, a - 1), b);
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
                          const nextA = op === 'add' ? Math.min(20 - b, a + 1) : Math.min(20, a + 1);
                          applyWithin20Values(op, nextA, op === 'missing-addend' ? Math.max(nextA, b) : b);
                        }}
                        aria-label="Increase first number"
                        className="inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border border-amber-400 bg-white text-amber-950 hover:bg-amber-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-rose-900">
                        {op === 'sub' ? 'Take:' : op === 'add' ? 'Second:' : 'Goal:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const minB = op === 'missing-addend' ? a : 0;
                          applyWithin20Values(op, a, Math.max(minB, b - 1));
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
                          const maxB = op === 'add' ? 20 - a : op === 'sub' ? a : 20;
                          applyWithin20Values(op, a, Math.min(maxB, b + 1));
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

            {/* Right Control Column */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Try a Make-a-10 Preset
                  </h2>
                  <div className="grid gap-2">
                    {WITHIN_20_PRESETS.map((preset) => {
                      const showPresetNote =
                        preset.op !== 'missing-addend' ||
                        (exploreRevealed &&
                          op === 'missing-addend' &&
                          a === preset.a &&
                          b === preset.b);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            applyWithin20Values(preset.op, preset.a, preset.b);
                          }}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                            op === preset.op && a === preset.a && b === preset.b
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-emerald-50/40'
                          }`}
                        >
                          <div className="text-xs font-black">{preset.label}</div>
                          <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                            {showPresetNote
                              ? preset.note
                              : 'Bridge through 10 to find the missing part.'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {currentWithin20Demo.stepNumber} of {within20DemoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${currentWithin20Demo.title}. ${currentWithin20Demo.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentWithin20Demo.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold leading-relaxed text-[var(--ink-muted)]'
                      }`}
                    >
                      {currentWithin20Demo.narration}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={stepDemoPrev}
                      disabled={demoStep <= 0}
                      aria-label="Previous step"
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink)] disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={stepDemoNext}
                      disabled={demoStep >= within20DemoSteps.length - 1}
                      aria-label="Next step"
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
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Custom Numbers (0–20)</div>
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
                        className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800"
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
                      Guided Practice
                    </span>
                    <SpeakButton
                      text={guidedPromptText}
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
                      {guidedPromptText}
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
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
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
                      {guidedStepHintText}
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

        {/* TAB 2: PICTURE & BAR GRAPHS (EXPLORE / DEMO / GUIDED) */}
        {mode !== 'sprint' && tab === 'graphs' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {GRAPH_DATASETS.map((ds, idx) => (
                    <button
                      key={ds.id}
                      type="button"
                      onClick={() => handleSelectDataset(idx)}
                      aria-pressed={datasetIdx === idx}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        datasetIdx === idx
                          ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white'
                      }`}
                    >
                      {ds.title}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {(['picture', 'bar'] as const).map((gt) => (
                    <button
                      key={gt}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGraphType(gt);
                        setExploreGraphRevealed(false);
                      }}
                      aria-pressed={graphType === gt}
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold capitalize ${
                        graphType === gt
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                      }`}
                    >
                      {gt} Graph
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-center">
                <UnscaledGraphSvg
                  graphType={graphType}
                  title={activeDataset.title}
                  categories={activeDataset.categories}
                  maxCount={10}
                  hideCounts={
                    (mode === 'demo' && !currentGraphDemo.revealAnswer) ||
                    (mode === 'guided' && !guidedDone)
                  }
                  interactive={mode === 'explore'}
                  onSetCategoryCount={(index, nextCount) => {
                    playSound('click');
                    setExploreGraphRevealed(false);
                    setEditableCounts((prev) =>
                      prev.map((val, i) => (i === index ? nextCount : val))
                    );
                  }}
                />
              </div>
            </div>

            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-slate-800">
                      Question Explorer
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <ExploreRevealToggle
                        revealed={exploreGraphRevealed}
                        onToggle={() => {
                          playSound('click');
                          setExploreGraphRevealed((v) => !v);
                        }}
                        unknownLabel="Answer"
                        accent="emerald"
                        className="min-h-[48px]"
                      />
                      <SpeakButton
                        text={
                          exploreGraphRevealed
                            ? `${activeGraphQuestion.prompt} Answer: ${activeGraphQuestion.answer} ${activeDataset.itemWord}.`
                            : activeGraphQuestion.prompt
                        }
                        prominent={earlyReaderMode}
                        label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {GRAPH_QUESTION_KINDS.map((qk) => (
                      <button
                        key={qk.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGraphKind(qk.id);
                          setExploreGraphRevealed(false);
                        }}
                        aria-pressed={graphKind === qk.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
                          graphKind === qk.id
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
                          : 'text-xs font-extrabold text-[var(--ink)]'
                      }
                    >
                      {activeGraphQuestion.prompt}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-black text-emerald-950">
                      <span>Answer:</span>
                      {exploreGraphRevealed ? (
                        <>
                          <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black tabular-nums">
                            {activeGraphQuestion.answer}
                          </span>
                          <span>{activeDataset.itemWord}</span>
                        </>
                      ) : (
                        <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                          ?
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {mode === 'demo' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                      Step {currentGraphDemo.stepNumber} of {graphDemoSteps.length}
                    </span>
                    <SpeakButton
                      text={`${currentGraphDemo.title}. ${currentGraphDemo.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentGraphDemo.title}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-[var(--ink)] sm:text-lg'
                          : 'text-xs font-semibold text-[var(--ink-muted)]'
                      }`}
                    >
                      {currentGraphDemo.narration}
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
                      disabled={demoStep >= graphDemoSteps.length - 1}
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
                      Guided Graph Question
                    </span>
                    <SpeakButton
                      text={activeGraphQuestion.prompt}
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
                      {activeGraphQuestion.prompt}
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
                        aria-label="Graph answer"
                        placeholder="?"
                        className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                      />
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        disabled={guidedDone}
                        className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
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
                      {guidedStepHintText}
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
                  { id: 'within-20', label: 'Within 20' },
                  { id: 'graphs', label: 'Graphs' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    setSprintProblem((prev) =>
                      generateG2Unit1SprintProblem(f.id, Math.random, getG2Unit1SprintKey(prev))
                    );
                    setSprintInput('');
                    setSprintFeedback(null);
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
              <div className="flex min-w-0 justify-center">
                {sprintProblem.kind === 'within-20' ? (
                  <TenFrameSvg
                    variant="20-frame"
                    countA={
                      !sprintSolved && sprintProblem.solution.op === 'sub'
                        ? sprintProblem.solution.a
                        : sprintProblem.solution.tenFrameA
                    }
                    countB={
                      !sprintSolved &&
                      (sprintProblem.solution.op === 'missing-addend' ||
                        sprintProblem.solution.op === 'sub')
                        ? 0
                        : sprintSolved && sprintProblem.solution.op === 'sub'
                          ? 0
                          : sprintProblem.solution.tenFrameB
                    }
                    hideCount={!sprintSolved}
                  />
                ) : (
                  <UnscaledGraphSvg
                    graphType={sprintProblem.question.dataset.graphType}
                    title={sprintProblem.question.dataset.title}
                    categories={sprintProblem.question.dataset.categories}
                    maxCount={10}
                    hideCounts={!sprintSolved}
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
                    className="min-h-[44px] w-24 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-base font-black tabular-nums text-emerald-950"
                  />
                  <button
                    type="button"
                    onClick={handleSprintCheck}
                    disabled={sprintSolved}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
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
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-emerald-50/50"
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
