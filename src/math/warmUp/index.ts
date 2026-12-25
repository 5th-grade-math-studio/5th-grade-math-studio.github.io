import type {
  WarmUpDurationMinutes,
  WarmUpGrade,
  WarmUpPrompt,
  WarmUpRoutine,
  WarmUpRoutineMeta,
  WarmUpTimerState,
  WarmUpUnitNumber,
} from './types.ts';
import { GK_WARM_UP_PROMPTS } from './gradeK.ts';
import { G1_WARM_UP_PROMPTS } from './grade1.ts';
import { G2_WARM_UP_PROMPTS } from './grade2.ts';
import { G3_WARM_UP_PROMPTS } from './grade3.ts';
import { G4_WARM_UP_PROMPTS } from './grade4.ts';
import { G5_WARM_UP_PROMPTS } from './grade5.ts';

export type {
  WarmUpGrade,
  WarmUpUnitNumber,
  WarmUpRoutine,
  WarmUpDurationMinutes,
  WarmUpRoutineMeta,
  WodbItem,
  WarmUpVisual,
  WarmUpPrompt,
  WarmUpTimerState,
} from './types.ts';

export const WARM_UP_ROUTINES: readonly WarmUpRoutineMeta[] = [
  {
    id: 'mental-math',
    label: 'Mental Math',
    shortLabel: 'Mental Math',
    description: 'Solve without paper and compare friendly strategies.',
  },
  {
    id: 'find-error',
    label: 'Find the Error',
    shortLabel: 'Find Error',
    description: 'Spot the math misconception in a sample solution and fix it.',
  },
  {
    id: 'notice-wonder',
    label: 'Notice & Wonder',
    shortLabel: 'Notice & Wonder',
    description: 'Share mathematical observations and questions before solving.',
  },
  {
    id: 'wodb',
    label: "Which One Doesn't Belong",
    shortLabel: 'WODB',
    description: 'Defend why any one of the four choices is mathematically unique.',
  },
];

export const WARM_UP_DURATIONS: readonly WarmUpDurationMinutes[] = [1, 2, 3];

export function parseWarmUpGrade(raw?: string): WarmUpGrade {
  if (raw === '0' || raw?.toLowerCase() === 'k') return 0;
  if (raw === '1') return 1;
  if (raw === '2') return 2;
  if (raw === '3') return 3;
  if (raw === '4') return 4;
  return 5;
}

export function parseWarmUpUnit(raw?: string): WarmUpUnitNumber {
  if (raw === '1' || raw === '2' || raw === '3' || raw === '4' || raw === '5' || raw === '6' || raw === '7') {
    return Number(raw) as WarmUpUnitNumber;
  }
  return 1;
}

export function parseWarmUpRoutine(raw?: string): WarmUpRoutine {
  if (raw === 'mental-math' || raw === 'find-error' || raw === 'notice-wonder' || raw === 'wodb') {
    return raw;
  }
  return 'mental-math';
}

export function parseWarmUpVariation(raw?: string, maxCount?: number): number {
  if (!raw || !/^\d+$/.test(raw.trim())) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  if (typeof maxCount === 'number' && maxCount > 0) {
    return parsed % maxCount;
  }
  return parsed;
}

export function parseWarmUpDuration(raw?: string): WarmUpDurationMinutes {
  if (raw === '1') return 1;
  if (raw === '3') return 3;
  return 2;
}

export function getExitTicketTopicForWarmUp(grade: WarmUpGrade, unitNumber: WarmUpUnitNumber): string {
  if (grade === 0) return `gk-unit-${unitNumber}`;
  return grade === 5 ? `unit-${unitNumber}` : `g${grade}-unit-${unitNumber}`;
}

export function createWarmUpTimerState(durationMinutes: WarmUpDurationMinutes): WarmUpTimerState {
  const totalSeconds = durationMinutes * 60;
  return {
    durationMinutes,
    totalSeconds,
    remainingSeconds: totalSeconds,
    running: false,
  };
}

export function startOrPauseWarmUpTimer(state: WarmUpTimerState): WarmUpTimerState {
  if (state.running) {
    return { ...state, running: false };
  }
  if (state.remainingSeconds <= 0) {
    return {
      ...state,
      remainingSeconds: state.totalSeconds,
      running: true,
    };
  }
  return { ...state, running: true };
}

export function tickWarmUpTimer(state: WarmUpTimerState): WarmUpTimerState {
  if (!state.running || state.remainingSeconds <= 0) {
    return state.remainingSeconds <= 0 && state.running ? { ...state, remainingSeconds: 0, running: false } : state;
  }
  const nextRemaining = Math.max(0, state.remainingSeconds - 1);
  return {
    ...state,
    remainingSeconds: nextRemaining,
    running: nextRemaining > 0,
  };
}

export function resetWarmUpTimer(
  state: WarmUpTimerState,
  durationMinutes?: WarmUpDurationMinutes
): WarmUpTimerState {
  const nextDuration = durationMinutes ?? state.durationMinutes;
  const totalSeconds = nextDuration * 60;
  return {
    durationMinutes: nextDuration,
    totalSeconds,
    remainingSeconds: totalSeconds,
    running: false,
  };
}

export function formatWarmUpTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? `0${secs}` : secs}`;
}

export function computeTimerBarWidth(
  remainingSeconds: number,
  totalSeconds: number,
  maxWidth = 360
): number {
  if (totalSeconds <= 0 || maxWidth <= 0) return 0;
  const clamped = Math.max(0, Math.min(totalSeconds, remainingSeconds));
  return Math.round((clamped / totalSeconds) * maxWidth);
}

const ALL_WARM_UP_PROMPTS: readonly WarmUpPrompt[] = [
  ...GK_WARM_UP_PROMPTS,
  ...G1_WARM_UP_PROMPTS,
  ...G2_WARM_UP_PROMPTS,
  ...G3_WARM_UP_PROMPTS,
  ...G4_WARM_UP_PROMPTS,
  ...G5_WARM_UP_PROMPTS,
];

export function getWarmUpPrompts(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine
): readonly WarmUpPrompt[] {
  return ALL_WARM_UP_PROMPTS.filter(
    (p) => p.grade === grade && p.unitNumber === unitNumber && p.routine === routine
  );
}

export function getWarmUpPrompt(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  variationIndex = 0
): WarmUpPrompt {
  const list = getWarmUpPrompts(grade, unitNumber, routine);
  const safeIdx =
    list.length > 0 ? ((Math.floor(variationIndex) % list.length) + list.length) % list.length : 0;
  return list[safeIdx];
}

export {
  WARM_UP_BATCH_SIZE,
  generateWarmUpBatch,
  getWarmUpBatchPrompt,
  getWarmUpBatchPrompts,
  parseWarmUpBatchSeed,
  pickNextWarmUpSeed,
  randomWarmUpSeed,
  type GenerateWarmUpBatchOptions,
} from '../warmUpGenerator.ts';
