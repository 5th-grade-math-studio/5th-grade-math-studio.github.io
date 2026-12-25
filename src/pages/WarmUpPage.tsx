import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ClipboardCheck,
  Compass,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  Play,
  Presentation,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Timer,
  Zap,
} from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton.tsx';
import { WarmUpVisualBoard } from '../components/warmUp/WarmUpVisualBoard.tsx';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { GRADE_ACCENTS, GRADE_LIST, formatGradeLabel, formatGradeParam, getGradeCurriculum } from '../data/curriculum.ts';
import {
  WARM_UP_DURATIONS,
  WARM_UP_ROUTINES,
  computeTimerBarWidth,
  createWarmUpTimerState,
  formatWarmUpTimer,
  getExitTicketTopicForWarmUp,
  getWarmUpBatchPrompt,
  getWarmUpBatchPrompts,
  getWarmUpPrompts,
  parseWarmUpBatchSeed,
  parseWarmUpDuration,
  parseWarmUpGrade,
  parseWarmUpRoutine,
  parseWarmUpUnit,
  parseWarmUpVariation,
  pickNextWarmUpSeed,
  resetWarmUpTimer,
  startOrPauseWarmUpTimer,
  tickWarmUpTimer,
  type WarmUpDurationMinutes,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpRoutine,
  type WarmUpTimerState,
  type WarmUpUnitNumber,
} from '../math/warmUp.ts';
import { stopSpeaking } from '../utils/speech.ts';

export interface WarmUpPageProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
  onNavigate: (path: string, params?: Record<string, string>) => void;
}

export interface WarmUpRouteState {
  grade: WarmUpGrade;
  unitNumber: WarmUpUnitNumber;
  routine: WarmUpRoutine;
  variationIndex: number;
  durationMinutes: WarmUpDurationMinutes;
  syncKey: string;
}

export type WarmUpRouteSyncResult =
  | { shouldSync: false; nextSyncKey: string }
  | ({
      shouldSync: true;
      nextSyncKey: string;
    } & Omit<WarmUpRouteState, 'syncKey'>);

function buildWarmUpSyncKey(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  variationIndex: number,
  durationMinutes: WarmUpDurationMinutes
): string {
  return `${grade}|${unitNumber}|${routine}|${variationIndex}|${durationMinutes}`;
}

export function parseWarmUpRouteState(
  params: Record<string, string | undefined>
): WarmUpRouteState {
  const grade = parseWarmUpGrade(params.grade);
  const unitNumber = parseWarmUpUnit(params.unit);
  const routine = parseWarmUpRoutine(params.routine);
  const promptCount = getWarmUpPrompts(grade, unitNumber, routine).length;
  const variationIndex = parseWarmUpVariation(params.v, promptCount);
  const durationMinutes = parseWarmUpDuration(params.t);
  return {
    grade,
    unitNumber,
    routine,
    variationIndex,
    durationMinutes,
    syncKey: buildWarmUpSyncKey(grade, unitNumber, routine, variationIndex, durationMinutes),
  };
}

export function resolveWarmUpRouteSync(
  params: Record<string, string | undefined>,
  lastAppliedSyncKey: string
): WarmUpRouteSyncResult {
  const incoming = parseWarmUpRouteState(params);
  if (incoming.syncKey === lastAppliedSyncKey) {
    return { shouldSync: false, nextSyncKey: lastAppliedSyncKey };
  }
  return {
    shouldSync: true,
    nextSyncKey: incoming.syncKey,
    grade: incoming.grade,
    unitNumber: incoming.unitNumber,
    routine: incoming.routine,
    variationIndex: incoming.variationIndex,
    durationMinutes: incoming.durationMinutes,
  };
}

export function buildWarmUpSpeechText(prompt: WarmUpPrompt, revealed: boolean): string {
  const parts: string[] = [
    `${prompt.headline}.`,
    prompt.stimulus,
  ];

  if (prompt.wodbItems) {
    for (const item of prompt.wodbItems) {
      parts.push(`Option ${item.label}: ${item.display}${item.sublabel ? `, ${item.sublabel}` : ''}.`);
    }
  }

  if (prompt.talkQuestions.length > 0) {
    parts.push(`Discussion questions: ${prompt.talkQuestions.join(' ')}`);
  }

  if (revealed) {
    parts.push(`Answer: ${prompt.revealAnswer}.`);
    if (prompt.wodbItems) {
      for (const item of prompt.wodbItems) {
        parts.push(`Why ${item.label} is unique: ${item.whyUnique}`);
      }
    } else if (prompt.revealStrategies.length > 0) {
      parts.push(`Strategies: ${prompt.revealStrategies.join(' ')}`);
    }
  }

  return parts.join(' ');
}

export function WarmUpPage({ params, updateParams, onNavigate }: WarmUpPageProps) {
  const { playSound, setActiveSpeechText } = useClassroom();

  const initialRoute = parseWarmUpRouteState(params);
  const initialBatchSeed = parseWarmUpBatchSeed(params.b);
  const initialBatchCount = getWarmUpBatchPrompts(
    initialRoute.grade,
    initialRoute.unitNumber,
    initialRoute.routine,
    initialBatchSeed
  ).length;
  const initialVariationIndex = parseWarmUpVariation(params.v, initialBatchCount);
  const [grade, setGrade] = useState<WarmUpGrade>(() => initialRoute.grade);
  const [unitNumber, setUnitNumber] = useState<WarmUpUnitNumber>(() => initialRoute.unitNumber);
  const [routine, setRoutine] = useState<WarmUpRoutine>(() => initialRoute.routine);
  const [variationIndex, setVariationIndex] = useState<number>(() => initialVariationIndex);
  const [batchSeed, setBatchSeed] = useState<number>(() => initialBatchSeed);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [timerState, setTimerState] = useState<WarmUpTimerState>(() =>
    createWarmUpTimerState(initialRoute.durationMinutes)
  );

  const lastAppliedSyncKeyRef = useRef<string>(initialRoute.syncKey);
  const lastAppliedBatchSeedRef = useRef<number>(initialBatchSeed);

  useEffect(() => {
    const routeParams = {
      grade: params.grade,
      unit: params.unit,
      routine: params.routine,
      v: params.v,
      t: params.t,
    };
    const syncResult = resolveWarmUpRouteSync(routeParams, lastAppliedSyncKeyRef.current);
    const incomingBatchSeed = parseWarmUpBatchSeed(params.b);
    const batchChanged = incomingBatchSeed !== lastAppliedBatchSeedRef.current;

    if (!syncResult.shouldSync && !batchChanged) return;

    if (syncResult.shouldSync) {
      const batchPromptCount = getWarmUpBatchPrompts(
        syncResult.grade,
        syncResult.unitNumber,
        syncResult.routine,
        incomingBatchSeed
      ).length;
      lastAppliedSyncKeyRef.current = syncResult.nextSyncKey;
      lastAppliedBatchSeedRef.current = incomingBatchSeed;
      setGrade(syncResult.grade);
      setUnitNumber(syncResult.unitNumber);
      setRoutine(syncResult.routine);
      setBatchSeed(incomingBatchSeed);
      setVariationIndex(parseWarmUpVariation(params.v, batchPromptCount));
      setRevealed(false);
      setTimerState(createWarmUpTimerState(syncResult.durationMinutes));
      return;
    }

    const incomingRoute = parseWarmUpRouteState(routeParams);
    const batchPromptCount = getWarmUpBatchPrompts(
      incomingRoute.grade,
      incomingRoute.unitNumber,
      incomingRoute.routine,
      incomingBatchSeed
    ).length;
    lastAppliedBatchSeedRef.current = incomingBatchSeed;
    setBatchSeed(incomingBatchSeed);
    setVariationIndex(parseWarmUpVariation(params.v, batchPromptCount));
    setRevealed(false);
  }, [params.grade, params.unit, params.routine, params.v, params.t, params.b]);

  // Silent visual countdown — strictly zero Web Audio / playSound calls on tick or completion
  useEffect(() => {
    if (!timerState.running) return;
    const intervalId = window.setInterval(() => {
      setTimerState((prev) => tickWarmUpTimer(prev));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [timerState.running]);

  const curriculum = getGradeCurriculum(grade) ?? GRADE_LIST[0];
  const activeUnit = useMemo(
    () => curriculum.units.find((u) => u.unitNumber === unitNumber) ?? curriculum.units[0],
    [curriculum.units, unitNumber]
  );

  const prompts = useMemo(
    () => getWarmUpBatchPrompts(grade, unitNumber, routine, batchSeed),
    [grade, unitNumber, routine, batchSeed]
  );
  const activePrompt = useMemo(
    () => getWarmUpBatchPrompt(grade, unitNumber, routine, variationIndex, batchSeed),
    [grade, unitNumber, routine, variationIndex, batchSeed]
  );

  const speechText = useMemo(
    () => buildWarmUpSpeechText(activePrompt, revealed),
    [activePrompt, revealed]
  );

  useEffect(() => {
    setActiveSpeechText(speechText);
  }, [speechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const syncHashParams = useCallback(
    (
      nextGrade: WarmUpGrade,
      nextUnit: WarmUpUnitNumber,
      nextRoutine: WarmUpRoutine,
      nextVariation: number,
      nextDuration: WarmUpDurationMinutes,
      nextBatchSeed: number
    ) => {
      lastAppliedSyncKeyRef.current = buildWarmUpSyncKey(
        nextGrade,
        nextUnit,
        nextRoutine,
        nextVariation,
        nextDuration
      );
      lastAppliedBatchSeedRef.current = nextBatchSeed;
      updateParams({
        grade: formatGradeParam(nextGrade),
        unit: String(nextUnit),
        routine: nextRoutine,
        v: String(nextVariation),
        t: String(nextDuration),
        b: nextBatchSeed > 0 ? String(nextBatchSeed) : undefined,
      });
    },
    [updateParams]
  );

  const handleSelectGrade = (nextGrade: WarmUpGrade) => {
    playSound('click');
    setGrade(nextGrade);
    setVariationIndex(0);
    setBatchSeed(0);
    setRevealed(false);
    syncHashParams(nextGrade, unitNumber, routine, 0, timerState.durationMinutes, 0);
  };

  const handleSelectUnit = (nextUnit: WarmUpUnitNumber) => {
    playSound('click');
    setUnitNumber(nextUnit);
    setVariationIndex(0);
    setBatchSeed(0);
    setRevealed(false);
    syncHashParams(grade, nextUnit, routine, 0, timerState.durationMinutes, 0);
  };

  const handleSelectRoutine = (nextRoutine: WarmUpRoutine) => {
    playSound('click');
    setRoutine(nextRoutine);
    setVariationIndex(0);
    setBatchSeed(0);
    setRevealed(false);
    syncHashParams(grade, unitNumber, nextRoutine, 0, timerState.durationMinutes, 0);
  };

  const handleNextPrompt = () => {
    playSound('click');
    const nextVar = prompts.length > 0 ? (variationIndex + 1) % prompts.length : 0;
    setVariationIndex(nextVar);
    setRevealed(false);
    syncHashParams(grade, unitNumber, routine, nextVar, timerState.durationMinutes, batchSeed);
  };

  const handleSelectDuration = (nextDuration: WarmUpDurationMinutes) => {
    setTimerState((prev) => resetWarmUpTimer(prev, nextDuration));
    syncHashParams(grade, unitNumber, routine, variationIndex, nextDuration, batchSeed);
  };

  const handleGenerateNewBatch = () => {
    playSound('click');
    const nextSeed = pickNextWarmUpSeed(grade, unitNumber, routine, batchSeed, prompts);
    setBatchSeed(nextSeed);
    setVariationIndex(0);
    setRevealed(false);
    syncHashParams(grade, unitNumber, routine, 0, timerState.durationMinutes, nextSeed);
  };

  const handleUseCuratedSet = () => {
    playSound('click');
    setBatchSeed(0);
    setVariationIndex(0);
    setRevealed(false);
    syncHashParams(grade, unitNumber, routine, 0, timerState.durationMinutes, 0);
  };

  const gradeActiveTabCls =
    grade === 0
      ? 'bg-rose-700 hover:bg-rose-800 text-white shadow-xs'
      : grade === 1
        ? 'bg-sky-700 hover:bg-sky-800 text-white shadow-xs'
        : grade === 2
          ? 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs'
          : grade === 3
            ? 'bg-amber-700 hover:bg-amber-800 text-white shadow-xs'
            : grade === 4
              ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
              : 'bg-teal-700 hover:bg-teal-800 text-white shadow-xs';

  const activeRoutineMeta =
    WARM_UP_ROUTINES.find((r) => r.id === routine) ?? WARM_UP_ROUTINES[0];

  const timerBarWidth = computeTimerBarWidth(
    timerState.remainingSeconds,
    timerState.totalSeconds,
    360
  );
  const timerDone = timerState.remainingSeconds === 0;
  const exitTopic = getExitTicketTopicForWarmUp(grade, unitNumber);

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-2.5 py-3 @min-[640px]:space-y-5 @min-[640px]:px-5 @min-[640px]:py-6 xl:max-w-[78rem] 2xl:max-w-[84rem]">
      {/* Top Projector Control Bar: Grade, Unit, Routine + Silent Visual Timer */}
      <section
        aria-label="Daily Warm-Up selector and silent timer"
        className="studio-card rounded-3xl p-4 @min-[640px]:p-5"
      >
        <div className="flex flex-col gap-4 @min-[1024px]:flex-row @min-[1024px]:items-start @min-[1024px]:justify-between">
          {/* Left: Grade & Routine Controls */}
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300 bg-teal-50 px-2.5 py-0.5 text-[11px] font-extrabold text-teal-900">
                <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
                5-Minute Daily Warm-Up · Projector Mode
              </span>
              <span className="role-slate rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-extrabold">
                {activePrompt.standard}
              </span>
            </div>

            {/* Grade Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Grade:
              </span>
              <div
                role="tablist"
                aria-label="Warm-Up grade level"
                className="inline-flex flex-wrap gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
              >
                {GRADE_LIST.filter(
                  (item): item is typeof item & { grade: WarmUpGrade } =>
                    item.grade === 0 || item.grade === 1 || item.grade === 2 || item.grade === 3 || item.grade === 4 || item.grade === 5
                ).map((item) => {
                  const isActive = grade === item.grade;
                  return (
                    <button
                      key={item.grade}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={item.label}
                      title={item.label}
                      onClick={() => handleSelectGrade(item.grade)}
                      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition @min-[640px]:text-sm ${
                        isActive
                          ? `${GRADE_ACCENTS[item.grade].badgeCls} shadow-xs`
                          : 'text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]'
                      }`}
                    >
                      <span className="@min-[640px]:hidden">{item.shortLabel}</span>
                      <span className="hidden @min-[640px]:inline">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unit 1–7 Selector */}
            <div>
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Curriculum Unit (1–7):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {curriculum.units.map((u) => {
                  const isSelected = u.unitNumber === unitNumber;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectUnit(u.unitNumber as WarmUpUnitNumber)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        isSelected
                          ? `border-transparent ${gradeActiveTabCls}`
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <span aria-hidden="true">{u.emoji}</span>
                      <span className="tabular-nums">Unit {u.unitNumber}</span>
                      <span className="hidden @min-[768px]:inline">· {u.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Number Talk Routines */}
            <div>
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Number Talk Routine:
              </div>
              <div
                role="tablist"
                aria-label="Number Talk routine"
                className="grid grid-cols-2 gap-1.5 @min-[640px]:flex @min-[640px]:flex-wrap"
              >
                {WARM_UP_ROUTINES.map((r) => {
                  const isSelected = r.id === routine;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectRoutine(r.id)}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-extrabold transition @min-[640px]:text-sm ${
                        isSelected
                          ? 'border-slate-800 bg-slate-800 text-white shadow-xs'
                          : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]'
                      }`}
                    >
                      <span className="@min-[640px]:hidden">{r.shortLabel}</span>
                      <span className="hidden @min-[640px]:inline">{r.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Silent Visual Countdown Timer */}
          <aside
            aria-label="Silent visual timer"
            className="w-full shrink-0 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5 @min-[1024px]:w-80"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-[var(--ink)]">
                <Timer className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Silent Timer
              </span>
              <span className="rounded-full border border-[var(--border-warm)] bg-white px-2 py-0.5 text-[10px] font-extrabold text-[var(--ink-soft)]">
                No Audio Alert
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-3">
              <span
                aria-live="off"
                className={`text-4xl font-black tracking-tight tabular-nums @min-[640px]:text-5xl ${
                  timerDone ? 'text-rose-700' : 'text-[var(--ink)]'
                }`}
              >
                {formatWarmUpTimer(timerState.remainingSeconds)}
              </span>
              <div className="flex flex-wrap justify-end gap-1">
                {WARM_UP_DURATIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={timerState.durationMinutes === d}
                    onClick={() => handleSelectDuration(d)}
                    className={`min-h-[44px] rounded-xl border px-2.5 py-1 text-xs font-extrabold tabular-nums transition ${
                      timerState.durationMinutes === d
                        ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-teal-50'
                    }`}
                  >
                    {d} min
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-2.5">
              <svg
                viewBox="0 0 360 12"
                role="img"
                aria-label={`Timer progress: ${formatWarmUpTimer(timerState.remainingSeconds)} remaining`}
                className="h-3 w-full overflow-hidden rounded-full"
              >
                <rect x={0} y={0} width={360} height={12} rx={6} fill="#E2E8F0" />
                <rect
                  x={0}
                  y={0}
                  width={timerBarWidth}
                  height={12}
                  rx={6}
                  fill={timerDone ? '#E11D48' : '#0F766E'}
                />
              </svg>
            </div>

            {timerDone && (
              <div
                role="status"
                className="mt-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-center text-xs font-black text-rose-900"
              >
                Time&apos;s up — share your thinking!
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTimerState((prev) => startOrPauseWarmUpTimer(prev))}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-slate-900"
              >
                {timerState.running ? (
                  <>
                    <Pause className="h-4 w-4 shrink-0" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 shrink-0" />
                    <span>Start</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setTimerState((prev) => resetWarmUpTimer(prev))}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink)] transition hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>Reset</span>
              </button>
            </div>
          </aside>
        </div>
      </section>

      {/* Main Projector Stimulus Card */}
      <section
        aria-label="Warm-Up prompt board"
        className="studio-card space-y-5 rounded-3xl p-4 @min-[640px]:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-warm)]/80 pb-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-lg px-2.5 py-0.5 text-xs font-black uppercase ${curriculum.badgeCls}`}>
                {formatGradeLabel(grade)} · Unit {unitNumber}
              </span>
              <span className="rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] px-2.5 py-0.5 text-xs font-extrabold text-[var(--ink)]">
                {activeRoutineMeta.label}
              </span>
              <span className="text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                Prompt {variationIndex + 1} of {prompts.length}
              </span>
              {batchSeed > 0 && (
                <span className="role-indigo rounded-full border px-2.5 py-0.5 text-[11px] font-black">
                  Fresh Batch
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-[var(--ink)] @min-[640px]:text-3xl">
              {activePrompt.headline}
            </h1>
            <p className="mt-1 text-xs font-semibold text-[var(--ink-soft)] @min-[640px]:text-sm">
              {activeUnit.emoji} {activePrompt.unitTitle} — {activeRoutineMeta.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SpeakButton text={speechText} label="Read Prompt" />
            <button
              type="button"
              onClick={handleNextPrompt}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink)] shadow-xs transition hover:border-teal-600/50 hover:bg-teal-50/70"
            >
              <RefreshCw className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>Next Prompt</span>
            </button>
            <button
              type="button"
              onClick={handleGenerateNewBatch}
              aria-label={`Generate a new batch of ${formatGradeLabel(grade)} Unit ${unitNumber} ${activeRoutineMeta.label} questions`}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${gradeActiveTabCls}`}
            >
              <Shuffle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>New Question Batch</span>
            </button>
            {batchSeed > 0 && (
              <button
                type="button"
                onClick={handleUseCuratedSet}
                aria-label="Return to built-in curated prompts"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-[var(--surface-strip)] px-3.5 py-2 text-xs font-extrabold text-[var(--ink)] transition hover:bg-white"
              >
                <RotateCcw className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                <span>Curated Set</span>
              </button>
            )}
          </div>
        </div>

        {/* Big Projector Question */}
        <p className="text-lg font-extrabold leading-relaxed text-[var(--ink)] @min-[640px]:text-2xl">
          {activePrompt.stimulus}
        </p>

        {/* Visual Board / WODB 2x2 Grid */}
        <WarmUpVisualBoard
          visual={activePrompt.visual}
          wodbItems={activePrompt.wodbItems}
          revealed={revealed}
        />

        {/* Discussion Prompts (always visible before Reveal) */}
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-indigo-900">
            <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Class Discussion Prompts</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-sm font-bold text-[var(--ink)] @min-[640px]:text-base">
            {activePrompt.talkQuestions.map((q, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-black text-white tabular-nums">
                  {idx + 1}
                </span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Hide / Reveal Answer Curtain */}
        <div className="rounded-2xl border-2 border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)] p-4 @min-[640px]:p-5">
          {!revealed ? (
            <div className="flex flex-col items-center justify-between gap-3 text-center @min-[640px]:flex-row @min-[640px]:text-left">
              <div>
                <div className="text-sm font-black text-[var(--ink)] @min-[640px]:text-base">
                  Answer Hidden — Think &amp; Discuss First
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[var(--ink-muted)] @min-[640px]:text-sm">
                  Give students quiet think time and pair-share before lifting the curtain.
                </p>
              </div>
              <button
                type="button"
                aria-expanded={false}
                onClick={() => {
                  playSound('click');
                  setRevealed(true);
                }}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-black shadow-sm transition ${gradeActiveTabCls}`}
              >
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Reveal Answer</span>
              </button>
            </div>
          ) : (
            <div className="animate-step-pop space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="role-emerald inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Answer &amp; Strategies Revealed
                </span>
                <button
                  type="button"
                  aria-expanded={true}
                  onClick={() => {
                    playSound('click');
                    setRevealed(false);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink)] transition hover:bg-slate-50"
                >
                  <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Hide Answer</span>
                </button>
              </div>

              <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4">
                <div className="text-xs font-black uppercase tracking-wide text-emerald-900">
                  Answer
                </div>
                <div className="mt-1 text-xl font-black text-emerald-950 tabular-nums @min-[640px]:text-2xl">
                  {activePrompt.revealAnswer}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                <div className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Student Strategies to Share
                </div>
                <ul className="mt-2 space-y-1.5 text-sm font-bold text-[var(--ink)] @min-[640px]:text-base">
                  {activePrompt.revealStrategies.map((strategy, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-600" aria-hidden="true" />
                      <span>{strategy}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bell-to-Bell Lesson Cycle Bar */}
      <section
        aria-label="Bell-to-Bell Lesson Cycle"
        className="studio-card rounded-3xl p-4 @min-[640px]:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-[var(--ink)] @min-[640px]:text-lg">
              Bell-to-Bell Lesson Cycle — {formatGradeLabel(grade)} · Unit {unitNumber}
            </h2>
            <p className="text-xs font-medium text-[var(--ink-muted)] @min-[640px]:text-sm">
              Move seamlessly from your 5-minute Warm-Up into visual modeling, Guided/Sprint practice, and Exit Ticket.
            </p>
          </div>
          <span className="rounded-full border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-1 text-xs font-extrabold text-[var(--ink)]">
            {activeUnit.emoji} {activeUnit.title}
          </span>
        </div>

        <div className="mt-4 grid gap-3 @min-[1024px]:grid-cols-12">
          {/* Step 1: Daily Warm-Up (Active) */}
          <div className="rounded-2xl border-2 border-teal-600 bg-teal-50/70 p-3.5 @min-[1024px]:col-span-3">
            <div className="text-[11px] font-black uppercase tracking-wider text-teal-900">
              1. Daily Warm-Up (Active)
            </div>
            <p className="mt-1 text-xs font-bold text-[var(--ink)]">
              {activeRoutineMeta.label} · {timerState.durationMinutes}-min Number Talk
            </p>
          </div>

          {/* Steps 2 & 3: Every Visual Studio in activeUnit.studios */}
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5 @min-[1024px]:col-span-6">
            <div className="text-[11px] font-black uppercase tracking-wider text-[var(--ink-soft)]">
              2. Visual Studio → 3. Guided / Sprint
            </div>
            <div className="mt-2 space-y-2">
              {activeUnit.studios.map((studio) => (
                <div
                  key={studio.path}
                  className="flex flex-col gap-2 rounded-xl border border-[var(--border-warm)] bg-white p-2.5 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-black text-[var(--ink)] @min-[640px]:text-sm">
                      {studio.title}
                    </div>
                    <div className="font-mono text-[10px] font-bold text-[var(--ink-soft)]">
                      {studio.standardTag}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onNavigate(studio.path, { mode: 'explore' });
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition ${studio.primaryBtn}`}
                    >
                      <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Visual Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onNavigate(studio.path, { mode: 'guided' });
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--ink)] transition hover:bg-slate-200/70"
                    >
                      <Puzzle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Guided</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onNavigate(studio.path, { mode: 'sprint' });
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--ink)] transition hover:bg-slate-200/70"
                    >
                      <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Sprint</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 4: Exit Ticket */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5 @min-[1024px]:col-span-3">
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-[var(--ink-soft)]">
                4. Exit Ticket
              </div>
              <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
                Finish with a stateless Unit {unitNumber} quick check.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onNavigate('/exit-ticket', { grade: formatGradeParam(grade), u: exitTopic });
              }}
              className={`mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold shadow-xs transition ${gradeActiveTabCls}`}
            >
              <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open Exit Ticket</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
