import { articlePhrase } from '../../utils/grammar.ts';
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
import { OpenNumberLineSvg, TenFrameSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  COUNTING_ITEM_LABELS,
  GK_COUNTING_PRESETS,
  formatCountingItemWord,
  formatNumberWithWord,
  generateGkUnit1SprintProblem,
  getCountForwardFeedback,
  getCounting10Feedback,
  getGkUnit1SprintKey,
  solveCountForward,
  solveCounting10,
  validateCountForward,
  validateCounting10,
  type CountingArrangement,
  type CountingItemKind,
  type GkUnit1SprintProblem,
  type GkUnit1Tab,
  type SubitizeFrameVariant,
} from '../../math/gkCounting10.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { buildGkCounting10Worksheet } from './worksheet.ts';

interface Counting10StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'First 5 (Top Row)', swatchClass: 'role-amber' },
  { label: 'Counted / Highlight', swatchClass: 'role-rose' },
  { label: 'Total Count', swatchClass: 'role-emerald' },
  { label: 'Next Step', swatchClass: 'role-indigo' },
];

function parseTab(raw?: string): GkUnit1Tab {
  return raw === 'subitize-5-10' ? 'subitize-5-10' : 'count-10';
}

const ARRANGEMENT_COORDS: Record<CountingArrangement, ReadonlyArray<[number, number]>> = {
  line: [
    [28, 95],
    [54, 95],
    [80, 95],
    [106, 95],
    [132, 95],
    [158, 95],
    [184, 95],
    [210, 95],
    [236, 95],
    [262, 95],
  ],
  array: [
    [55, 65],
    [100, 65],
    [145, 65],
    [190, 65],
    [235, 65],
    [55, 125],
    [100, 125],
    [145, 125],
    [190, 125],
    [235, 125],
  ],
  circle: [
    [145, 32],
    [188, 44],
    [216, 78],
    [216, 118],
    [188, 150],
    [145, 162],
    [102, 150],
    [74, 118],
    [74, 78],
    [102, 44],
  ],
  scatter: [
    [48, 52],
    [118, 40],
    [195, 58],
    [248, 46],
    [74, 98],
    [148, 92],
    [224, 108],
    [52, 148],
    [132, 150],
    [206, 146],
  ],
};

const DICE_DOT_COORDS: Record<number, ReadonlyArray<[number, number]>> = {
  1: [[90, 90]],
  2: [
    [54, 54],
    [126, 126],
  ],
  3: [
    [52, 52],
    [90, 90],
    [128, 128],
  ],
  4: [
    [54, 54],
    [126, 54],
    [54, 126],
    [126, 126],
  ],
  5: [
    [52, 52],
    [128, 52],
    [90, 90],
    [52, 128],
    [128, 128],
  ],
  6: [
    [54, 46],
    [126, 46],
    [54, 90],
    [126, 90],
    [54, 134],
    [126, 134],
  ],
};

function CountingObjectsMatSvg({
  count,
  arrangement,
  item,
  tappedMask,
  highlightedCount,
  hideTotal,
  interactive,
  onTapObject,
}: {
  count: number;
  arrangement: CountingArrangement;
  item: CountingItemKind;
  tappedMask: ReadonlyArray<boolean>;
  highlightedCount?: number;
  hideTotal: boolean;
  interactive: boolean;
  onTapObject?: (index: number) => void;
}) {
  const coords = ARRANGEMENT_COORDS[arrangement].slice(0, count);
  const tappedTotal = tappedMask.slice(0, count).filter(Boolean).length;
  const activeCount = highlightedCount ?? tappedTotal;

  return (
    <div
      className="flex w-full max-w-[360px] flex-col gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role={interactive ? 'group' : 'img'}
      aria-label={`${formatCountingItemWord(count, item)} arranged in ${articlePhrase(arrangement)}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          {arrangement} Mat
        </span>
        {hideTotal ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
            Counted: {interactive ? `${tappedTotal} / ?` : '?'}
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            Total: {count}
          </span>
        )}
      </div>

      <svg viewBox="0 0 290 190" className="h-44 w-full select-none" aria-hidden="true">
        <rect
          x="6"
          y="6"
          width="278"
          height="178"
          rx="16"
          fill="#faf7f2"
          stroke="#dfd7cb"
          strokeWidth="2"
        />
        {coords.map(([cx, cy], idx) => {
          const isHighlighted =
            highlightedCount !== undefined ? idx < highlightedCount : Boolean(tappedMask[idx]);
          const fill = isHighlighted ? '#fb7185' : idx < 5 ? '#f59e0b' : '#6366f1';
          const stroke = isHighlighted ? '#9f1239' : idx < 5 ? '#92400e' : '#3730a3';
          return (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r="14"
                fill={fill}
                stroke={stroke}
                strokeWidth="2.4"
              />
              {item === 'star' && (
                <polygon
                  points={`${cx},${cy - 8} ${cx + 2.5},${cy - 2.5} ${cx + 8.5},${cy - 2} ${cx + 4},${cy + 2} ${cx + 5.5},${cy + 8} ${cx},${cy + 4.5} ${cx - 5.5},${cy + 8} ${cx - 4},${cy + 2} ${cx - 8.5},${cy - 2} ${cx - 2.5},${cy - 2.5}`}
                  fill="#ffffff"
                />
              )}
              {item === 'cube' && (
                <rect
                  x={cx - 6}
                  y={cy - 6}
                  width="12"
                  height="12"
                  rx="2"
                  fill="#ffffff"
                />
              )}
              {item === 'apple' && (
                <g>
                  <circle cx={cx} cy={cy + 1} r="6.5" fill="#ffffff" />
                  <line x1={cx} y1={cy - 5} x2={cx + 2} y2={cy - 9} stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                </g>
              )}
              {item === 'duck' && (
                <g>
                  <circle cx={cx - 1} cy={cy + 2} r="5.5" fill="#ffffff" />
                  <circle cx={cx + 3} cy={cy - 3} r="3.5" fill="#ffffff" />
                </g>
              )}
              {isHighlighted && (
                <text
                  x={cx}
                  y={cy + 23}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="900"
                  fill="#1e293b"
                >
                  {idx + 1}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {interactive && onTapObject && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {coords.map((_, idx) => {
            const tapped = Boolean(tappedMask[idx]);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onTapObject(idx)}
                aria-pressed={tapped}
                aria-label={
                  tapped
                    ? `${idx + 1} — ${COUNTING_ITEM_LABELS[item].singular} ${idx + 1} touched`
                    : `Tap to touch ${COUNTING_ITEM_LABELS[item].singular} ${idx + 1}`
                }
                className={`inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center rounded-xl border-2 text-sm font-black tabular-nums transition ${
                  tapped
                    ? 'border-rose-500 bg-rose-100 text-rose-950'
                    : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-rose-50'
                }`}
              >
                {tapped ? idx + 1 : 'Tap'}
              </button>
            );
          })}
        </div>
      )}

      {!interactive && activeCount > 0 && !hideTotal && (
        <div className="text-center text-xs font-extrabold text-slate-700">
          {formatCountingItemWord(count, item)}
        </div>
      )}
    </div>
  );
}

function SubitizeDotCardSvg({
  count,
  hideCount,
}: {
  count: number;
  hideCount: boolean;
}) {
  const safeCount = Math.max(1, Math.min(6, count));
  const dots = DICE_DOT_COORDS[safeCount] ?? DICE_DOT_COORDS[4];

  return (
    <div
      className="inline-flex w-full max-w-[260px] flex-col items-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-white p-3"
      role="img"
      aria-label={hideCount ? 'Quick look dot card with hidden count' : `Dot card showing ${safeCount} dots`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
          Dot Card
        </span>
        {hideCount ? (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
            Dots: ?
          </span>
        ) : (
          <span className="inline-flex min-h-[28px] items-center rounded-lg border border-emerald-400 bg-emerald-100 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-950">
            {safeCount}
          </span>
        )}
      </div>

      <svg viewBox="0 0 180 180" className="h-36 w-36 select-none" aria-hidden="true">
        <rect
          x="10"
          y="10"
          width="160"
          height="160"
          rx="22"
          fill="#fffdf7"
          stroke="#334155"
          strokeWidth="3"
        />
        {dots.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="15"
            fill="#e11d48"
            stroke="#881337"
            strokeWidth="2.5"
          />
        ))}
      </svg>
    </div>
  );
}

export function Counting10Studio({ params, updateParams }: Counting10StudioProps) {
  const [count, setCount] = useState<number>(6);
  const [arrangement, setArrangement] = useState<CountingArrangement>('array');
  const [item, setItem] = useState<CountingItemKind>('star');
  const [frameVariant, setFrameVariant] = useState<SubitizeFrameVariant>('10-frame');
  const [tappedMask, setTappedMask] = useState<boolean[]>(() => Array(10).fill(false));
  const [practiceKind, setPracticeKind] = useState<'count' | 'forward'>('count');
  const [forwardStart, setForwardStart] = useState<number>(4);
  const [forwardSteps, setForwardSteps] = useState<number>(2);

  // Custom Demo draft
  const [draftCount, setDraftCount] = useState<string>('6');
  const [customError, setCustomError] = useState<string | null>(null);
  const [speechStep, setSpeechStep] = useState<number>(0);

  // Guided state
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<'all' | GkUnit1Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<GkUnit1SprintProblem>(() =>
    generateGkUnit1SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const countSol = useMemo(
    () => solveCounting10(count, arrangement, item, frameVariant),
    [count, arrangement, item, frameVariant]
  );

  const forwardSol = useMemo(() => {
    const check = validateCountForward(forwardStart, forwardSteps);
    if (check.valid) return solveCountForward(forwardStart, forwardSteps);
    return solveCountForward(4, 2);
  }, [forwardStart, forwardSteps]);

  const currentTabFromParams = parseTab(params.tab);
  const currentModeFromParams: StudioMode =
    params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';

  const activeSteps =
    currentTabFromParams === 'count-10' && practiceKind === 'forward'
      ? forwardSol.steps
      : countSol.steps;

  const speechText = useMemo(() => {
    if (currentModeFromParams === 'demo') {
      const s = activeSteps[speechStep] ?? activeSteps[0];
      return s ? `${s.title}. ${s.narration}` : countSol.equationText;
    }
    if (currentModeFromParams === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (currentTabFromParams === 'count-10' && practiceKind === 'forward') {
        return `Start at ${forwardSol.start} and count forward ${forwardSol.stepCount}. What number do you land on?`;
      }
      if (currentTabFromParams === 'subitize-5-10') {
        return frameVariant === 'dots'
          ? 'Look at the dot card. How many dots do you see?'
          : `How many counters are on the ${frameVariant}?`;
      }
      return `Count the ${COUNTING_ITEM_LABELS[item].plural}. How many in all?`;
    }
    if (currentModeFromParams === 'sprint') {
      return sprintFeedback?.text ?? sprintProblem.prompt;
    }
    if (currentTabFromParams === 'subitize-5-10') {
      return `${formatNumberWithWord(count)}. ${countSol.equationText}.`;
    }
    return `Count ${formatCountingItemWord(count, item)} in ${articlePhrase(arrangement)}.`;
  }, [
    currentModeFromParams,
    currentTabFromParams,
    practiceKind,
    activeSteps,
    speechStep,
    guidedFeedback,
    forwardSol,
    frameVariant,
    item,
    sprintFeedback,
    sprintProblem,
    count,
    countSol.equationText,
    arrangement,
  ]);

  const checkGuidedRef = useRef<(override?: string) => void>(() => {});
  const checkSprintRef = useRef<(override?: string) => void>(() => {});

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
  } = useStudioShell<GkUnit1Tab>({
    grade: 0,
    params,
    updateParams,
    buildWorksheet: buildGkCounting10Worksheet,
    defaultMode: 'explore',
    defaultTab: 'count-10',
    parseTab,
    demoStepCount: activeSteps.length,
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

  const handleTabChange = (nextTab: GkUnit1Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setSpeechStep(0);
    setAutoPlay(false);
    if (nextTab === 'subitize-5-10' && frameVariant === 'dots' && count > 6) {
      setCount(6);
      setDraftCount('6');
    }
    resetGuidedState();
  };

  const applyCount = useCallback(
    (nextCount: number) => {
      const check = validateCounting10(nextCount);
      if (!check.valid) return;
      setCount(nextCount);
      setDraftCount(String(nextCount));
      setTappedMask(Array(10).fill(false));
      setCustomError(null);
      setDemoStep(0);
      setSpeechStep(0);
      setAutoPlay(false);
      resetGuidedState();
    },
    [resetGuidedState, setAutoPlay, setDemoStep]
  );

  const handleApplyCustom = () => {
    const parsed = Number.parseInt(draftCount.trim(), 10);
    const check = validateCounting10(parsed);
    if (!check.valid) {
      playSound('nudge');
      setCustomError(check.error ?? 'Choose a number from 1 to 10.');
      return;
    }
    if (tab === 'subitize-5-10' && frameVariant === 'dots' && parsed > 6) {
      playSound('nudge');
      setCustomError('Dot cards go up to 6. Switch to 10-Frame for 7–10!');
      return;
    }
    if (tab === 'subitize-5-10' && frameVariant === '5-frame' && parsed > 5) {
      setFrameVariant('10-frame');
    }
    playSound('step');
    applyCount(parsed);
  };

  const handleGuidedCheck = useCallback(
    (override?: string) => {
      if (guidedDone) return;
      const guess = override ?? guidedInput;
      const fb =
        tab === 'count-10' && practiceKind === 'forward'
          ? getCountForwardFeedback(guess, forwardSol)
          : getCounting10Feedback(guess, count);

      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedInput(guess);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    },
    [guidedDone, guidedInput, tab, practiceKind, forwardSol, count, playSound]
  );

  checkGuidedRef.current = handleGuidedCheck;

  const handleNextGuided = () => {
    playSound('click');
    const nextProb = generateGkUnit1SprintProblem(tab);
    if (nextProb.kind === 'count-forward') {
      setPracticeKind('forward');
      setForwardStart(nextProb.forwardSolution.start);
      setForwardSteps(nextProb.forwardSolution.stepCount);
    } else {
      setPracticeKind('count');
      setArrangement(nextProb.solution.arrangement);
      setItem(nextProb.solution.item);
      setFrameVariant(nextProb.solution.frameVariant);
      applyCount(nextProb.solution.count);
      return;
    }
    resetGuidedState();
  };

  const handleSprintCheck = useCallback(
    (override?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const guess = override ?? sprintInput;
      const fb =
        sprintProblem.kind === 'count-forward'
          ? getCountForwardFeedback(guess, sprintProblem.forwardSolution)
          : getCounting10Feedback(guess, sprintProblem.solution.count);

      if (fb.ok) {
        sprintCheckLockRef.current = true;
        playSound('correct');
        setSprintSolved(true);
        setSprintInput(guess);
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

  const handleNextSprint = (nextFilter: 'all' | GkUnit1Tab = sprintFilter) => {
    playSound('click');
    sprintCheckLockRef.current = false;
    setSprintProblem((prev) =>
      generateGkUnit1SprintProblem(nextFilter, Math.random, getGkUnit1SprintKey(prev))
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  const storyProblem = useMemo(() => {
    if (tab === 'count-10' && practiceKind === 'forward') {
      return buildWordProblem({
        kind: 'gk-counting-10',
        sub: 'count-forward',
        count: forwardSol.stepCount,
        start: forwardSol.start,
        itemWord: COUNTING_ITEM_LABELS[item].plural,
      });
    }
    return buildWordProblem({
      kind: 'gk-counting-10',
      sub: 'count',
      count,
      itemWord: COUNTING_ITEM_LABELS[item].plural,
    });
  }, [tab, practiceKind, forwardSol, count, item]);

  const currentDemoStep = activeSteps[demoStep] ?? activeSteps[0];
  const hideVisualAnswer =
    (mode === 'demo' && !currentDemoStep.revealAnswer) ||
    (mode === 'guided' && !guidedDone) ||
    (mode === 'sprint' && !sprintSolved);

  const guidedPrompt =
    tab === 'count-10' && practiceKind === 'forward'
      ? `Start at ${forwardSol.start} and count forward ${forwardSol.stepCount}. What number do you land on?`
      : tab === 'subitize-5-10'
        ? frameVariant === 'dots'
          ? 'Quick look! How many dots do you see?'
          : `How many counters are on the ${frameVariant}?`
        : `Count the ${COUNTING_ITEM_LABELS[item].plural}. How many in all?`;

  const resolvedFrameVariant: '5-frame' | '10-frame' =
    frameVariant === '5-frame' && count <= 5 ? '5-frame' : '10-frame';

  return (
    <section className="@container mx-auto max-w-6xl space-y-4">
      <div className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-800">
              Kindergarten · Unit 1 · K.CC.A.1–3, K.CC.B.4–5
            </span>
            <h1 className="mt-1 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
              Counting &amp; Subitizing 1–10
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
              aria-label="Unit 1 focus tabs"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {(
                [
                  { id: 'count-10', label: 'Count Objects (1–10)' },
                  { id: 'subitize-5-10', label: 'Quick Look & 5/10-Frames' },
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
          onDownloadPdf={() => {
            void triggerDownloadPdf();
          }}
          pdfLoading={pdfLoading}
          pdfNotice={pdfNotice}
        />

        <QuickTipCard
          title="Touch, Count & See Groups of 5"
          steps={[
            {
              label: 'One-to-One Touch',
              detail: 'Say one number word as you touch each object once from start to finish.',
              roleClass: 'role-rose',
            },
            {
              label: 'Last Number Tells All',
              detail: 'The last number word you say tells how many objects are in the whole group.',
              roleClass: 'role-emerald',
            },
            {
              label: 'See 5 Right Away',
              detail: 'A full top row holds 5 counters. Count on from 5 to know 6, 7, 8, 9, or 10!',
              roleClass: 'role-amber',
            },
          ]}
          commonMistake="When objects sit in a circle or scattered pile, mark where you start so you do not count any object twice or skip one."
        />

        {mode !== 'sprint' && (
          <div className="mb-4">
            <StoryContextCard problem={storyProblem} />
          </div>
        )}

        {/* EXPLORE / DEMO / GUIDED */}
        {mode !== 'sprint' && (
          <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_350px]">
            <div className="min-w-0 space-y-4 rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-4">
              {/* Top Controls */}
              {tab === 'count-10' ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'count', label: 'Count Objects' },
                        { id: 'forward', label: 'Count Forward' },
                      ] as const
                    ).map((pk) => (
                      <button
                        key={pk.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setPracticeKind(pk.id);
                          setDemoStep(0);
                          setSpeechStep(0);
                          resetGuidedState();
                        }}
                        aria-pressed={practiceKind === pk.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                          practiceKind === pk.id
                            ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                            : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-slate-800'
                        }`}
                      >
                        {pk.label}
                      </button>
                    ))}
                  </div>

                  {practiceKind === 'count' && (
                    <div className="flex flex-wrap gap-1.5">
                      {(['line', 'array', 'circle', 'scatter'] as const).map((arr) => (
                        <button
                          key={arr}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setArrangement(arr);
                            setTappedMask(Array(10).fill(false));
                          }}
                          aria-pressed={arrangement === arr}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-2.5 text-xs font-extrabold capitalize ${
                            arrangement === arr
                              ? 'border-rose-700 bg-rose-50 text-rose-900'
                              : 'border-[var(--border-warm)] bg-white text-slate-700'
                          }`}
                        >
                          {arr}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'dots', label: 'Dot Card (1–6)' },
                        { id: '5-frame', label: '5-Frame (1–5)' },
                        { id: '10-frame', label: '10-Frame (1–10)' },
                      ] as const
                    ).map((fv) => (
                      <button
                        key={fv.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setFrameVariant(fv.id);
                          if (fv.id === 'dots' && count > 6) applyCount(6);
                          if (fv.id === '5-frame' && count > 5) applyCount(5);
                          setDemoStep(0);
                          setSpeechStep(0);
                        }}
                        aria-pressed={frameVariant === fv.id}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                          frameVariant === fv.id
                            ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                            : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-slate-800'
                        }`}
                      >
                        {fv.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Visual Workspace */}
              <div className="min-w-0 overflow-x-auto px-1">
                <div className="flex flex-wrap items-start justify-start gap-4 sm:justify-center">
                  {tab === 'count-10' && practiceKind === 'forward' ? (
                    <OpenNumberLineSvg
                      range="0-10"
                      start={forwardSol.start}
                      jumps={Array.from({ length: forwardSol.stepCount }, () => ({
                        delta: 1,
                        label: '+1',
                      }))}
                      hideTarget={hideVisualAnswer}
                    />
                  ) : tab === 'count-10' ? (
                    <>
                      <CountingObjectsMatSvg
                        count={count}
                        arrangement={arrangement}
                        item={item}
                        tappedMask={tappedMask}
                        highlightedCount={
                          mode === 'demo' ? currentDemoStep.highlightedCount : undefined
                        }
                        hideTotal={hideVisualAnswer}
                        interactive={mode === 'explore'}
                        onTapObject={(idx) => {
                          playSound('step');
                          setTappedMask((prev) =>
                            prev.map((v, i) => (i === idx ? !v : v))
                          );
                        }}
                      />
                      <TenFrameSvg
                        variant={count <= 5 ? '5-frame' : '10-frame'}
                        countA={Math.min(5, count)}
                        countB={Math.max(0, count - 5)}
                        hideCount={hideVisualAnswer}
                      />
                    </>
                  ) : frameVariant === 'dots' ? (
                    <SubitizeDotCardSvg count={count} hideCount={hideVisualAnswer} />
                  ) : (
                    <TenFrameSvg
                      variant={resolvedFrameVariant}
                      countA={Math.min(5, count)}
                      countB={Math.max(0, count - 5)}
                      hideCount={hideVisualAnswer}
                      interactive={mode === 'explore'}
                      onToggleSlot={(slotIdx) => {
                        playSound('click');
                        applyCount(slotIdx + 1);
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Explore Controls */}
              {mode === 'explore' && (
                <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`tabular-nums text-rose-950 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug sm:text-lg'
                          : 'text-sm font-bold'
                      }`}
                    >
                      {tab === 'count-10' && practiceKind === 'forward'
                        ? `Start at ${forwardSol.start} → ${forwardSol.sequence.join(', ')}`
                        : `${formatNumberWithWord(count)} · ${countSol.equationText}`}
                    </div>
                    <SpeakButton
                      text={speechText ?? ''}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  {tab === 'count-10' && practiceKind === 'forward' ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-slate-800">Start:</span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setForwardStart((s) => Math.max(1, s - 1));
                          }}
                          aria-label="Decrease start number"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-rose-300 bg-white text-slate-900 hover:bg-rose-50"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-lg font-black tabular-nums">
                          {forwardSol.start}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setForwardStart((s) => Math.min(9, 10 - forwardSteps, s + 1));
                          }}
                          aria-label="Increase start number"
                          className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-rose-300 bg-white text-slate-900 hover:bg-rose-50"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-slate-800">Steps:</span>
                        {[1, 2, 3].map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={forwardSol.start + st > 10}
                            onClick={() => {
                              playSound('click');
                              setForwardSteps(st);
                            }}
                            aria-pressed={forwardSol.stepCount === st}
                            className={`min-h-[56px] min-w-[56px] cursor-pointer rounded-xl border px-3 text-sm font-black tabular-nums disabled:opacity-40 ${
                              forwardSol.stepCount === st
                                ? 'border-rose-700 bg-rose-700 text-white'
                                : 'border-[var(--border-warm)] bg-white text-slate-800'
                            }`}
                          >
                            +{st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyCount(Math.max(1, count - 1));
                        }}
                        aria-label="One fewer"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-rose-300 bg-white text-slate-900 hover:bg-rose-50"
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <span className="min-w-[2.5rem] text-center text-lg font-black tabular-nums">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const maxAllowed =
                            tab === 'subitize-5-10' && frameVariant === 'dots'
                              ? 6
                              : tab === 'subitize-5-10' && frameVariant === '5-frame'
                                ? 5
                                : 10;
                          applyCount(Math.min(maxAllowed, count + 1));
                        }}
                        aria-label="One more"
                        className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-xl border border-rose-300 bg-white text-slate-900 hover:bg-rose-50"
                      >
                        <Plus className="h-5 w-5" />
                      </button>

                      {tab === 'count-10' && (
                        <div className="flex flex-wrap gap-1.5 pl-2">
                          {(['star', 'apple', 'cube', 'duck'] as const).map((kind) => (
                            <button
                              key={kind}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setItem(kind);
                              }}
                              aria-pressed={item === kind}
                              className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold capitalize ${
                                item === kind
                                  ? 'border-rose-700 bg-rose-700 text-white'
                                  : 'border-[var(--border-warm)] bg-white text-slate-800'
                              }`}
                            >
                              {COUNTING_ITEM_LABELS[kind].plural}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Presets / Demo / Guided */}
            <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/75 p-3.5 sm:p-4">
              {mode === 'explore' && (
                <>
                  <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
                    Kindergarten Presets
                  </h2>
                  <div className="grid gap-2">
                    {GK_COUNTING_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setTab(preset.tab);
                          setPracticeKind('count');
                          setArrangement(preset.arrangement);
                          setItem(preset.item);
                          setFrameVariant(preset.frameVariant);
                          applyCount(preset.count);
                        }}
                        className={`min-h-[56px] cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                          count === preset.count && tab === preset.tab
                            ? 'border-rose-600 bg-rose-50 text-rose-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-rose-50/40'
                        }`}
                      >
                        <div className="text-xs font-black">{preset.label}</div>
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
                    <span className="text-xs font-black uppercase tracking-wide text-rose-900">
                      Step {currentDemoStep.stepNumber} of {activeSteps.length}
                    </span>
                    <SpeakButton
                      text={`${currentDemoStep.title}. ${currentDemoStep.narration}`}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="rounded-xl border border-rose-300 bg-white p-3">
                    <div className="text-sm font-black text-[var(--ink)]">{currentDemoStep.title}</div>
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
                      disabled={demoStep >= activeSteps.length - 1}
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

                  <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="text-xs font-extrabold text-slate-800">Try a Number (1–10)</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftCount}
                        onChange={(e) => setDraftCount(e.target.value)}
                        aria-label="Demo number"
                        className="min-h-[44px] w-20 rounded-xl border border-slate-300 px-2.5 text-center text-sm font-black tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCustom}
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
                </div>
              )}

              {mode === 'guided' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-rose-900">
                      Guided Practice
                    </span>
                    <SpeakButton
                      text={guidedPrompt}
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
                      {guidedPrompt}
                    </p>

                    <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                        <button
                          key={num}
                          type="button"
                          disabled={guidedDone}
                          onClick={() => handleGuidedCheck(String(num))}
                          className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-rose-50/70 text-base font-black tabular-nums text-rose-950 transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          {num}
                        </button>
                      ))}
                    </div>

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
                        aria-label="Guided answer"
                        placeholder="?"
                        className="min-h-[56px] w-20 rounded-xl border-2 border-dashed border-rose-400/80 bg-rose-50 px-3 text-center text-base font-black tabular-nums text-rose-950"
                      />
                      <button
                        type="button"
                        onClick={() => handleGuidedCheck()}
                        disabled={guidedDone}
                        className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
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
                      {tab === 'count-10' && practiceKind === 'forward'
                        ? forwardSol.guidedHint
                        : countSol.guidedHint}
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
                  { id: 'all', label: 'All Topics' },
                  { id: 'count-10', label: 'Count Objects' },
                  { id: 'subitize-5-10', label: 'Quick Look & Frames' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    handleNextSprint(f.id);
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
                  {sprintProblem.kind === 'count-forward' ? (
                    <OpenNumberLineSvg
                      range="0-10"
                      start={sprintProblem.forwardSolution.start}
                      jumps={Array.from(
                        { length: sprintProblem.forwardSolution.stepCount },
                        () => ({ delta: 1, label: '+1' })
                      )}
                      hideTarget={!sprintSolved}
                    />
                  ) : sprintProblem.kind === 'subitize-frame' ? (
                    sprintProblem.solution.frameVariant === 'dots' ? (
                      <SubitizeDotCardSvg
                        count={sprintProblem.solution.count}
                        hideCount={!sprintSolved}
                      />
                    ) : (
                      <TenFrameSvg
                        variant={
                          sprintProblem.solution.frameVariant === '5-frame' ? '5-frame' : '10-frame'
                        }
                        countA={Math.min(5, sprintProblem.solution.count)}
                        countB={Math.max(0, sprintProblem.solution.count - 5)}
                        hideCount={!sprintSolved}
                      />
                    )
                  ) : (
                    <CountingObjectsMatSvg
                      count={sprintProblem.solution.count}
                      arrangement={sprintProblem.solution.arrangement}
                      item={sprintProblem.solution.item}
                      tappedMask={Array(10).fill(false)}
                      hideTotal={!sprintSolved}
                      interactive={false}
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

                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      disabled={sprintSolved}
                      onClick={() => handleSprintCheck(String(num))}
                      className="min-h-[56px] cursor-pointer rounded-xl border border-rose-300 bg-white text-base font-black tabular-nums text-rose-950 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      {num}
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
                    className="min-h-[56px] w-20 rounded-xl border-2 border-dashed border-rose-400/80 bg-rose-50 px-3 text-center text-base font-black tabular-nums text-rose-950"
                  />
                  <button
                    type="button"
                    onClick={() => handleSprintCheck()}
                    disabled={sprintSolved}
                    className="inline-flex min-h-[56px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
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
                  onClick={() => handleNextSprint()}
                  className="inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-rose-50/50"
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
