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
import {
  AnalogClockK2Svg,
  CoinsTraySvg,
  ShapePartitionSvg,
  type Shape2DKind,
  type UsCoinKind,
} from '../../components/manipulatives/index.ts';
import type { KeypadKey } from '../../context/ClassroomContext.tsx';
import { useClassroom } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  EQUAL_SHARES_PRESETS,
  G2_SHAPES,
  MONEY_PRESETS,
  TIME_5MIN_PRESETS,
  buildMoneyDemoSteps,
  buildShapesSharesDemoSteps,
  buildTime5MinDemoSteps,
  computeMoneyTotalCents,
  formatCentsAsDollarsOrCents,
  formatTime5Min,
  generateG2Unit6SprintProblem,
  getEqualSharesFeedback,
  getMoneyFeedback,
  getTime5MinFeedback,
  type BillKind,
  type G2ShapeSpec,
  type G2Unit6SprintProblem,
  type G2Unit6Tab,
  type Meridiem,
} from '../../math/g2GeometryTimeMoney.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { DollarBillsTray } from './components/DollarBillsTray.tsx';
import { PolygonAttributeSvg } from './components/PolygonAttributeSvg.tsx';
import { buildG2GeometryTimeMoneyWorksheet } from './worksheet.ts';

interface GeometryTimeMoneyStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Hour / Coins', swatchClass: 'role-amber' },
  { label: 'Minute / Face', swatchClass: 'role-indigo' },
  { label: 'Bills / Total', swatchClass: 'role-emerald' },
  { label: 'Shaded Share', swatchClass: 'role-rose' },
];

const TABS: ReadonlyArray<{ id: G2Unit6Tab; label: string }> = [
  { id: 'time', label: 'Time (Nearest 5 Min)' },
  { id: 'money', label: 'Coins & Bills' },
  { id: 'shapes-shares', label: 'Shapes & Equal Shares' },
];

function parseTab(raw?: string): G2Unit6Tab {
  if (raw === 'time' || raw === 'money' || raw === 'shapes-shares') return raw;
  return 'time';
}

const GUIDED_TIME_POOL = TIME_5MIN_PRESETS;
const GUIDED_MONEY_POOL = MONEY_PRESETS;
const GUIDED_SHARES_POOL = EQUAL_SHARES_PRESETS;

export function GeometryTimeMoneyStudio({ params, updateParams }: GeometryTimeMoneyStudioProps) {
  // Tab 1: Time state
  const [clockHour, setClockHour] = useState<number>(8);
  const [clockMinute, setClockMinute] = useState<number>(15);
  const [meridiem, setMeridiem] = useState<Meridiem>('a.m.');
  const [timeDraft, setTimeDraft] = useState<string>('8:15');
  const [timeErr, setTimeErr] = useState<string | null>(null);

  // Tab 2: Money state
  const [coins, setCoins] = useState<UsCoinKind[]>(['quarter', 'quarter', 'dime', 'nickel', 'penny', 'penny']);
  const [bills, setBills] = useState<BillKind[]>([]);

  // Tab 3: Shapes & Equal shares state
  const [selectedShapeSpec, setSelectedShapeSpec] = useState<G2ShapeSpec>(G2_SHAPES[1]);
  const [shareShape, setShareShape] = useState<Shape2DKind>('rectangle');
  const [shareParts, setShareParts] = useState<2 | 3 | 4>(3);
  const [shadedParts, setShadedParts] = useState<number>(2);

  // Guided state
  const [guidedIdx, setGuidedIdx] = useState<number>(0);
  const [guidedInput, setGuidedInput] = useState<string>('');
  const [guidedShowStep, setGuidedShowStep] = useState<boolean>(false);
  const [guidedDone, setGuidedDone] = useState<boolean>(false);
  const [guidedFeedback, setGuidedFeedback] = useState<{
    kind: 'ok' | 'err' | 'info';
    text: string;
  } | null>(null);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintFilter, setSprintFilter] = useState<'all' | G2Unit6Tab>('all');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G2Unit6SprintProblem>(() =>
    generateG2Unit6SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);
  const sprintCheckLockRef = useRef(false);
  const [sprintFeedback, setSprintFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Demo derivations
  const timeDemoSteps = useMemo(
    () => buildTime5MinDemoSteps(clockHour, clockMinute, meridiem),
    [clockHour, clockMinute, meridiem]
  );
  const moneyDemoSteps = useMemo(() => buildMoneyDemoSteps(coins, bills), [coins, bills]);
  const sharesDemoSteps = useMemo(
    () => buildShapesSharesDemoSteps(shareShape, shareParts, shadedParts),
    [shareShape, shareParts, shadedParts]
  );

  const currentTabFromParams = parseTab(params.tab);
  const demoStepCount =
    currentTabFromParams === 'time'
      ? timeDemoSteps.length
      : currentTabFromParams === 'money'
        ? moneyDemoSteps.length
        : sharesDemoSteps.length;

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
  } = useStudioShell<G2Unit6Tab>({
    grade: 2,
    params,
    updateParams,
    buildWorksheet: buildG2GeometryTimeMoneyWorksheet,
    defaultMode: 'explore',
    defaultTab: 'time',
    parseTab,
    demoStepCount,
    keypadHandler:
      activeModeFromParams === 'guided' || activeModeFromParams === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  const totalCents = useMemo(() => computeMoneyTotalCents(coins, bills), [coins, bills]);
  const totalFormatted = useMemo(() => formatCentsAsDollarsOrCents(totalCents), [totalCents]);

  const guidedTime = GUIDED_TIME_POOL[guidedIdx % GUIDED_TIME_POOL.length];
  const guidedMoney = GUIDED_MONEY_POOL[guidedIdx % GUIDED_MONEY_POOL.length];
  const guidedShare = GUIDED_SHARES_POOL[guidedIdx % GUIDED_SHARES_POOL.length];

  const activeTimeDemo = timeDemoSteps[Math.min(demoStep, timeDemoSteps.length - 1)] ?? timeDemoSteps[0];
  const activeMoneyDemo = moneyDemoSteps[Math.min(demoStep, moneyDemoSteps.length - 1)] ?? moneyDemoSteps[0];
  const activeShareDemo = sharesDemoSteps[Math.min(demoStep, sharesDemoSteps.length - 1)] ?? sharesDemoSteps[0];

  const activeSpeechText = useMemo(() => {
    if (mode === 'explore') {
      if (tab === 'time') {
        return `The clock shows ${formatTime5Min(clockHour, clockMinute)} ${meridiem}.`;
      }
      if (tab === 'money') {
        return `Total money is ${totalFormatted}.`;
      }
      return `${selectedShapeSpec.name}: ${selectedShapeSpec.description} Equal shares: ${shadedParts} of ${shareParts} ${
        shareParts === 2 ? 'halves' : shareParts === 3 ? 'thirds' : 'fourths'
      }.`;
    }
    if (mode === 'demo') {
      if (tab === 'time') return `Step ${activeTimeDemo.stepNumber}: ${activeTimeDemo.title}. ${activeTimeDemo.narration}`;
      if (tab === 'money') return `Step ${activeMoneyDemo.stepNumber}: ${activeMoneyDemo.title}. ${activeMoneyDemo.narration}`;
      return `Step ${activeShareDemo.stepNumber}: ${activeShareDemo.title}. ${activeShareDemo.narration}`;
    }
    if (mode === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (tab === 'time') return `Read the clock for ${guidedTime.context}. Type the time like 8:15.`;
      if (tab === 'money') return `Count all bills and coins to buy the ${guidedMoney.itemLabel}.`;
      return `This ${guidedShare.shape} is cut into ${guidedShare.parts} equal shares. What are the equal shares called?`;
    }
    return sprintFeedback?.text ?? sprintProblem.prompt;
  }, [
    mode,
    tab,
    clockHour,
    clockMinute,
    meridiem,
    totalFormatted,
    selectedShapeSpec,
    shadedParts,
    shareParts,
    activeTimeDemo,
    activeMoneyDemo,
    activeShareDemo,
    guidedFeedback,
    guidedTime,
    guidedMoney,
    guidedShare,
    sprintFeedback,
    sprintProblem.prompt,
  ]);
  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  const resetGuided = useCallback(() => {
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
      setSprintProblem((prev) => generateG2Unit6SprintProblem(tab, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  const handleTabChange = (nextTab: G2Unit6Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    resetGuided();
    if (nextTab !== 'time') {
      // keep state tidy
    }
    if (mode === 'sprint') {
      sprintCheckLockRef.current = false;
      setSprintFilter(nextTab);
      setSprintProblem((prev) => generateG2Unit6SprintProblem(nextTab, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
    }
  };

  // Interactive clock step handler
  const handleStepMinutes = (delta: number) => {
    playSound('click');
    const totalMins = ((clockHour % 12) * 60 + clockMinute + delta + 720) % 720;
    const nextH = Math.floor(totalMins / 60) === 0 ? 12 : Math.floor(totalMins / 60);
    const nextM = totalMins % 60;
    setClockHour(nextH);
    setClockMinute(nextM);
    setTimeDraft(formatTime5Min(nextH, nextM));
    setTimeErr(null);
    setDemoStep(0);
  };

  const handleLoadTimeCustom = () => {
    const match = /^(\d{1,2})\s*[:.]\s*(\d{2})$/.exec(timeDraft.trim());
    if (!match) {
      playSound('nudge');
      setTimeErr('Enter time as H:MM with minutes in 5-minute steps (e.g., 10:35).');
      return;
    }
    const h = Number.parseInt(match[1], 10);
    const m = Number.parseInt(match[2], 10);
    if (h < 1 || h > 12 || m < 0 || m > 59 || m % 5 !== 0) {
      playSound('nudge');
      setTimeErr('Hour must be 1–12 and minutes must be a multiple of 5 (00, 05, 10, ..., 55).');
      return;
    }
    playSound('click');
    setClockHour(h);
    setClockMinute(m);
    setTimeErr(null);
    setDemoStep(0);
    setAutoPlay(false);
  };

  // Guided handlers
  const handleGuidedCheck = useCallback(
    (overrideGuess?: string) => {
      if (guidedDone) return;
      const guess = overrideGuess ?? guidedInput;

      if (tab === 'time') {
        const fb = getTime5MinFeedback(guess, guidedTime.hour, guidedTime.minute);
        if (fb.ok) {
          playSound('complete');
          setGuidedDone(true);
          setGuidedFeedback({ kind: 'ok', text: `${fb.message} (${guidedTime.meridiem})` });
        } else {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: fb.message });
        }
        return;
      }

      if (tab === 'money') {
        const fb = getMoneyFeedback(guess, guidedMoney.coins, guidedMoney.bills);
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

      const fb = getEqualSharesFeedback(guess, guidedShare.shareName, guidedShare.parts);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ kind: 'ok', text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
    },
    [guidedDone, guidedInput, tab, guidedTime, guidedMoney, guidedShare, playSound]
  );

  const handleNextGuided = () => {
    playSound('click');
    setGuidedIdx((i) => i + 1);
    resetGuided();
  };

  const guidedStepTipText = useMemo(() => {
    if (tab === 'time') {
      return 'Read the short amber hour hand first (if it is between two numbers, pick the smaller/earlier hour). Then count by 5s from 12 to the long indigo minute hand.';
    }
    if (tab === 'money') {
      return 'Count dollar bills first ($1 = 100¢), then quarters (25¢), dimes (10¢), nickels (5¢), and pennies (1¢).';
    }
    return 'Count how many equal-sized parts make the whole shape: 2 equal parts = halves, 3 equal parts = thirds, 4 equal parts = fourths.';
  }, [tab]);

  // Sprint handlers
  const handleSprintCheck = useCallback(
    (overrideGuess?: string) => {
      if (sprintCheckLockRef.current || sprintSolved) return;
      const guess = overrideGuess ?? sprintInput;

      let fb;
      if (sprintProblem.kind === 'time') {
        fb = getTime5MinFeedback(guess, sprintProblem.hour, sprintProblem.minute);
      } else if (sprintProblem.kind === 'money') {
        fb = getMoneyFeedback(guess, sprintProblem.coins, sprintProblem.bills);
      } else if (sprintProblem.subKind === 'shape-sides' && sprintProblem.shapeSpec) {
        const cleaned = guess.trim();
        if (!/^\d+$/.test(cleaned)) {
          fb = { ok: false, kind: 'invalid', message: 'Enter a whole number for the number of sides.' };
        } else {
          const val = Number.parseInt(cleaned, 10);
          fb =
            val === sprintProblem.shapeSpec.sides
              ? { ok: true, kind: 'correct', message: sprintProblem.explanation }
              : {
                  ok: false,
                  kind: 'wrong',
                  message: `Count each straight side of the ${sprintProblem.shapeSpec.name.toLowerCase()} carefully.`,
                };
        }
      } else {
        fb = getEqualSharesFeedback(
          guess,
          sprintProblem.shareName ?? 'halves',
          sprintProblem.parts ?? 2
        );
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
    [sprintSolved, sprintInput, sprintProblem, playSound]
  );

  const handleNextSprint = useCallback(
    (nextFilter: 'all' | G2Unit6Tab = sprintFilter) => {
      playSound('click');
      sprintCheckLockRef.current = false;
      setSprintProblem((prev) => generateG2Unit6SprintProblem(nextFilter, Math.random, prev.key));
      setSprintInput('');
      setSprintSolved(false);
      setSprintFeedback(null);
      window.setTimeout(() => sprintInputRef.current?.focus(), 20);
    },
    [sprintFilter, playSound]
  );

  // Sync keypad
  useEffect(() => {
    if (mode === 'guided' && !guidedDone && tab !== 'shapes-shares') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else setGuidedInput((v) => (v.length < 6 ? v + key : v));
      };
      return;
    }
    if (
      mode === 'sprint' &&
      !sprintSolved &&
      !(sprintProblem.kind === 'shapes-shares' && sprintProblem.subKind === 'equal-shares')
    ) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else setSprintInput((v) => (v.length < 6 ? v + key : v));
      };
      return;
    }
    keypadActionRef.current = null;
  }, [mode, guidedDone, tab, sprintSolved, sprintProblem, handleGuidedCheck, handleSprintCheck]);

  const storySpec = useMemo(() => {
    if (tab === 'time') {
      const p = mode === 'guided' ? guidedTime : { hour: clockHour, minute: clockMinute, context: 'Reading Circle' };
      return buildWordProblem({
        kind: 'g2-geometry-time-money',
        sub: 'time',
        label: p.context,
        valueA: p.hour,
        valueB: p.minute,
      });
    }
    if (tab === 'money') {
      const cents =
        mode === 'guided'
          ? computeMoneyTotalCents(guidedMoney.coins, guidedMoney.bills)
          : totalCents;
      const label = mode === 'guided' ? guidedMoney.itemLabel : 'notebook';
      return buildWordProblem({
        kind: 'g2-geometry-time-money',
        sub: 'money',
        label,
        valueA: Math.max(1, cents),
      });
    }
    const shape = mode === 'guided' ? guidedShare.shape : shareShape;
    const parts = mode === 'guided' ? guidedShare.parts : shareParts;
    const shaded = mode === 'guided' ? guidedShare.shadedParts : shadedParts;
    return buildWordProblem({
      kind: 'g2-geometry-time-money',
      sub: 'shares',
      label: shape,
      valueA: parts,
      valueB: shaded,
    });
  }, [tab, mode, guidedTime, clockHour, clockMinute, guidedMoney, totalCents, guidedShare, shareShape, shareParts, shadedParts]);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-white">
            Grade 2 · Unit 6
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            2.G.A.1–3 · 2.MD.C.7–8
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Shapes, Time &amp; Money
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
          title="Shapes, Time & Money Tips"
          steps={[
            {
              label: 'Time to 5 minutes',
              detail: 'Read the short hour hand first, then count by 5s from 12 to the long minute hand.',
              roleClass: 'role-indigo',
            },
            {
              label: 'Coins & bills',
              detail: 'Sort from greatest to least: $1 bills, quarters (25¢), dimes (10¢), nickels (5¢), pennies (1¢).',
              roleClass: 'role-amber',
            },
            {
              label: 'Equal shares',
              detail: 'Partition shapes into equal-area halves (2), thirds (3), or fourths (4).',
              roleClass: 'role-rose',
            },
          ]}
          commonMistake="A dime (10¢) is smaller in size than a nickel (5¢), so always check the value, not the size!"
        />
        <StoryContextCard className="mb-3" problem={storySpec} />
      </div>

      {mode !== 'sprint' && (
        <div
          role="tablist"
          aria-label="Shapes, time, and money topics"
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
            {tab === 'time' && (
              <div className="grid gap-4 @min-[768px]:grid-cols-[auto_minmax(0,1fr)] @min-[768px]:items-start">
                <div className="flex justify-center">
                  <AnalogClockK2Svg
                    hour={clockHour}
                    minute={clockMinute}
                    precision="5-min"
                    interactive
                    onStepMinutes={handleStepMinutes}
                  />
                </div>
                <div className="min-w-0 space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tabular-nums text-2xl font-black text-indigo-950">
                      {formatTime5Min(clockHour, clockMinute)} {meridiem}
                    </span>
                    <SpeakButton
                      text={activeSpeechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(['a.m.', 'p.m.'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setMeridiem(m);
                        }}
                        aria-pressed={meridiem === m}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 text-xs font-extrabold ${
                          meridiem === m
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                        }`}
                      >
                        {m} ({m === 'a.m.' ? 'Morning' : 'Afternoon / Night'})
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {TIME_5MIN_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setClockHour(p.hour);
                          setClockMinute(p.minute);
                          setMeridiem(p.meridiem);
                          setTimeDraft(formatTime5Min(p.hour, p.minute));
                          setTimeErr(null);
                        }}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-emerald-50"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="time-custom" className="block text-xs font-extrabold text-slate-700">
                      Set custom 5-minute time (e.g., 10:35):
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="time-custom"
                        type="text"
                        inputMode="numeric"
                        value={timeDraft}
                        onChange={(e) => setTimeDraft(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleLoadTimeCustom()}
                        className="tabular-nums min-h-[44px] w-28 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-sm font-bold"
                      />
                      <button
                        type="button"
                        onClick={handleLoadTimeCustom}
                        className="min-h-[44px] cursor-pointer rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800"
                      >
                        Set Clock
                      </button>
                    </div>
                    {timeErr && <p className="text-xs font-bold text-rose-700">{timeErr}</p>}
                  </div>
                </div>
              </div>
            )}

            {tab === 'money' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                  <div className="flex flex-wrap gap-1.5">
                    {MONEY_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setCoins([...p.coins]);
                          setBills([...p.bills]);
                        }}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold tabular-nums text-slate-800 hover:bg-emerald-50"
                      >
                        {p.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setCoins([]);
                        setBills([]);
                      }}
                      className="min-h-[44px] cursor-pointer rounded-xl border border-rose-300 bg-rose-50 px-3 text-xs font-extrabold text-rose-900 hover:bg-rose-100"
                    >
                      Clear Tray
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`tabular-nums rounded-xl border border-emerald-400 bg-emerald-100 px-3 py-1.5 text-emerald-950 ${
                        earlyReaderMode ? 'text-base font-black leading-snug sm:text-lg' : 'text-sm font-black'
                      }`}
                    >
                      Total: {totalFormatted} ({totalCents}¢)
                    </span>
                    <SpeakButton
                      text={activeSpeechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                </div>

                <div className="grid gap-4 @min-[900px]:grid-cols-2">
                  <DollarBillsTray
                    bills={bills}
                    interactive
                    onAddBill={(b) => {
                      if (totalCents + b * 100 > 5000) return;
                      playSound('click');
                      setBills((prev) => [...prev, b]);
                    }}
                    onRemoveBill={(idx) => {
                      playSound('click');
                      setBills((prev) => prev.filter((_, i) => i !== idx));
                    }}
                  />
                  <CoinsTraySvg
                    coins={coins}
                    interactive
                    onAddCoin={(c) => {
                      if (coins.length >= 16) return;
                      playSound('click');
                      setCoins((prev) => [...prev, c]);
                    }}
                    onToggleCoin={(idx) => {
                      playSound('click');
                      setCoins((prev) => prev.filter((_, i) => i !== idx));
                    }}
                  />
                </div>
              </div>
            )}

            {tab === 'shapes-shares' && (
              <div className="grid gap-4 @min-[900px]:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
                      2D &amp; 3D Shape Attributes
                    </span>
                    <SpeakButton
                      text={selectedShapeSpec.description}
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
                    {selectedShapeSpec.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {G2_SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSelectedShapeSpec(s);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                          selectedShapeSpec.id === s.id
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                        }`}
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-center">
                    <PolygonAttributeSvg shape={selectedShapeSpec} />
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
                      Equal Shares (Halves, Thirds, Fourths)
                    </span>
                    <SpeakButton
                      text={activeSpeechText}
                      prominent={earlyReaderMode}
                      label={earlyReaderMode ? 'Read to Me' : 'Listen'}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['circle', 'rectangle', 'square'] as const).map((sh) => (
                      <button
                        key={sh}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setShareShape(sh);
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold capitalize ${
                          shareShape === sh
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-emerald-50'
                        }`}
                      >
                        {sh}
                      </button>
                    ))}
                    {([2, 3, 4] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setShareParts(p);
                          setShadedParts((prev) => Math.min(p, Math.max(1, prev)));
                        }}
                        className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-extrabold ${
                          shareParts === p
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-[var(--border-warm)] bg-white text-slate-800 hover:bg-rose-50'
                        }`}
                      >
                        {p === 2 ? 'Halves (2)' : p === 3 ? 'Thirds (3)' : 'Fourths (4)'}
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
                  {tab === 'time'
                    ? activeTimeDemo.title
                    : tab === 'money'
                      ? activeMoneyDemo.title
                      : activeShareDemo.title}
                </div>
                <p
                  className={`mt-0.5 ${
                    earlyReaderMode
                      ? 'text-base font-black leading-snug text-indigo-950 sm:text-lg'
                      : 'text-sm font-bold text-indigo-950'
                  }`}
                >
                  {tab === 'time'
                    ? activeTimeDemo.narration
                    : tab === 'money'
                      ? activeMoneyDemo.narration
                      : activeShareDemo.narration}
                </p>
              </div>
              <SpeakButton
                text={activeSpeechText}
                prominent={earlyReaderMode}
                label={earlyReaderMode ? 'Read to Me' : 'Listen'}
              />
            </div>

            {tab === 'time' && (
              <div className="flex flex-col items-center gap-3">
                <AnalogClockK2Svg
                  hour={clockHour}
                  minute={clockMinute}
                  precision="5-min"
                  hideDigital={!activeTimeDemo.revealDigital}
                />
              </div>
            )}

            {tab === 'money' && (
              <div className="grid gap-4 @min-[900px]:grid-cols-2">
                <DollarBillsTray bills={bills} hideTotal={!activeMoneyDemo.revealTotal} />
                <CoinsTraySvg coins={coins} hideTotal={!activeMoneyDemo.revealTotal} />
              </div>
            )}

            {tab === 'shapes-shares' && (
              <div className="flex justify-center">
                <ShapePartitionSvg
                  shape={shareShape}
                  parts={shareParts}
                  shadedParts={shadedParts}
                  hideFraction={!activeShareDemo.revealFraction}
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
                  {tab === 'time' &&
                    `Read the analog clock for ${guidedTime.context}. Type the time (like 8:15).`}
                  {tab === 'money' &&
                    `Count all bills and coins for the ${guidedMoney.itemLabel}. Enter cents (e.g., 67) or dollars (e.g., $1.35).`}
                  {tab === 'shapes-shares' &&
                    `This ${guidedShare.shape} is cut into ${guidedShare.parts} equal shares. What are the equal shares called?`}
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

            {tab === 'time' && (
              <div className="flex flex-col items-center gap-3">
                <AnalogClockK2Svg
                  hour={guidedTime.hour}
                  minute={guidedTime.minute}
                  precision="5-min"
                  hideDigital={!guidedDone}
                />
              </div>
            )}

            {tab === 'money' && (
              <div className="grid gap-4 @min-[900px]:grid-cols-2">
                {guidedMoney.bills.length > 0 && (
                  <DollarBillsTray bills={guidedMoney.bills} hideTotal={!guidedDone} />
                )}
                <CoinsTraySvg
                  coins={guidedMoney.coins}
                  hideTotal={!guidedDone}
                  className={guidedMoney.bills.length === 0 ? '@min-[900px]:col-span-2 mx-auto' : ''}
                />
              </div>
            )}

            {tab === 'shapes-shares' && (
              <div className="flex flex-col items-center gap-3">
                <ShapePartitionSvg
                  shape={guidedShare.shape}
                  parts={guidedShare.parts}
                  shadedParts={guidedShare.shadedParts}
                  hideFraction={!guidedDone}
                />
                {!guidedDone && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {(['halves', 'thirds', 'fourths'] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => handleGuidedCheck(choice)}
                        className="min-h-[48px] cursor-pointer rounded-xl border-2 border-emerald-500 bg-white px-4 text-sm font-extrabold capitalize text-emerald-950 hover:bg-emerald-50"
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab !== 'shapes-shares' && !guidedDone && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  ref={guidedInputRef}
                  type="text"
                  inputMode="numeric"
                  aria-label="Guided answer"
                  value={guidedInput}
                  onChange={(e) => setGuidedInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                  placeholder={tab === 'time' ? '?:??' : '?'}
                  className="tabular-nums min-h-[48px] w-32 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-lg font-black text-emerald-950"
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
                {(['all', 'time', 'money', 'shapes-shares'] as const).map((f) => (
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
                      : f === 'time'
                        ? 'Time'
                        : f === 'money'
                          ? 'Money'
                          : 'Shapes & Shares'}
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

            {sprintProblem.kind === 'time' && (
              <div className="flex justify-center">
                <AnalogClockK2Svg
                  hour={sprintProblem.hour}
                  minute={sprintProblem.minute}
                  precision="5-min"
                  hideDigital={!sprintSolved}
                />
              </div>
            )}

            {sprintProblem.kind === 'money' && (
              <div className="flex flex-wrap justify-center gap-3">
                {sprintProblem.bills.length > 0 && (
                  <DollarBillsTray bills={sprintProblem.bills} hideTotal={!sprintSolved} />
                )}
                <CoinsTraySvg coins={sprintProblem.coins} hideTotal={!sprintSolved} />
              </div>
            )}

            {sprintProblem.kind === 'shapes-shares' && sprintProblem.subKind === 'shape-sides' && sprintProblem.shapeSpec && (
              <div className="flex justify-center">
                <PolygonAttributeSvg shape={sprintProblem.shapeSpec} hideCounts={!sprintSolved} />
              </div>
            )}

            {sprintProblem.kind === 'shapes-shares' && sprintProblem.subKind === 'equal-shares' && sprintProblem.shape2D && (
              <div className="flex flex-col items-center gap-3">
                <ShapePartitionSvg
                  shape={sprintProblem.shape2D}
                  parts={sprintProblem.parts ?? 2}
                  shadedParts={sprintProblem.shadedParts ?? 1}
                  hideFraction={!sprintSolved}
                />
                {!sprintSolved && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {(['halves', 'thirds', 'fourths'] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => handleSprintCheck(choice)}
                        className="min-h-[48px] cursor-pointer rounded-xl border-2 border-emerald-500 bg-white px-4 text-sm font-extrabold capitalize text-emerald-950 hover:bg-emerald-50"
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!sprintSolved &&
              !(sprintProblem.kind === 'shapes-shares' && sprintProblem.subKind === 'equal-shares') && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <input
                    ref={sprintInputRef}
                    type="text"
                    inputMode="numeric"
                    aria-label="Sprint answer"
                    value={sprintInput}
                    onChange={(e) => setSprintInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                    placeholder={sprintProblem.kind === 'time' ? '?:??' : '?'}
                    className="tabular-nums min-h-[48px] w-32 rounded-xl border-2 border-dashed border-emerald-400/80 bg-emerald-50 px-3 text-center text-lg font-black text-emerald-950"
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
