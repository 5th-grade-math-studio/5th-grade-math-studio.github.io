import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { EarlyReaderToggle } from '../../components/EarlyReaderToggle.tsx';
import { ModeSwitcher, type ColorKeyItem } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { BaseTenBlocksSvg, TenFrameSvg } from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useClassroom } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  ADD_SUB_1000_PRESETS,
  ARRAY_25_PRESETS,
  analyzeOddEven,
  buildArray25DemoSteps,
  buildOddEvenDemoSteps,
  generateG2Unit7SprintProblem,
  getArray25Feedback,
  getG2AddSub1000Feedback,
  getOddEvenFeedback,
  solveArray25,
  solveG2AddSub1000,
  validateAddSub1000,
  validateAddSub1000Input,
  type AddSub1000Op,
  type G2Unit7SprintProblem,
  type G2Unit7Tab,
} from '../../math/g2AddSub1000Arrays.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { Array5x5Board } from './components/Array5x5Board.tsx';
import { buildG2AddSub1000ArraysWorksheet } from './worksheet.ts';

interface AddSub1000ArraysStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Hundreds', swatchClass: 'role-slate' },
  { label: 'Tens / Row', swatchClass: 'role-amber' },
  { label: 'Ones / Total', swatchClass: 'role-emerald' },
  { label: 'Regroup / Skip', swatchClass: 'role-indigo' },
];

const TABS: ReadonlyArray<{ id: G2Unit7Tab; label: string }> = [
  { id: 'add-sub-1000', label: 'Add & Subtract (0–1,000)' },
  { id: 'odd-even', label: 'Odd & Even (1–20)' },
  { id: 'arrays', label: '5×5 Rectangular Arrays' },
];

function parseTab(raw?: string): G2Unit7Tab {
  if (raw === 'add-sub-1000' || raw === 'odd-even' || raw === 'arrays') return raw;
  return 'add-sub-1000';
}

const GUIDED_ADD_SUB_POOL: ReadonlyArray<{ op: AddSub1000Op; a: number; b: number }> = [
  { op: 'add', a: 348, b: 276 },
  { op: 'sub', a: 524, b: 168 },
  { op: 'add', a: 465, b: 182 },
  { op: 'sub', a: 500, b: 264 },
];
const GUIDED_ODD_EVEN_POOL = [14, 15, 18, 11, 20, 9] as const;
const GUIDED_ARRAYS_POOL: ReadonlyArray<[number, number]> = [
  [3, 4],
  [4, 5],
  [2, 5],
  [5, 3],
  [4, 4],
];

export function AddSub1000ArraysStudio({ params, updateParams }: AddSub1000ArraysStudioProps) {
  // Tab 1: Add/Sub within 1,000
  const initialOpState = useMemo(() => {
    const parsedOp: AddSub1000Op = params.op === 'sub' ? 'sub' : 'add';
    const parsedA = params.a !== undefined ? Number.parseInt(params.a, 10) : Number.NaN;
    const parsedB = params.b !== undefined ? Number.parseInt(params.b, 10) : Number.NaN;
    if (
      Number.isInteger(parsedA) &&
      Number.isInteger(parsedB) &&
      validateAddSub1000(parsedOp, parsedA, parsedB).valid
    ) {
      return { op: parsedOp, a: parsedA, b: parsedB };
    }
    return { op: 'add' as AddSub1000Op, a: 348, b: 276 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [op, setOp] = useState<AddSub1000Op>(initialOpState.op);
  const [numA, setNumA] = useState<number>(initialOpState.a);
  const [numB, setNumB] = useState<number>(initialOpState.b);
  const [draftA, setDraftA] = useState<string>(() => String(initialOpState.a));
  const [draftB, setDraftB] = useState<string>(() => String(initialOpState.b));
  const [opErr, setOpErr] = useState<string | null>(null);

  // Tab 2: Odd/Even (1..20)
  const [oeNumber, setOeNumber] = useState<number>(14);

  // Tab 3: 5x5 Arrays
  const [arrRows, setArrRows] = useState<number>(3);
  const [arrCols, setArrCols] = useState<number>(4);
  const [arrHighlightRows, setArrHighlightRows] = useState<number>(0);

  // Guided state
  const [guidedPoolIdx, setGuidedPoolIdx] = useState<number>(0);
  const [guidedAddSubStep, setGuidedAddSubStep] = useState<0 | 1 | 2>(0);
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{
    kind: 'ok' | 'err' | 'info';
    text: string;
  } | null>(null);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | G2Unit7Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G2Unit7SprintProblem>(() =>
    generateG2Unit7SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Solutions
  const opSolution = useMemo(() => solveG2AddSub1000(op, numA, numB), [op, numA, numB]);
  const oeAnalysis = useMemo(() => analyzeOddEven(oeNumber), [oeNumber]);
  const oeDemoSteps = useMemo(() => buildOddEvenDemoSteps(oeNumber), [oeNumber]);
  const arrSolution = useMemo(() => solveArray25(arrRows, arrCols), [arrRows, arrCols]);
  const arrDemoSteps = useMemo(() => buildArray25DemoSteps(arrRows, arrCols), [arrRows, arrCols]);

  const guidedOpCfg = GUIDED_ADD_SUB_POOL[guidedPoolIdx % GUIDED_ADD_SUB_POOL.length];
  const guidedOpSol = useMemo(
    () => solveG2AddSub1000(guidedOpCfg.op, guidedOpCfg.a, guidedOpCfg.b),
    [guidedOpCfg]
  );
  const guidedOeVal = GUIDED_ODD_EVEN_POOL[guidedPoolIdx % GUIDED_ODD_EVEN_POOL.length];
  const [guidedArrR, guidedArrC] = GUIDED_ARRAYS_POOL[guidedPoolIdx % GUIDED_ARRAYS_POOL.length];
  const guidedArrSol = useMemo(() => solveArray25(guidedArrR, guidedArrC), [guidedArrR, guidedArrC]);

  const currentTabFromParams = parseTab(params.tab);
  const demoStepCount =
    currentTabFromParams === 'add-sub-1000'
      ? opSolution.steps.length + 1
      : currentTabFromParams === 'odd-even'
        ? oeDemoSteps.length
        : arrDemoSteps.length;

  const activeModeFromParams = params.mode ?? 'explore';
  const keypadActionRef = useRef<((key: KeypadKey) => void) | null>(null);
  const stableKeypadHandler = useCallback((key: KeypadKey) => {
    keypadActionRef.current?.(key);
  }, []);
  const { setActiveSpeechText } = useClassroom();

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
  } = useStudioShell<G2Unit7Tab>({
    grade: 2,
    params,
    updateParams,
    buildWorksheet: buildG2AddSub1000ArraysWorksheet,
    defaultMode: 'explore',
    defaultTab: 'add-sub-1000',
    parseTab,
    demoStepCount,
    keypadHandler:
      activeModeFromParams === 'guided' || activeModeFromParams === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  const activeOpDemoStep = demoStep === 0 ? null : opSolution.steps[Math.min(demoStep - 1, opSolution.steps.length - 1)];
  const activeOeDemoStep = oeDemoSteps[Math.min(demoStep, oeDemoSteps.length - 1)] ?? oeDemoSteps[0];
  const activeArrDemoStep = arrDemoSteps[Math.min(demoStep, arrDemoSteps.length - 1)] ?? arrDemoSteps[0];

  const activeSpeechText = useMemo(() => {
    if (mode === 'explore') {
      if (tab === 'add-sub-1000') return opSolution.equationLabel;
      if (tab === 'odd-even') return oeAnalysis.explanation;
      return arrSolution.narration;
    }
    if (mode === 'demo') {
      if (tab === 'add-sub-1000') {
        if (!activeOpDemoStep) {
          return `Start with ${numA}. We will ${op === 'add' ? 'add' : 'subtract'} ${numB} place by place.`;
        }
        return `Step ${activeOpDemoStep.stepNumber}: ${activeOpDemoStep.title}. ${activeOpDemoStep.narration}`;
      }
      if (tab === 'odd-even') {
        return `Step ${activeOeDemoStep.stepNumber}: ${activeOeDemoStep.title}. ${activeOeDemoStep.narration}`;
      }
      return `Step ${activeArrDemoStep.stepNumber}: ${activeArrDemoStep.title}. ${activeArrDemoStep.narration}`;
    }
    if (mode === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (tab === 'add-sub-1000') {
        return guidedOpSol.steps[guidedAddSubStep]?.promptTitle ?? guidedOpSol.equationLabel;
      }
      if (tab === 'odd-even') {
        return `Look at the ${guidedOeVal} counters in pairs. Is ${guidedOeVal} Even or Odd?`;
      }
      return `How many total tiles are in this ${guidedArrR} by ${guidedArrC} array?`;
    }
    return sprintFeedback?.text ?? sprintProblem.prompt;
  }, [
    mode,
    tab,
    opSolution,
    oeAnalysis,
    arrSolution,
    activeOpDemoStep,
    numA,
    op,
    numB,
    activeOeDemoStep,
    activeArrDemoStep,
    guidedFeedback,
    guidedOpSol,
    guidedAddSubStep,
    guidedOeVal,
    guidedArrR,
    guidedArrC,
    sprintFeedback,
    sprintProblem.prompt,
  ]);
  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  const resetGuided = useCallback(() => {
    setGuidedAddSubStep(0);
    setGuidedInput('');
    setGuidedShowStep(false);
    setGuidedDone(false);
    setGuidedFeedback(null);
  }, []);

  const handleModeChange = (nextMode: typeof mode) => {
    setMode(nextMode);
    setDemoStep(0);
    resetGuided();
    if (nextMode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(tab);
      setSprintProblem((prev) => generateG2Unit7SprintProblem(tab, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  const handleTabChange = (nextTab: G2Unit7Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuided();
    if (mode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(nextTab);
      setSprintProblem((prev) => generateG2Unit7SprintProblem(nextTab, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  const applyAddSubPreset = (nextOp: AddSub1000Op, a: number, b: number) => {
    const check = validateAddSub1000(nextOp, a, b);
    if (!check.valid) {
      playSound('nudge');
      setOpErr(check.error ?? 'Check your numbers.');
      return;
    }
    setOp(nextOp);
    setNumA(a);
    setNumB(b);
    setDraftA(String(a));
    setDraftB(String(b));
    setOpErr(null);
    setDemoStep(0);
    setAutoPlay(false);
    updateParams({ op: nextOp, a: String(a), b: String(b) });
  };

  const handleLoadCustomAddSub = () => {
    const ca = validateAddSub1000Input(draftA, 0, 1000, 'First number');
    const cb = validateAddSub1000Input(draftB, 0, 1000, 'Second number');
    if (!ca.valid || !cb.valid) {
      playSound('nudge');
      setOpErr(ca.error ?? cb.error ?? 'Enter whole numbers from 0 to 1,000.');
      return;
    }
    playSound('click');
    applyAddSubPreset(op, ca.value, cb.value);
  };

  // Guided handlers
  const handleGuidedCheck = useCallback(
    (overrideChoice?: 'Even' | 'Odd') => {
      if (guidedDone) return;

      if (tab === 'add-sub-1000') {
        const cleaned = guidedInput.trim();
        if (!cleaned || !/^\d+$/.test(cleaned)) {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: 'Enter a single digit (0–9) for this place.' });
          return;
        }
        const st = guidedOpSol.steps[guidedAddSubStep];
        if (!st) return;
        const val = Number.parseInt(cleaned, 10);
        if (val === st.expectedInput) {
          const isLast = guidedAddSubStep === 2;
          playSound(isLast ? 'complete' : 'correct');
          if (isLast) {
            setGuidedDone(true);
            setGuidedFeedback({
              kind: 'ok',
              text: `Awesome! ${guidedOpSol.equationLabel}.`,
            });
          } else {
            setGuidedAddSubStep((s) => (s + 1) as 0 | 1 | 2);
            setGuidedInput('');
            setGuidedShowStep(false);
            setGuidedFeedback({ kind: 'ok', text: st.narration });
            window.setTimeout(() => guidedInputRef.current?.focus(), 20);
          }
        } else {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: st.promptTip });
        }
        return;
      }

      if (tab === 'odd-even') {
        if (!overrideChoice) return;
        const fb = getOddEvenFeedback(overrideChoice, guidedOeVal);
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

      const fb = getArray25Feedback(guidedInput, guidedArrR, guidedArrC);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: `${fb.message} (${guidedArrSol.rowAddition})` });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    },
    [
      guidedDone,
      tab,
      guidedInput,
      guidedOpSol,
      guidedAddSubStep,
      guidedOeVal,
      guidedArrR,
      guidedArrC,
      guidedArrSol.rowAddition,
      playSound,
    ]
  );

  const handleNextGuided = () => {
    playSound('click');
    setGuidedPoolIdx((i) => i + 1);
    resetGuided();
  };

  const guidedStepTipText = useMemo(() => {
    if (tab === 'add-sub-1000') {
      return guidedOpSol.steps[guidedAddSubStep]?.promptTip ?? 'Check each place from ones to hundreds.';
    }
    if (tab === 'odd-even') {
      return 'Look at the top and bottom rows of the 20-frame: if every counter has a partner directly above/below it, the number is Even!';
    }
    return `Count the tiles in 1 row (${guidedArrC}), then skip-count by ${guidedArrC} for all ${guidedArrR} rows.`;
  }, [tab, guidedOpSol.steps, guidedAddSubStep, guidedArrC, guidedArrR]);

  // Sprint handlers
  const handleSprintCheck = useCallback(
    (overrideChoice?: 'Even' | 'Odd') => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      let fb;
      if (sprintProblem.kind === 'add-sub-1000') {
        fb = getG2AddSub1000Feedback(sprintInput, sprintProblem.solution);
      } else if (sprintProblem.kind === 'odd-even') {
        if (!overrideChoice) return;
        fb = getOddEvenFeedback(overrideChoice, sprintProblem.n);
      } else {
        fb = getArray25Feedback(sprintInput, sprintProblem.rows, sprintProblem.cols);
      }

      if (fb.ok) {
        sprintCheckLockRef.current = true;
        playSound('correct');
        setSprintSolved(true);
        setSprintFeedback({ kind: 'ok', text: fb.message });
        setSprintStats((s) => ({
          score: s.score + 20,
          streak: s.streak + 1,
          attempts: s.attempts + 1,
          correct: s.correct + 1,
          solved: s.solved + 1,
        }));
      } else {
        playSound('nudge');
        setSprintFeedback({ kind: 'err', text: fb.message });
        if (fb.kind !== 'invalid') {
          setSprintStats((s) => ({ ...s, streak: 0, attempts: s.attempts + 1 }));
        }
      }
    },
    [sprintSolved, sprintProblem, sprintInput, playSound]
  );

  const handleNextSprint = useCallback(
    (nextFilter: 'all' | G2Unit7Tab = sprintFilter) => {
      playSound('click');
      sprintCheckLockRef.current = false;
      setSprintProblem((prev) => generateG2Unit7SprintProblem(nextFilter, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
      window.setTimeout(() => sprintInputRef.current?.focus(), 20);
    },
    [sprintFilter, playSound]
  );

  // Keypad sync
  useEffect(() => {
    if (mode === 'guided' && !guidedDone && tab !== 'odd-even') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 4 ? v + key : v));
      };
      return;
    }
    if (mode === 'sprint' && !sprintSolved && sprintProblem.kind !== 'odd-even') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 4 ? v + key : v));
      };
      return;
    }
    keypadActionRef.current = null;
  }, [mode, guidedDone, tab, sprintSolved, sprintProblem.kind, handleGuidedCheck, handleSprintCheck]);

  const storySpec = useMemo(() => {
    if (tab === 'add-sub-1000') {
      const cfg = mode === 'guided' ? guidedOpCfg : { op, a: numA, b: numB };
      return buildWordProblem({
        kind: 'g2-add-sub-1000-arrays',
        sub: 'add-sub-1000',
        op: cfg.op,
        a: cfg.a,
        b: cfg.b,
      });
    }
    if (tab === 'odd-even') {
      const n = mode === 'guided' ? guidedOeVal : oeNumber;
      return buildWordProblem({ kind: 'g2-add-sub-1000-arrays', sub: 'odd-even', a: n });
    }
    const r = mode === 'guided' ? guidedArrR : arrRows;
    const c = mode === 'guided' ? guidedArrC : arrCols;
    return buildWordProblem({ kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: r, b: c });
  }, [tab, mode, guidedOpCfg, op, numA, numB, guidedOeVal, oeNumber, guidedArrR, arrRows, guidedArrC, arrCols]);

  const demoBlocksState = useMemo(() => {
    if (demoStep === 0 || !activeOpDemoStep) {
      return {
        hundreds: opSolution.initialHundreds,
        tens: opSolution.initialTens,
        ones: opSolution.initialOnes,
        hideTotal: true,
      };
    }
    return {
      hundreds: activeOpDemoStep.blocksState.hundreds,
      tens: activeOpDemoStep.blocksState.tens,
      ones: activeOpDemoStep.blocksState.ones,
      hideTotal: demoStep < opSolution.steps.length,
    };
  }, [demoStep, activeOpDemoStep, opSolution]);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-white">
            Grade 2 · Unit 7
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            2.NBT.B.7–9 · 2.OA.C.3–4
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Add &amp; Subtract Within 1,000 &amp; Equal Groups
          </h1>
        </div>
        <EarlyReaderToggle
          enabled={earlyReaderMode}
          onToggle={() => {
            playSound('click');
            setEarlyReaderMode(!earlyReaderMode);
          }}
          accent="emerald"
        />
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

      <div className="mb-1 flex flex-wrap items-start gap-2">
        <QuickTipCard
          title="3-Digit Place Value, Odd/Even & Arrays"
          steps={[
            {
              label: 'Bundle & Unbundle',
              detail: 'Add ones, tens, and hundreds — bundle 10 of a unit into 1 larger unit, or unbundle 1 into 10 smaller units.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Pair for Even or Odd',
              detail: 'Even numbers form equal pairs (k + k) with 0 left over; odd numbers leave 1 extra.',
              roleClass: 'role-slate',
            },
            {
              label: 'Add Equal Rows',
              detail: 'Write a repeated addition equation (like 4 + 4 + 4 = 12) for any rectangular array.',
              roleClass: 'role-amber',
            },
          ]}
          commonMistake="For an array, don't just add rows + columns once! Add the row size repeatedly for every row."
        />
        <StoryContextCard className="mb-3" problem={storySpec} />
      </div>

      {mode !== 'sprint' && (
        <div
          role="tablist"
          aria-label="Add/Subtract 1000 and arrays topics"
          className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-white p-1.5 shadow-xs"
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(t.id)}
                className={`min-h-[44px] flex-1 cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold transition @min-[640px]:flex-none @min-[640px]:text-sm ${
                  active
                    ? 'bg-emerald-700 text-white shadow-xs hover:bg-emerald-800'
                    : 'text-[var(--ink-muted)] hover:bg-emerald-50 hover:text-emerald-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {mode === 'sprint' && (
          <SprintScoreboard
            stats={sprintStats}
            onReset={() => {
              playSound('click');
              setSprintStats(INITIAL_SPRINT_STATS);
            }}
          />
        )}

        {/* EXPLORE MODE */}
        {mode === 'explore' && (
          <div className="space-y-4">
            {tab === 'add-sub-1000' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                  <div className="flex flex-wrap gap-1.5">
                    {ADD_SUB_1000_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          applyAddSubPreset(p.op, p.a, p.b);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold tabular-nums ${
                          op === p.op && numA === p.a && numB === p.b
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <SpeakButton
                    text={activeSpeechText}
                    prominent={earlyReaderMode}
                    label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                  />
                </div>

                <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
                  <div className="flex flex-col items-center gap-3">
                    <div className="tabular-nums rounded-2xl border border-emerald-400 bg-emerald-50 px-5 py-2.5 text-xl font-black text-emerald-950">
                      {opSolution.equationLabel}
                    </div>
                    <BaseTenBlocksSvg
                      hundreds={opSolution.finalHundreds}
                      tens={opSolution.finalTens}
                      ones={opSolution.finalOnes}
                      showRegroupCue={opSolution.hasRegrouping}
                      regroupDirection={op === 'sub' ? 'unbundle' : 'bundle'}
                    />
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['add', 'sub'] as const).map((nextOp) => (
                        <button
                          key={nextOp}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            const safeB = nextOp === 'sub' ? Math.min(numA, numB) : Math.min(1000 - numA, numB);
                            applyAddSubPreset(nextOp, numA, safeB);
                          }}
                          aria-pressed={op === nextOp}
                          className={`min-h-[44px] cursor-pointer rounded-xl border text-xs font-extrabold ${
                            op === nextOp
                              ? 'border-emerald-700 bg-emerald-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                          }`}
                        >
                          {nextOp === 'add' ? 'Add (+)' : 'Subtract (−)'}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label="First 3-digit number"
                          value={draftA}
                          onChange={(e) => setDraftA(e.target.value.replace(/[^\d]/g, ''))}
                          className="tabular-nums min-h-[44px] w-full rounded-xl border border-[var(--border-warm)] bg-white px-3 text-sm font-bold"
                        />
                        <span className="text-base font-black text-slate-700">{op === 'add' ? '+' : '−'}</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label="Second 3-digit number"
                          value={draftB}
                          onChange={(e) => setDraftB(e.target.value.replace(/[^\d]/g, ''))}
                          className="tabular-nums min-h-[44px] w-full rounded-xl border border-[var(--border-warm)] bg-white px-3 text-sm font-bold"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleLoadCustomAddSub}
                        className="min-h-[44px] w-full cursor-pointer rounded-xl bg-emerald-700 text-xs font-extrabold text-white hover:bg-emerald-800"
                      >
                        Update Model
                      </button>
                      {opErr && <p className="text-xs font-bold text-rose-700">{opErr}</p>}
                    </div>

                    <div className="space-y-1.5">
                      {opSolution.steps.map((s) => (
                        <div
                          key={s.stepNumber}
                          className={`rounded-xl border border-slate-200 bg-white p-2 text-slate-700 ${
                            earlyReaderMode ? 'text-sm font-extrabold leading-snug' : 'text-xs font-bold'
                          }`}
                        >
                          <span className="font-black text-indigo-800">{s.stepNumber}. {s.title}: </span>
                          {s.narration}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'odd-even' && (
              <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
                <div className="flex flex-col items-center gap-3">
                  <TenFrameSvg variant="20-frame" countA={oeNumber} />
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={oeNumber <= 1}
                      onClick={() => {
                        playSound('click');
                        setOeNumber((n) => Math.max(1, n - 1));
                      }}
                      className="min-h-[48px] min-w-[64px] cursor-pointer rounded-xl border border-slate-300 bg-white px-4 text-sm font-black hover:bg-slate-50 disabled:opacity-40"
                    >
                      −1 Cube
                    </button>
                    <button
                      type="button"
                      disabled={oeNumber >= 20}
                      onClick={() => {
                        playSound('click');
                        setOeNumber((n) => Math.min(20, n + 1));
                      }}
                      className="min-h-[48px] min-w-[64px] cursor-pointer rounded-xl border border-emerald-500 bg-emerald-50 px-4 text-sm font-black text-emerald-950 hover:bg-emerald-100 disabled:opacity-40"
                    >
                      +1 Cube
                    </button>
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-xl border px-3 py-1 text-sm font-black ${
                        oeAnalysis.isEven
                          ? 'border-emerald-500 bg-emerald-100 text-emerald-950'
                          : 'border-amber-500 bg-amber-100 text-amber-950'
                      }`}
                    >
                      {oeNumber} is {oeAnalysis.isEven ? 'EVEN' : 'ODD'}
                    </span>
                    <SpeakButton
                      text={activeSpeechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="rounded-xl border border-indigo-300 bg-white p-3">
                    <div className="text-[11px] font-bold uppercase text-indigo-800">Equal Pairs / Doubles</div>
                    <div className="tabular-nums text-xl font-black text-indigo-950">{oeAnalysis.doublesEquation}</div>
                    <p
                      className={`mt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-slate-800 sm:text-lg'
                          : 'text-xs font-semibold text-slate-700'
                      }`}
                    >
                      {oeAnalysis.explanation}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {tab === 'arrays' && (
              <div className="grid gap-4 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
                <div className="flex flex-col items-center gap-3">
                  <Array5x5Board
                    rows={arrRows}
                    cols={arrCols}
                    highlightedRows={arrHighlightRows}
                    interactive
                    onRowClick={(r) => {
                      playSound('click');
                      setArrHighlightRows((prev) => (prev === r ? r - 1 : r));
                    }}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {ARRAY_25_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setArrRows(p.rows);
                          setArrCols(p.cols);
                          setArrHighlightRows(0);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                          arrRows === p.rows && arrCols === p.cols
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase text-slate-700">Repeated Addition</span>
                    <SpeakButton
                      text={activeSpeechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-white px-3 py-2">
                      <span className="text-xs font-extrabold text-amber-950">Rows: {arrRows}</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={arrRows <= 1}
                          onClick={() => {
                            playSound('click');
                            setArrRows((r) => Math.max(1, r - 1));
                          }}
                          className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-slate-300 bg-slate-50 font-black disabled:opacity-40"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          disabled={arrRows >= 5}
                          onClick={() => {
                            playSound('click');
                            setArrRows((r) => Math.min(5, r + 1));
                          }}
                          className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-emerald-400 bg-emerald-50 font-black disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-slate-300 bg-white px-3 py-2">
                      <span className="text-xs font-extrabold text-slate-900">Columns: {arrCols}</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={arrCols <= 1}
                          onClick={() => {
                            playSound('click');
                            setArrCols((c) => Math.max(1, c - 1));
                          }}
                          className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-slate-300 bg-slate-50 font-black disabled:opacity-40"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          disabled={arrCols >= 5}
                          onClick={() => {
                            playSound('click');
                            setArrCols((c) => Math.min(5, c + 1));
                          }}
                          className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-emerald-400 bg-emerald-50 font-black disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-300 bg-white p-3 space-y-1">
                    <div className="text-[11px] font-bold uppercase text-emerald-800">By Rows</div>
                    <div className="tabular-nums text-base font-black text-emerald-950">{arrSolution.rowAddition}</div>
                    <div className="text-[11px] font-bold uppercase text-indigo-800 pt-1">By Columns</div>
                    <div className="tabular-nums text-base font-black text-indigo-950">{arrSolution.colAddition}</div>
                    <p
                      className={`pt-1 ${
                        earlyReaderMode
                          ? 'text-base font-black leading-snug text-slate-800 sm:text-lg'
                          : 'text-xs font-semibold text-slate-700'
                      }`}
                    >
                      {arrSolution.narration}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* DEMO MODE */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={stepDemoPrev}
                  disabled={demoStep <= 0}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  aria-pressed={autoPlay}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800"
                >
                  {autoPlay ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{autoPlay ? 'Pause' : 'Auto-Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={stepDemoNext}
                  disabled={demoStep >= demoStepCount - 1}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    resetDemo();
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['slow', 'normal', 'fast'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    aria-pressed={speed === sp}
                    className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border px-2.5 text-xs font-extrabold ${
                      speed === sp
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {sp === 'slow' ? 'Slow' : sp === 'normal' ? 'Normal' : 'Fast'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-300 bg-indigo-50/80 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-black uppercase tracking-wide text-indigo-800">
                  Step {demoStep + 1} of {demoStepCount} ·{' '}
                  {tab === 'add-sub-1000'
                    ? activeOpDemoStep?.title ?? `Set Up ${numA} ${op === 'add' ? '+' : '−'} ${numB}`
                    : tab === 'odd-even'
                      ? activeOeDemoStep.title
                      : activeArrDemoStep.title}
                </div>
                <p
                  className={`mt-0.5 ${
                    earlyReaderMode
                      ? 'text-base font-black leading-snug text-indigo-950 sm:text-lg'
                      : 'text-sm font-bold text-indigo-950'
                  }`}
                >
                  {activeSpeechText}
                </p>
              </div>
              <SpeakButton
                text={activeSpeechText}
                prominent={earlyReaderMode}
                label={earlyReaderMode ? 'Read to Me' : 'Listen'}
              />
            </div>

            {tab === 'add-sub-1000' && (
              <div className="flex flex-col items-center gap-3">
                <div className="tabular-nums text-lg font-black text-slate-900">
                  {numA} {op === 'add' ? '+' : '−'} {numB} ={' '}
                  <span
                    className={`inline-flex rounded-lg border-2 px-2.5 py-0.5 ${
                      demoBlocksState.hideTotal
                        ? 'border-dashed border-emerald-400/80 bg-emerald-50 text-emerald-900'
                        : 'border-emerald-500 bg-emerald-100 text-emerald-950'
                    }`}
                  >
                    {demoBlocksState.hideTotal ? '?' : opSolution.result}
                  </span>
                </div>
                <BaseTenBlocksSvg
                  hundreds={demoBlocksState.hundreds}
                  tens={demoBlocksState.tens}
                  ones={demoBlocksState.ones}
                  hideTotal={demoBlocksState.hideTotal}
                  showRegroupCue={Boolean(activeOpDemoStep?.regrouped)}
                  regroupDirection={op === 'sub' ? 'unbundle' : 'bundle'}
                />
              </div>
            )}

            {tab === 'odd-even' && (
              <div className="flex flex-col items-center gap-3">
                <TenFrameSvg
                  variant="20-frame"
                  countA={activeOeDemoStep.revealedCount}
                  hideCount={!activeOeDemoStep.revealParity}
                />
              </div>
            )}

            {tab === 'arrays' && (
              <div className="flex flex-col items-center gap-3">
                <Array5x5Board
                  rows={arrRows}
                  cols={arrCols}
                  highlightedRows={activeArrDemoStep.highlightedRows}
                  hideTotal={!activeArrDemoStep.revealTotal}
                />
              </div>
            )}
          </div>
        )}

        {/* GUIDED MODE */}
        {mode === 'guided' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50/70 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-black uppercase tracking-wide text-emerald-800">
                  Guided Builder
                </div>
                <p
                  className={
                    earlyReaderMode
                      ? 'text-base font-black leading-snug text-emerald-950 sm:text-lg'
                      : 'text-sm font-extrabold text-emerald-950'
                  }
                >
                  {tab === 'add-sub-1000' &&
                    (guidedOpSol.steps[guidedAddSubStep]?.promptTitle ?? guidedOpSol.equationLabel)}
                  {tab === 'odd-even' &&
                    `Look at ${guidedOeVal} counters in pairs. Is ${guidedOeVal} Even or Odd?`}
                  {tab === 'arrays' &&
                    `How many tiles are in ${guidedArrR} rows of ${guidedArrC}?`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setGuidedShowStep((s) => !s);
                  }}
                  aria-pressed={guidedShowStep}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                >
                  {guidedShowStep ? 'Hide Step' : 'Show Step'}
                </button>
                <SpeakButton
                  text={activeSpeechText}
                  prominent={earlyReaderMode}
                  label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                />
              </div>
            </div>

            {guidedShowStep && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950">
                {guidedStepTipText}
              </div>
            )}

            {tab === 'add-sub-1000' && (
              <div className="flex flex-col items-center gap-3">
                <div className="tabular-nums text-xl font-black text-slate-900">
                  {guidedOpCfg.a} {guidedOpCfg.op === 'add' ? '+' : '−'} {guidedOpCfg.b} ={' '}
                  <span
                    className={`inline-flex rounded-lg border-2 px-2.5 py-0.5 ${
                      guidedDone
                        ? 'border-emerald-500 bg-emerald-100 text-emerald-950'
                        : 'border-dashed border-emerald-400/80 bg-emerald-50 text-emerald-900'
                    }`}
                  >
                    {guidedDone ? guidedOpSol.result : '?'}
                  </span>
                </div>
                <BaseTenBlocksSvg
                  hundreds={
                    guidedDone
                      ? guidedOpSol.finalHundreds
                      : guidedAddSubStep === 0
                        ? guidedOpSol.initialHundreds
                        : guidedOpSol.steps[guidedAddSubStep - 1].blocksState.hundreds
                  }
                  tens={
                    guidedDone
                      ? guidedOpSol.finalTens
                      : guidedAddSubStep === 0
                        ? guidedOpSol.initialTens
                        : guidedOpSol.steps[guidedAddSubStep - 1].blocksState.tens
                  }
                  ones={
                    guidedDone
                      ? guidedOpSol.finalOnes
                      : guidedAddSubStep === 0
                        ? guidedOpSol.initialOnes
                        : guidedOpSol.steps[guidedAddSubStep - 1].blocksState.ones
                  }
                  hideTotal={!guidedDone}
                  showRegroupCue={!guidedDone && Boolean(guidedOpSol.steps[guidedAddSubStep]?.regrouped)}
                  regroupDirection={guidedOpCfg.op === 'sub' ? 'unbundle' : 'bundle'}
                />
              </div>
            )}

            {tab === 'odd-even' && (
              <div className="flex flex-col items-center gap-3">
                <TenFrameSvg variant="20-frame" countA={guidedOeVal} hideCount={!guidedDone} />
                {!guidedDone && (
                  <div className="flex flex-wrap justify-center gap-3">
                    {(['Even', 'Odd'] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => handleGuidedCheck(choice)}
                        className="min-h-[48px] min-w-[110px] cursor-pointer rounded-xl border-2 border-emerald-500 bg-white px-5 text-sm font-black text-emerald-950 hover:bg-emerald-50"
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'arrays' && (
              <div className="flex flex-col items-center gap-3">
                <Array5x5Board rows={guidedArrR} cols={guidedArrC} hideTotal={!guidedDone} />
              </div>
            )}

            {tab !== 'odd-even' && !guidedDone && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  ref={guidedInputRef}
                  type="text"
                  inputMode="numeric"
                  aria-label="Guided answer"
                  value={guidedInput}
                  onChange={(e) => setGuidedInput(e.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                  placeholder="?"
                  className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-lg font-black text-emerald-950"
                />
                <button
                  type="button"
                  onClick={() => handleGuidedCheck()}
                  className="min-h-[48px] cursor-pointer rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                >
                  Check
                </button>
              </div>
            )}

            {guidedDone && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleNextGuided}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                >
                  <Dices className="h-4 w-4" aria-hidden="true" />
                  <span>Next Problem →</span>
                </button>
              </div>
            )}

            {guidedFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-center ${
                  earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-xs font-bold sm:text-sm'
                } ${
                  guidedFeedback.kind === 'ok'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : guidedFeedback.kind === 'info'
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <span>
                  {guidedFeedback.kind === 'ok' && (
                    <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" aria-hidden="true" />
                  )}
                  {guidedFeedback.text}
                </span>
                <SpeakButton
                  text={guidedFeedback.text}
                  prominent={earlyReaderMode}
                  label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                />
              </div>
            )}
          </div>
        )}

        {/* SPRINT MODE */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'add-sub-1000', 'odd-even', 'arrays'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setSprintFilter(f);
                      handleNextSprint(f);
                    }}
                    aria-pressed={sprintFilter === f}
                    className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                      sprintFilter === f
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {f === 'all'
                      ? 'All Topics'
                      : f === 'add-sub-1000'
                        ? 'Add & Subtract'
                        : f === 'odd-even'
                          ? 'Odd & Even'
                          : 'Arrays'}
                  </button>
                ))}
              </div>
              <SpeakButton
                text={sprintProblem.prompt}
                prominent={earlyReaderMode}
                label={earlyReaderMode ? 'Read to Me' : 'Listen'}
              />
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-4 text-center">
              <p
                className={
                  earlyReaderMode
                    ? 'text-base font-black leading-snug text-slate-900 sm:text-lg'
                    : 'text-base font-black text-slate-900 sm:text-lg'
                }
              >
                {sprintProblem.prompt}
              </p>
            </div>

            {sprintProblem.kind === 'add-sub-1000' && (
              <div className="flex justify-center">
                <BaseTenBlocksSvg
                  hundreds={sprintProblem.solution.initialHundreds}
                  tens={sprintProblem.solution.initialTens}
                  ones={sprintProblem.solution.initialOnes}
                  hideTotal={!sprintSolved}
                />
              </div>
            )}

            {sprintProblem.kind === 'odd-even' && (
              <div className="flex flex-col items-center gap-3">
                <TenFrameSvg variant="20-frame" countA={sprintProblem.n} hideCount={!sprintSolved} />
                {!sprintSolved && (
                  <div className="flex flex-wrap justify-center gap-3">
                    {(['Even', 'Odd'] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => handleSprintCheck(choice)}
                        className="min-h-[48px] min-w-[110px] cursor-pointer rounded-xl border-2 border-emerald-500 bg-white px-5 text-sm font-black text-emerald-950 hover:bg-emerald-50"
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {sprintProblem.kind === 'arrays' && (
              <div className="flex justify-center">
                <Array5x5Board
                  rows={sprintProblem.rows}
                  cols={sprintProblem.cols}
                  hideTotal={!sprintSolved}
                />
              </div>
            )}

            {!sprintSolved && sprintProblem.kind !== 'odd-even' && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  ref={sprintInputRef}
                  type="text"
                  inputMode="numeric"
                  aria-label="Sprint answer"
                  value={sprintInput}
                  onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                  placeholder="?"
                  className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-lg font-black text-emerald-950"
                />
                <button
                  type="button"
                  onClick={() => handleSprintCheck()}
                  className="min-h-[48px] cursor-pointer rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                >
                  Check
                </button>
              </div>
            )}

            {sprintSolved && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => handleNextSprint()}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800"
                >
                  <Dices className="h-4 w-4" aria-hidden="true" />
                  <span>Next Problem →</span>
                </button>
              </div>
            )}

            {sprintFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-center ${
                  earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-xs font-bold sm:text-sm'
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
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
