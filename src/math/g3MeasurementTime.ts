import { parseFractionInput } from './fractions.ts';

export type G3Unit6Tab = 'time' | 'ruler-plot' | 'volume-mass';

export interface ClockTime {
  hour: number; // 1..12
  minute: number; // 0..59
}

export interface ElapsedJumpStep {
  title: string;
  narration: string;
  fromTime: ClockTime;
  toTime: ClockTime;
  deltaMinutes: number;
  cumulativeMinutes: number;
  jumpLabel: string;
  kind: 'to-ten' | 'to-hour' | 'hours' | 'tens' | 'ones';
}

export interface ElapsedTimeSolution {
  valid: boolean;
  error?: string;
  start: ClockTime;
  end: ClockTime;
  elapsedMinutes: number;
  steps: ElapsedJumpStep[];
}

export interface TimePreset {
  id: string;
  label: string;
  startHour: number;
  startMinute: number;
  elapsedMinutes: number;
  story: string;
}

export const TIME_PRESETS: readonly TimePreset[] = [
  {
    id: 'soccer-practice',
    label: '2:45 + 35 min',
    startHour: 2,
    startMinute: 45,
    elapsedMinutes: 35,
    story: 'Soccer practice starts at 2:45 and lasts 35 minutes.',
  },
  {
    id: 'lunch-recess',
    label: '11:50 + 25 min',
    startHour: 11,
    startMinute: 50,
    elapsedMinutes: 25,
    story: 'Lunch starts at 11:50 and lasts 25 minutes, crossing 12:00.',
  },
  {
    id: 'library-reading',
    label: '12:40 + 45 min',
    startHour: 12,
    startMinute: 40,
    elapsedMinutes: 45,
    story: 'Reading workshop starts at 12:40 and runs for 45 minutes.',
  },
  {
    id: 'science-lab',
    label: '9:17 + 48 min',
    startHour: 9,
    startMinute: 17,
    elapsedMinutes: 48,
    story: 'A science experiment starts at 9:17 and takes 48 minutes.',
  },
  {
    id: 'art-class',
    label: '1:25 + 85 min',
    startHour: 1,
    startMinute: 25,
    elapsedMinutes: 85,
    story: 'Art club starts at 1:25 and lasts 1 hour 25 minutes (85 min).',
  },
];

export function validateClockTime(hour: number, minute: number): { valid: boolean; error?: string } {
  if (!Number.isInteger(hour) || hour < 1 || hour > 12) {
    return { valid: false, error: 'Hour must be a whole number from 1 to 12.' };
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    return {
      valid: false,
      error: 'Minutes must be a whole number from 0 to 59 (60 minutes makes a new hour!).',
    };
  }
  return { valid: true };
}

export function formatTime(hour: number, minute: number): string {
  const normalizedHour = (((Math.round(hour) - 1) % 12) + 12) % 12 + 1;
  const normalizedMin = ((Math.round(minute) % 60) + 60) % 60;
  return `${normalizedHour}:${String(normalizedMin).padStart(2, '0')}`;
}

export function toTotalMinutes12(hour: number, minute: number): number {
  const h = (((Math.round(hour) % 12) + 12) % 12);
  const m = ((Math.round(minute) % 60) + 60) % 60;
  return h * 60 + m;
}

export function fromTotalMinutes12(totalMinutes: number): ClockTime {
  const mod = ((Math.round(totalMinutes) % 720) + 720) % 720;
  const h = Math.floor(mod / 60);
  const m = mod % 60;
  return {
    hour: h === 0 ? 12 : h,
    minute: m,
  };
}

export function addMinutes(hour: number, minute: number, deltaMin: number): ClockTime {
  const base = toTotalMinutes12(hour, minute);
  return fromTotalMinutes12(base + Math.round(deltaMin));
}

export function elapsedMinutesBetween(
  startH: number,
  startM: number,
  endH: number,
  endM: number
): number {
  const startTotal = toTotalMinutes12(startH, startM);
  const endTotal = toTotalMinutes12(endH, endM);
  const diff = (endTotal - startTotal + 720) % 720;
  return diff === 0 ? 720 : diff;
}

export function solveElapsedTime(
  startHour: number,
  startMinute: number,
  elapsedMinutes: number
): ElapsedTimeSolution {
  const timeCheck = validateClockTime(startHour, startMinute);
  if (!timeCheck.valid) {
    return {
      valid: false,
      error: timeCheck.error,
      start: { hour: 12, minute: 0 },
      end: { hour: 12, minute: 0 },
      elapsedMinutes: 0,
      steps: [],
    };
  }
  if (!Number.isInteger(elapsedMinutes) || elapsedMinutes < 1 || elapsedMinutes > 180) {
    return {
      valid: false,
      error: 'Elapsed time must be a whole number from 1 to 180 minutes.',
      start: { hour: startHour, minute: startMinute },
      end: { hour: startHour, minute: startMinute },
      elapsedMinutes: 0,
      steps: [],
    };
  }

  const start: ClockTime = { hour: startHour, minute: startMinute };
  const end = addMinutes(startHour, startMinute, elapsedMinutes);
  const steps: ElapsedJumpStep[] = [];

  let current = { ...start };
  let remaining = elapsedMinutes;
  let cumulative = 0;

  // Step 1: If minutes aren't a multiple of 10, jump to the next 10-minute mark when possible
  const mod10 = current.minute % 10;
  if (mod10 !== 0) {
    const toTen = 10 - mod10;
    if (remaining >= toTen) {
      const next = addMinutes(current.hour, current.minute, toTen);
      cumulative += toTen;
      remaining -= toTen;
      steps.push({
        title: `Jump to ${formatTime(next.hour, next.minute)}`,
        narration: `Start at ${formatTime(current.hour, current.minute)} and jump +${toTen} min to reach the friendly 10-minute mark ${formatTime(next.hour, next.minute)}.`,
        fromTime: { ...current },
        toTime: next,
        deltaMinutes: toTen,
        cumulativeMinutes: cumulative,
        jumpLabel: `+${toTen} min`,
        kind: 'to-ten',
      });
      current = next;
    }
  }

  // Step 2: If not on the hour (:00), jump to the next hour mark when remaining allows
  if (current.minute !== 0) {
    const toHour = 60 - current.minute;
    if (remaining >= toHour) {
      const next = addMinutes(current.hour, current.minute, toHour);
      cumulative += toHour;
      remaining -= toHour;
      steps.push({
        title: `Reach ${formatTime(next.hour, next.minute)}`,
        narration: `Jump +${toHour} min from ${formatTime(current.hour, current.minute)} to land cleanly on ${formatTime(next.hour, next.minute)} (60 minutes = 1 hour).`,
        fromTime: { ...current },
        toTime: next,
        deltaMinutes: toHour,
        cumulativeMinutes: cumulative,
        jumpLabel: `+${toHour} min`,
        kind: 'to-hour',
      });
      current = next;
    }
  }

  // Step 3: Jump whole hours (60 minutes each)
  while (remaining >= 60) {
    const next = addMinutes(current.hour, current.minute, 60);
    cumulative += 60;
    remaining -= 60;
    steps.push({
      title: `Jump +1 hour`,
      narration: `Add 1 whole hour (+60 min) from ${formatTime(current.hour, current.minute)} to ${formatTime(next.hour, next.minute)}.`,
      fromTime: { ...current },
      toTime: next,
      deltaMinutes: 60,
      cumulativeMinutes: cumulative,
      jumpLabel: `+60 min (1 hr)`,
      kind: 'hours',
    });
    current = next;
  }

  // Step 4: Jump tens of minutes (without skipping a helpful hour boundary if crossing :00)
  if (remaining >= 10 && current.minute !== 0 && current.minute + remaining >= 60) {
    const toHour = 60 - current.minute;
    if (toHour > 0 && remaining >= toHour) {
      const next = addMinutes(current.hour, current.minute, toHour);
      cumulative += toHour;
      remaining -= toHour;
      steps.push({
        title: `Reach ${formatTime(next.hour, next.minute)}`,
        narration: `Jump +${toHour} min to reach the hour mark ${formatTime(next.hour, next.minute)}.`,
        fromTime: { ...current },
        toTime: next,
        deltaMinutes: toHour,
        cumulativeMinutes: cumulative,
        jumpLabel: `+${toHour} min`,
        kind: 'to-hour',
      });
      current = next;
    }
  }

  if (remaining >= 10) {
    const tensJump = Math.floor(remaining / 10) * 10;
    const next = addMinutes(current.hour, current.minute, tensJump);
    cumulative += tensJump;
    remaining -= tensJump;
    steps.push({
      title: `Jump +${tensJump} min`,
      narration: `Skip-count by tens: jump +${tensJump} min from ${formatTime(current.hour, current.minute)} to ${formatTime(next.hour, next.minute)}.`,
      fromTime: { ...current },
      toTime: next,
      deltaMinutes: tensJump,
      cumulativeMinutes: cumulative,
      jumpLabel: `+${tensJump} min`,
      kind: 'tens',
    });
    current = next;
  }

  // Step 5: Remaining single minutes (1..9)
  if (remaining > 0) {
    const next = addMinutes(current.hour, current.minute, remaining);
    cumulative += remaining;
    steps.push({
      title: `Jump +${remaining} min`,
      narration: `Finish with the remaining +${remaining} min from ${formatTime(current.hour, current.minute)} to land on ${formatTime(next.hour, next.minute)}.`,
      fromTime: { ...current },
      toTime: next,
      deltaMinutes: remaining,
      cumulativeMinutes: cumulative,
      jumpLabel: `+${remaining} min`,
      kind: 'ones',
    });
    current = next;
  }

  return {
    valid: true,
    start,
    end,
    elapsedMinutes,
    steps,
  };
}

export interface DiagnosticResult {
  ok: boolean;
  kind: 'correct' | 'misconception' | 'invalid' | 'incorrect';
  message: string;
}

export function checkTimeAnswer(
  expected: ClockTime,
  hourStr: string,
  minuteStr: string,
  context?: { start?: ClockTime; elapsedMinutes?: number; isClockRead?: boolean }
): DiagnosticResult {
  const hTrim = hourStr.trim();
  const mTrim = minuteStr.trim();
  if (!hTrim || !mTrim) {
    return { ok: false, kind: 'invalid', message: 'Enter both the hour and the minutes.' };
  }
  if (!/^\d+$/.test(hTrim) || !/^\d+$/.test(mTrim)) {
    return { ok: false, kind: 'invalid', message: 'Use whole numbers for hour and minutes.' };
  }
  const h = Number.parseInt(hTrim, 10);
  const m = Number.parseInt(mTrim, 10);
  if (!Number.isInteger(h) || !Number.isInteger(m)) {
    return { ok: false, kind: 'invalid', message: 'Use whole numbers for hour and minutes.' };
  }

  // 100-minute hour trap: e.g. 2:45 + 30 = 2:75
  if (m >= 60) {
    const carryHours = Math.floor(m / 60);
    const remMins = m % 60;
    return {
      ok: false,
      kind: 'misconception',
      message: `Watch out for the 60-minute clock rule! ${m} ${m === 1 ? 'minute' : 'minutes'} is more than 1 hour (60 minutes = 1 hour, not 100). Trade ${carryHours * 60} minutes for +${carryHours} ${carryHours === 1 ? 'hour' : 'hours'} and keep ${remMins} ${remMins === 1 ? 'minute' : 'minutes'}.`,
    };
  }

  // Hour > 12 trap (e.g. 11:50 + 25 = 13:15 instead of 1:15)
  if (h > 12) {
    return {
      ok: false,
      kind: 'misconception',
      message: `On a 12-hour clock, after 12:59 the hour wraps back to 1! Try subtracting 12 from ${h}.`,
    };
  }

  if (h < 1 || h > 12 || m < 0 || m > 59) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Hour must be 1–12 and minutes must be 0–59.',
    };
  }

  if (h === expected.hour && m === expected.minute) {
    return {
      ok: true,
      kind: 'correct',
      message: `Exact match! The time is ${formatTime(expected.hour, expected.minute)}.`,
    };
  }

  // Hour / minute hand swap check when reading an analog clock
  if (context?.isClockRead) {
    const swappedHour = Math.floor(expected.minute / 5) || 12;
    const swappedMin = (expected.hour % 12) * 5;
    if (
      (h === swappedHour && Math.abs(m - swappedMin) <= 2) ||
      (h === Math.round(expected.minute / 5) && m === expected.hour * 5)
    ) {
      return {
        ok: false,
        kind: 'misconception',
        message: `Check which hand is which! The SHORT dark hand points to the hour, and the LONG amber hand counts the minutes by 5s and 1s.`,
      };
    }
  }

  // Check if student kept the old hour without wrapping (e.g. 2:45 + 35 -> 2:20 instead of 3:20)
  if (m === expected.minute && h !== expected.hour) {
    return {
      ok: false,
      kind: 'misconception',
      message: `Your minutes (${String(m).padStart(2, '0')}) are spot-on, but check the hour! Passing :00 moves the hour hand forward to the next hour.`,
    };
  }

  // Check if student computed raw elapsed difference wrong by 1 hour
  if (context?.start && context.elapsedMinutes !== undefined) {
    const rawMin = context.start.minute + context.elapsedMinutes;
    if (rawMin >= 60 && h === context.start.hour && m === rawMin % 60) {
      return {
        ok: false,
        kind: 'misconception',
        message: `You crossed the 60-minute hour mark! Remember to add 1 to the hour when minutes pass 60.`,
      };
    }
  }

  return {
    ok: false,
    kind: 'incorrect',
    message: `Not quite — jump along the number line from ${
      context?.start ? formatTime(context.start.hour, context.start.minute) : 'the start'
    } to check both the hour and the minutes.`,
  };
}

export function checkElapsedMinutesAnswer(
  start: ClockTime,
  end: ClockTime,
  expectedMinutes: number,
  userStr: string
): DiagnosticResult {
  const trimmed = userStr.trim();
  if (!trimmed) {
    return { ok: false, kind: 'invalid', message: 'Enter the number of elapsed minutes.' };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number of minutes.' };
  }
  const val = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(val) || val < 0) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number of minutes.' };
  }
  if (val === expectedMinutes) {
    return {
      ok: true,
      kind: 'correct',
      message: `Spot on! From ${formatTime(start.hour, start.minute)} to ${formatTime(end.hour, end.minute)} is ${expectedMinutes} minutes.`,
    };
  }

  // 100-minute clock subtraction trap: e.g. 5:10 - 4:25 read as 510 - 425 = 85
  const startConcat = start.hour * 100 + start.minute;
  const endConcat = (end.hour < start.hour ? end.hour + 12 : end.hour) * 100 + end.minute;
  if (val === endConcat - startConcat && val !== expectedMinutes) {
    return {
      ok: false,
      kind: 'misconception',
      message: `Watch out! Treating times like ordinary base-100 numbers (${endConcat} − ${startConcat} = ${val}) fails because 1 hour = 60 minutes, not 100. Jump to the next hour mark first!`,
    };
  }

  // Upside-down minute subtraction trap: e.g. 4:25 to 5:10 -> 1 hr and (25-10) = 75 min or 15 min
  const hourDiff = (end.hour - start.hour + 12) % 12;
  const absMinDiff = Math.abs(end.minute - start.minute);
  if (end.minute < start.minute && (val === hourDiff * 60 + absMinDiff || val === absMinDiff)) {
    return {
      ok: false,
      kind: 'misconception',
      message: `Careful with the minutes! From :${String(start.minute).padStart(2, '0')} to :${String(end.minute).padStart(2, '0')} does not subtract ${end.minute} from ${start.minute}. Jump forward to the hour mark first.`,
    };
  }

  return {
    ok: false,
    kind: 'incorrect',
    message: `Count the jumps from ${formatTime(start.hour, start.minute)} to ${formatTime(end.hour, end.minute)} (friendly 10s, hours, and remaining minutes).`,
  };
}

// ============================================================================
// RULER & LINE PLOTS (3.MD.B.4) — Exact Integer Quarter-Inches (1..20)
// ============================================================================

export function formatQuarterInches(quarters: number): string {
  const q = Math.round(quarters);
  if (q === 0) return '0';
  const sign = q < 0 ? '-' : '';
  const absQ = Math.abs(q);
  const whole = Math.floor(absQ / 4);
  const rem = absQ % 4;
  if (rem === 0) return `${sign}${whole}`;
  const fracStr = rem === 2 ? '1/2' : `${rem}/4`;
  if (whole === 0) return `${sign}${fracStr}`;
  return `${sign}${whole} ${fracStr}`;
}

export function quarterInchesToMixed(quarters: number): { whole: number; num: number; den: number } {
  const q = Math.max(0, Math.round(quarters));
  const whole = Math.floor(q / 4);
  const rem = q % 4;
  if (rem === 0) return { whole, num: 0, den: 1 };
  if (rem === 2) return { whole, num: 1, den: 2 };
  return { whole, num: rem, den: 4 };
}

/**
 * Parses string measurement input like "2 3/4", "2 1/2", "2 2/4", "11/4", or "3"
 * into exact integer quarter-inches using exact rational arithmetic (zero floats).
 */
export function parseQuarterInchInput(raw: string): number | null {
  const parsed = parseFractionInput(raw);
  if (!parsed || parsed.den <= 0) return null;
  const scaled = parsed.num * 4;
  if (scaled % parsed.den !== 0) return null;
  return scaled / parsed.den;
}

export function parseSeparateQuarterInputs(
  wholeStr: string,
  numStr: string,
  denStr: string
): { valid: boolean; quarters?: number; error?: string } {
  const wTrim = wholeStr.trim();
  const nTrim = numStr.trim();
  const dTrim = denStr.trim();

  if (!wTrim && !nTrim && !dTrim) {
    return { valid: false, error: 'Enter a whole number, fraction, or mixed number.' };
  }

  if (wTrim && !/^\d+$/.test(wTrim)) {
    return { valid: false, error: 'Whole inches must be 0 or more.' };
  }
  const whole = wTrim ? Number.parseInt(wTrim, 10) : 0;
  if (wTrim && (!Number.isInteger(whole) || whole < 0)) {
    return { valid: false, error: 'Whole inches must be 0 or more.' };
  }

  // Whole-number only (e.g. 3 inches)
  if (!nTrim && !dTrim) {
    return { valid: true, quarters: whole * 4 };
  }

  if (!nTrim || !dTrim) {
    return { valid: false, error: 'Enter both a numerator and a denominator for the fraction part.' };
  }

  if (!/^\d+$/.test(nTrim) || !/^\d+$/.test(dTrim)) {
    return { valid: false, error: 'Numerator and denominator must be positive whole numbers.' };
  }
  const num = Number.parseInt(nTrim, 10);
  const den = Number.parseInt(dTrim, 10);
  if (!Number.isInteger(num) || !Number.isInteger(den) || num < 0 || den <= 0) {
    return { valid: false, error: 'Numerator and denominator must be positive whole numbers.' };
  }

  if (num === 0) {
    return { valid: true, quarters: whole * 4 };
  }

  const scaled = num * 4;
  if (scaled % den !== 0) {
    return {
      valid: false,
      error: `Use halves (2) or fourths (4) for the denominator on a quarter-inch ruler.`,
    };
  }

  return { valid: true, quarters: whole * 4 + scaled / den };
}

export interface LinePlotDataset {
  id: string;
  title: string;
  itemLabel: string;
  unitLabel: string;
  quarters: number[];
}

export const LINE_PLOT_DATASETS: readonly LinePlotDataset[] = [
  {
    id: 'pencils',
    title: 'Classroom Pencil Lengths',
    itemLabel: 'pencils',
    unitLabel: 'inches',
    quarters: [9, 10, 10, 11, 11, 11, 12, 14, 15], // 2 1/4 to 3 3/4
  },
  {
    id: 'ribbons',
    title: 'Craft Ribbon Scraps',
    itemLabel: 'ribbons',
    unitLabel: 'inches',
    quarters: [5, 6, 6, 6, 7, 8, 10, 11], // 1 1/4 to 2 3/4
  },
  {
    id: 'leaves',
    title: 'Garden Leaf Widths',
    itemLabel: 'leaves',
    unitLabel: 'inches',
    quarters: [4, 5, 6, 7, 7, 7, 8, 9, 10], // 1 to 2 1/2
  },
  {
    id: 'crayons',
    title: 'Used Crayon Lengths',
    itemLabel: 'crayons',
    unitLabel: 'inches',
    quarters: [6, 7, 8, 8, 9, 9, 9, 11, 12], // 1 1/2 to 3
  },
];

export interface LinePlotAnalysis {
  totalCount: number;
  counts: Record<number, number>;
  mostCommon: number;
  mostCommonQuarters: number[];
  minQuarters: number;
  maxQuarters: number;
  rangeQuarters: number;
  totalQuarters: number;
}

export function analyzeLinePlot(quarters: readonly number[]): LinePlotAnalysis {
  if (quarters.length === 0) {
    return {
      totalCount: 0,
      counts: {},
      mostCommon: 0,
      mostCommonQuarters: [],
      minQuarters: 0,
      maxQuarters: 0,
      rangeQuarters: 0,
      totalQuarters: 0,
    };
  }

  const counts: Record<number, number> = {};
  let minQ = quarters[0];
  let maxQ = quarters[0];
  let totalQ = 0;

  for (const raw of quarters) {
    const q = Math.round(raw);
    counts[q] = (counts[q] ?? 0) + 1;
    if (q < minQ) minQ = q;
    if (q > maxQ) maxQ = q;
    totalQ += q;
  }

  let bestCount = 0;
  let modes: number[] = [];
  for (const [qKey, c] of Object.entries(counts)) {
    const q = Number(qKey);
    if (c > bestCount) {
      bestCount = c;
      modes = [q];
    } else if (c === bestCount) {
      modes.push(q);
    }
  }
  modes.sort((a, b) => a - b);

  return {
    totalCount: quarters.length,
    counts,
    mostCommon: modes[0] ?? 0,
    mostCommonQuarters: modes,
    minQuarters: minQ,
    maxQuarters: maxQ,
    rangeQuarters: maxQ - minQ,
    totalQuarters: totalQ,
  };
}

export function checkQuarterInchAnswer(
  expectedQuarters: number,
  wholeStr: string,
  numStr: string,
  denStr: string,
  options?: { isRuler?: boolean }
): DiagnosticResult {
  const parsed = parseSeparateQuarterInputs(wholeStr, numStr, denStr);
  if (!parsed.valid || parsed.quarters === undefined) {
    return { ok: false, kind: 'invalid', message: parsed.error ?? 'Check your measurement inputs.' };
  }

  const got = parsed.quarters;
  if (got === expectedQuarters) {
    return {
      ok: true,
      kind: 'correct',
      message: `Exact! ${formatQuarterInches(expectedQuarters)} inches is spot-on.`,
    };
  }

  // Ruler off-by-1-inch trap (started counting at 1 instead of 0)
  if (options?.isRuler && got === expectedQuarters + 4) {
    return {
      ok: false,
      kind: 'misconception',
      message: `Careful! Always start counting inches from the 0 mark, not from 1. Your answer is 1 inch too long.`,
    };
  }

  // Forgot whole inches (entered only the fraction part)
  const expectedMixed = quarterInchesToMixed(expectedQuarters);
  if (expectedMixed.whole > 0 && got === expectedQuarters % 4) {
    return {
      ok: false,
      kind: 'misconception',
      message: `Don't forget the whole inches! You passed ${expectedMixed.whole} whole ${
        expectedMixed.whole === 1 ? 'inch' : 'inches'
      } before the ${
        expectedMixed.num === 2 ? '1/2' : `${expectedMixed.num}/4`
      } mark.`,
    };
  }

  // 1/2 vs 1/4 confusion (same whole, fraction differs between 1/4, 1/2, 3/4)
  if (Math.floor(got / 4) === Math.floor(expectedQuarters / 4)) {
    return {
      ok: false,
      kind: 'misconception',
      message: `Check the tick marks between whole inches! Each inch is split into 4 equal fourths: 1/4, 2/4 (1/2), 3/4, and 4/4 (next whole).`,
    };
  }

  return {
    ok: false,
    kind: 'incorrect',
    message: `Not quite — count the whole inches from 0, then count the quarter-inch spaces past the whole number.`,
  };
}

// ============================================================================
// LIQUID VOLUME & MASS (3.MD.A.2) — Exact Integer Scales & Story Problems
// ============================================================================

export type MeasureUnit = 'mL' | 'L' | 'g' | 'kg';
export type MeasureOp = 'read' | 'add' | 'sub' | 'mul' | 'div';

export interface MeasureScaleConfig {
  unit: MeasureUnit;
  kind: 'volume' | 'mass';
  max: number;
  majorStep: number;
  minorStep: number;
  label: string;
}

export const MEASURE_SCALES: Record<MeasureUnit, MeasureScaleConfig> = {
  mL: { unit: 'mL', kind: 'volume', max: 1000, majorStep: 200, minorStep: 50, label: 'Milliliters (mL)' },
  L: { unit: 'L', kind: 'volume', max: 10, majorStep: 2, minorStep: 1, label: 'Liters (L)' },
  g: { unit: 'g', kind: 'mass', max: 1000, majorStep: 200, minorStep: 50, label: 'Grams (g)' },
  kg: { unit: 'kg', kind: 'mass', max: 20, majorStep: 5, minorStep: 1, label: 'Kilograms (kg)' },
};

export interface VolumeMassPreset {
  id: string;
  label: string;
  unit: MeasureUnit;
  op: MeasureOp;
  valueA: number;
  valueB?: number;
  story: string;
  expected: number;
  equation: string;
}

export const VOLUME_MASS_PRESETS: readonly VolumeMassPreset[] = [
  {
    id: 'beaker-read-ml',
    label: 'Read Beaker (650 mL)',
    unit: 'mL',
    op: 'read',
    valueA: 650,
    story: 'Read the liquid level in the graduated beaker.',
    expected: 650,
    equation: '600 + 50 = 650 mL',
  },
  {
    id: 'beaker-add-ml',
    label: 'Pour Together (350 + 250 mL)',
    unit: 'mL',
    op: 'add',
    valueA: 350,
    valueB: 250,
    story: 'Beaker A has 350 mL of water and Beaker B has 250 mL. How much water in all?',
    expected: 600,
    equation: '350 + 250 = 600 mL',
  },
  {
    id: 'scale-sub-g',
    label: 'Mass Difference (800 − 350 g)',
    unit: 'g',
    op: 'sub',
    valueA: 800,
    valueB: 350,
    story: 'A bag of apples weighs 800 g. A pear weighs 350 g. How much heavier is the bag of apples?',
    expected: 450,
    equation: '800 − 350 = 450 g',
  },
  {
    id: 'buckets-mul-l',
    label: '4 Buckets × 3 L',
    unit: 'L',
    op: 'mul',
    valueA: 4,
    valueB: 3,
    story: '4 buckets each hold 3 L of water. How many liters of water are there in total?',
    expected: 12,
    equation: '4 × 3 = 12 L',
  },
  {
    id: 'crates-div-kg',
    label: '18 kg ÷ 3 Bags',
    unit: 'kg',
    op: 'div',
    valueA: 18,
    valueB: 3,
    story: '18 kg of sand is split equally into 3 bags. What is the mass of each bag?',
    expected: 6,
    equation: '18 ÷ 3 = 6 kg',
  },
];

export interface MeasureStep {
  title: string;
  narration: string;
}

export function buildMeasureSteps(preset: VolumeMassPreset): MeasureStep[] {
  const cfg = MEASURE_SCALES[preset.unit];
  if (preset.op === 'read') {
    const majorBelow = Math.floor(preset.valueA / cfg.majorStep) * cfg.majorStep;
    const rem = preset.valueA - majorBelow;
    const ticksAbove = Math.round(rem / cfg.minorStep);
    return [
      {
        title: '1. Find the interval',
        narration: `Look at the numbers on the ${cfg.kind === 'volume' ? 'beaker' : 'scale'}: major marks go up by ${cfg.majorStep} ${preset.unit}, and each small tick mark equals ${cfg.minorStep} ${preset.unit}.`,
      },
      {
        title: '2. Find the nearest labeled mark',
        narration: `The level is at or just above ${majorBelow} ${preset.unit}.`,
      },
      {
        title: '3. Count the remaining ticks',
        narration:
          ticksAbove > 0
            ? `Count ${ticksAbove} small tick${ticksAbove === 1 ? '' : 's'} of ${cfg.minorStep} ${preset.unit}: ${majorBelow} + ${rem} = ${preset.expected} ${preset.unit}.`
            : `It lands right on the labeled mark: ${preset.expected} ${preset.unit}.`,
      },
    ];
  }

  const verb =
    preset.op === 'add'
      ? 'combine both amounts with addition'
      : preset.op === 'sub'
        ? 'find the difference with subtraction'
        : preset.op === 'mul'
          ? 'multiply equal groups'
          : 'share equally with division';

  return [
    {
      title: '1. Identify the given measurements',
      narration: `The problem gives ${preset.valueA} ${preset.op === 'mul' ? 'groups' : preset.unit} and ${preset.valueB} ${preset.op === 'div' ? 'equal parts' : preset.unit}.`,
    },
    {
      title: '2. Choose the operation',
      narration: `We ${verb}: ${preset.equation.split('=')[0].trim()}.`,
    },
    {
      title: '3. Compute and label with units',
      narration: `${preset.equation}. Always keep the unit (${preset.unit}) with your answer!`,
    },
  ];
}

export function checkMeasureAnswer(
  expected: number,
  unit: MeasureUnit,
  userStr: string,
  context?: { op: MeasureOp; valueA: number; valueB?: number }
): DiagnosticResult {
  const trimmed = userStr.trim();
  if (!trimmed) {
    return { ok: false, kind: 'invalid', message: `Enter a whole number in ${unit}.` };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a non-negative whole number.' };
  }
  const val = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(val) || val < 0) {
    return { ok: false, kind: 'invalid', message: 'Enter a non-negative whole number.' };
  }

  if (val === expected) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great measurement! The answer is ${expected} ${unit}.`,
    };
  }

  const cfg = MEASURE_SCALES[unit];
  if (context?.op === 'read') {
    const majorBelow = Math.floor(expected / cfg.majorStep) * cfg.majorStep;
    const rem = expected - majorBelow;
    const ticksAbove = Math.round(rem / cfg.minorStep);
    // Common interval trap: counting each minor tick as 1 or 10 instead of minorStep
    if (ticksAbove > 0 && (val === majorBelow + ticksAbove || val === majorBelow + ticksAbove * 10)) {
      return {
        ok: false,
        kind: 'misconception',
        message: `Check the scale interval! Each small tick mark on this ${unit} scale stands for ${cfg.minorStep} ${unit}, not ${val === majorBelow + ticksAbove ? 1 : 10}.`,
      };
    }
  }

  if (context && context.valueB !== undefined) {
    const a = context.valueA;
    const b = context.valueB;
    if (context.op === 'sub' && val === a + b) {
      return {
        ok: false,
        kind: 'misconception',
        message: `Look at what the question asks — we are finding how much more/leftover, so subtract (${a} − ${b}) instead of adding!`,
      };
    }
    if (context.op === 'add' && val === Math.abs(a - b)) {
      return {
        ok: false,
        kind: 'misconception',
        message: `Look at what the question asks — we are combining both amounts, so add (${a} + ${b}) instead of subtracting!`,
      };
    }
    if (context.op === 'div' && val === a * b) {
      return {
        ok: false,
        kind: 'misconception',
        message: `We are splitting ${a} ${unit} equally into ${b} parts, so divide (${a} ÷ ${b}) instead of multiplying!`,
      };
    }
    if (context.op === 'mul' && b > 0 && a % b === 0 && val === a / b) {
      return {
        ok: false,
        kind: 'misconception',
        message: `Each of the ${a} containers holds ${b} ${unit}, so multiply (${a} × ${b}) to find the total!`,
      };
    }
  }

  return {
    ok: false,
    kind: 'incorrect',
    message: `Not quite — double-check the tick interval (${cfg.minorStep} ${unit}) and your arithmetic.`,
  };
}

// ============================================================================
// SPRINT GENERATOR (3.MD.A–B)
// ============================================================================

export type G3Unit6SprintProblem =
  | {
      id: string;
      key: string;
      tab: 'time';
      kind: 'clock-read' | 'add-time';
      prompt: string;
      startHour: number;
      startMinute: number;
      elapsedMinutes: number;
      expectedTime: ClockTime;
      answerInputType: 'time';
    }
  | {
      id: string;
      key: string;
      tab: 'time';
      kind: 'elapsed-minutes';
      prompt: string;
      startHour: number;
      startMinute: number;
      endHour: number;
      endMinute: number;
      expectedMinutes: number;
      answerInputType: 'single';
      unitLabel: 'min';
    }
  | {
      id: string;
      key: string;
      tab: 'ruler-plot';
      kind: 'read-ruler';
      prompt: string;
      quarters: number;
      itemName: string;
      answerInputType: 'quarters';
    }
  | {
      id: string;
      key: string;
      tab: 'ruler-plot';
      kind: 'line-plot-query';
      queryKind: 'range' | 'mode' | 'count-at';
      prompt: string;
      dataset: LinePlotDataset;
      targetQuarters?: number;
      expectedQuarters?: number;
      expectedCount?: number;
      answerInputType: 'quarters' | 'single';
      unitLabel: string;
    }
  | {
      id: string;
      key: string;
      tab: 'volume-mass';
      kind: 'measure-read' | 'measure-story';
      prompt: string;
      unit: MeasureUnit;
      op: MeasureOp;
      valueA: number;
      valueB?: number;
      expected: number;
      answerInputType: 'single';
      unitLabel: MeasureUnit;
    };

function randInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG3Unit6SprintProblem(
  filter?: G3Unit6Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G3Unit6SprintProblem {
  const tabs: G3Unit6Tab[] = filter ? [filter] : ['time', 'ruler-plot', 'volume-mass'];

  const buildOne = (bump: number): G3Unit6SprintProblem => {
    const chosenTab = tabs[(randInt(0, tabs.length - 1, rng) + bump) % tabs.length];

    if (chosenTab === 'time') {
      const roll = (randInt(0, 2, rng) + bump) % 3;
      if (roll === 0) {
        const hour = ((randInt(1, 12, rng) - 1 + bump) % 12) + 1;
        const minute = (randInt(0, 59, rng) + bump) % 60;
        const key = `time-read-${hour}-${minute}`;
        return {
          id: `${key}-${randInt(1, 999, rng)}`,
          key,
          tab: 'time',
          kind: 'clock-read',
          prompt: 'What time is shown on the analog clock?',
          startHour: hour,
          startMinute: minute,
          elapsedMinutes: 0,
          expectedTime: { hour, minute },
          answerInputType: 'time',
        };
      }
      if (roll === 1) {
        const startHour = ((randInt(1, 12, rng) - 1 + bump) % 12) + 1;
        const startMinute = randInt(1, 11, rng) * 5;
        const elapsedMinutes = randInt(3, 17, rng) * 5; // 15..85 min
        const end = addMinutes(startHour, startMinute, elapsedMinutes);
        const key = `time-add-${startHour}-${startMinute}-${elapsedMinutes}`;
        return {
          id: `${key}-${randInt(1, 999, rng)}`,
          key,
          tab: 'time',
          kind: 'add-time',
          prompt: `A class activity starts at ${formatTime(startHour, startMinute)} and lasts ${elapsedMinutes} minutes. What time does it end?`,
          startHour,
          startMinute,
          elapsedMinutes,
          expectedTime: end,
          answerInputType: 'time',
        };
      }
      const startHour = ((randInt(1, 11, rng) - 1 + bump) % 11) + 1;
      const startMinute = randInt(2, 10, rng) * 5;
      const elapsedMinutes = randInt(4, 16, rng) * 5;
      const end = addMinutes(startHour, startMinute, elapsedMinutes);
      const key = `time-elapsed-${startHour}-${startMinute}-${elapsedMinutes}`;
      return {
        id: `${key}-${randInt(1, 999, rng)}`,
        key,
        tab: 'time',
        kind: 'elapsed-minutes',
        prompt: `How many minutes pass from ${formatTime(startHour, startMinute)} to ${formatTime(end.hour, end.minute)}?`,
        startHour,
        startMinute,
        endHour: end.hour,
        endMinute: end.minute,
        expectedMinutes: elapsedMinutes,
        answerInputType: 'single',
        unitLabel: 'min',
      };
    }

    if (chosenTab === 'ruler-plot') {
      const roll = (randInt(0, 1, rng) + bump) % 2;
      if (roll === 0) {
        const quarters = ((randInt(2, 19, rng) - 2 + bump) % 18) + 2;
        const items = ['sticker strip', 'chalk piece', 'paper strip', 'bookmark', 'eraser'];
        const itemName = items[(randInt(0, items.length - 1, rng) + bump) % items.length];
        const key = `ruler-${quarters}`;
        return {
          id: `${key}-${randInt(1, 999, rng)}`,
          key,
          tab: 'ruler-plot',
          kind: 'read-ruler',
          prompt: `Measure the ${itemName} to the nearest quarter inch.`,
          quarters,
          itemName,
          answerInputType: 'quarters',
        };
      }
      const base =
        LINE_PLOT_DATASETS[(randInt(0, LINE_PLOT_DATASETS.length - 1, rng) + bump) % LINE_PLOT_DATASETS.length];
      // Slightly vary a dataset so consecutive sprint problems feel fresh
      const shift = randInt(-1, 1, rng);
      const variedQuarters = base.quarters.map((q) => Math.max(2, Math.min(18, q + shift)));
      const dataset: LinePlotDataset = { ...base, quarters: variedQuarters };
      const analysis = analyzeLinePlot(dataset.quarters);

      // Ensure unique mode for mode queries
      const queryKinds: Array<'range' | 'mode' | 'count-at'> =
        analysis.mostCommonQuarters.length === 1 ? ['range', 'mode', 'count-at'] : ['range', 'count-at'];
      const queryKind = queryKinds[(randInt(0, queryKinds.length - 1, rng) + bump) % queryKinds.length];

      if (queryKind === 'range') {
        const key = `plot-range-${dataset.id}-${shift}`;
        return {
          id: `plot-range-${randInt(1, 9999, rng)}`,
          key,
          tab: 'ruler-plot',
          kind: 'line-plot-query',
          queryKind: 'range',
          prompt: `Use the "${dataset.title}" line plot. What is the difference between the longest and shortest ${dataset.itemLabel}?`,
          dataset,
          expectedQuarters: analysis.rangeQuarters,
          answerInputType: 'quarters',
          unitLabel: 'inches',
        };
      }
      if (queryKind === 'mode') {
        const key = `plot-mode-${dataset.id}-${shift}`;
        return {
          id: `plot-mode-${randInt(1, 9999, rng)}`,
          key,
          tab: 'ruler-plot',
          kind: 'line-plot-query',
          queryKind: 'mode',
          prompt: `Use the "${dataset.title}" line plot. Which length appears most often?`,
          dataset,
          expectedQuarters: analysis.mostCommon,
          answerInputType: 'quarters',
          unitLabel: 'inches',
        };
      }
      const uniqueValues = Object.keys(analysis.counts).map(Number);
      const targetQuarters = uniqueValues[(randInt(0, uniqueValues.length - 1, rng) + bump) % uniqueValues.length];
      const key = `plot-count-${dataset.id}-${shift}-${targetQuarters}`;
      return {
        id: `plot-count-${randInt(1, 9999, rng)}`,
        key,
        tab: 'ruler-plot',
        kind: 'line-plot-query',
        queryKind: 'count-at',
        prompt: `Use the "${dataset.title}" line plot. How many ${dataset.itemLabel} measure exactly ${formatQuarterInches(targetQuarters)} inches?`,
        dataset,
        targetQuarters,
        expectedCount: analysis.counts[targetQuarters] ?? 0,
        answerInputType: 'single',
        unitLabel: dataset.itemLabel,
      };
    }

    // volume-mass
    const roll = (randInt(0, 4, rng) + bump) % 5;
    if (roll === 0) {
      const unit: MeasureUnit = rng() < 0.5 ? 'mL' : 'L';
      const val = unit === 'mL' ? (((randInt(2, 19, rng) - 2 + bump) % 18) + 2) * 50 : ((randInt(2, 9, rng) - 2 + bump) % 8) + 2;
      const key = `vm-beaker-${unit}-${val}`;
      return {
        id: `${key}-${randInt(1, 999, rng)}`,
        key,
        tab: 'volume-mass',
        kind: 'measure-read',
        prompt: `How much liquid is in the graduated beaker (in ${unit})?`,
        unit,
        op: 'read',
        valueA: val,
        expected: val,
        answerInputType: 'single',
        unitLabel: unit,
      };
    }
    if (roll === 1) {
      const unit: MeasureUnit = rng() < 0.5 ? 'g' : 'kg';
      const val = unit === 'g' ? (((randInt(2, 19, rng) - 2 + bump) % 18) + 2) * 50 : ((randInt(2, 18, rng) - 2 + bump) % 17) + 2;
      const key = `vm-scale-${unit}-${val}`;
      return {
        id: `${key}-${randInt(1, 999, rng)}`,
        key,
        tab: 'volume-mass',
        kind: 'measure-read',
        prompt: `What mass does the scale show (in ${unit})?`,
        unit,
        op: 'read',
        valueA: val,
        expected: val,
        answerInputType: 'single',
        unitLabel: unit,
      };
    }
    if (roll === 2) {
      const unit: MeasureUnit = rng() < 0.5 ? 'mL' : 'g';
      const a = (((randInt(3, 10, rng) - 3 + bump) % 8) + 3) * 50;
      const b = randInt(2, 9, rng) * 50;
      const key = `vm-add-${unit}-${a}-${b}`;
      return {
        id: `${key}-${randInt(1, 999, rng)}`,
        key,
        tab: 'volume-mass',
        kind: 'measure-story',
        prompt:
          unit === 'mL'
            ? `A lab pitcher has ${a} mL of juice and you pour in ${b} mL more. How many mL are in the pitcher now?`
            : `A rock has a mass of ${a} g and a shell has a mass of ${b} g. What is their combined mass in g?`,
        unit,
        op: 'add',
        valueA: a,
        valueB: b,
        expected: a + b,
        answerInputType: 'single',
        unitLabel: unit,
      };
    }
    if (roll === 3) {
      const unit: MeasureUnit = rng() < 0.5 ? 'mL' : 'g';
      const b = randInt(2, 8, rng) * 50;
      const diff = (((randInt(2, 8, rng) - 2 + bump) % 7) + 2) * 50;
      const a = b + diff;
      const key = `vm-sub-${unit}-${a}-${b}`;
      return {
        id: `${key}-${randInt(1, 999, rng)}`,
        key,
        tab: 'volume-mass',
        kind: 'measure-story',
        prompt:
          unit === 'mL'
            ? `A beaker starts with ${a} mL of water. You pour out ${b} mL. How many mL remain?`
            : `A pumpkin weighs ${a} g and a melon weighs ${b} g. How many more grams does the pumpkin weigh?`,
        unit,
        op: 'sub',
        valueA: a,
        valueB: b,
        expected: diff,
        answerInputType: 'single',
        unitLabel: unit,
      };
    }

    // mul or div with L or kg
    if (rng() < 0.5) {
      const groups = ((randInt(3, 7, rng) - 3 + bump) % 5) + 3;
      const each = randInt(2, 6, rng);
      const unit: MeasureUnit = rng() < 0.5 ? 'L' : 'kg';
      const key = `vm-mul-${unit}-${groups}-${each}`;
      return {
        id: `${key}-${randInt(1, 999, rng)}`,
        key,
        tab: 'volume-mass',
        kind: 'measure-story',
        prompt:
          unit === 'L'
            ? `${groups} water jugs each hold ${each} L. How many liters of water is that in all?`
            : `${groups} backpacks each have a mass of ${each} kg. What is the total mass in kg?`,
        unit,
        op: 'mul',
        valueA: groups,
        valueB: each,
        expected: groups * each,
        answerInputType: 'single',
        unitLabel: unit,
      };
    }

    const divisor = ((randInt(2, 6, rng) - 2 + bump) % 5) + 2;
    const quotient = randInt(2, 7, rng);
    const total = divisor * quotient;
    const unit: MeasureUnit = rng() < 0.5 ? 'L' : 'kg';
    const key = `vm-div-${unit}-${total}-${divisor}`;
    return {
      id: `${key}-${randInt(1, 999, rng)}`,
      key,
      tab: 'volume-mass',
      kind: 'measure-story',
      prompt:
        unit === 'L'
          ? `${total} L of lemonade is poured equally into ${divisor} pitchers. How many liters are in each pitcher?`
          : `${total} kg of flour is divided equally into ${divisor} bags. How many kg are in each bag?`,
      unit,
      op: 'div',
      valueA: total,
      valueB: divisor,
      expected: quotient,
      answerInputType: 'single',
      unitLabel: unit,
    };
  };

  let candidate = buildOne(0);
  for (
    let attempt = 1;
    attempt <= 12 &&
    prevKey !== undefined &&
    (candidate.key === prevKey || prevKey.startsWith(`${candidate.key}-`));
    attempt += 1
  ) {
    candidate = buildOne(attempt > 8 ? attempt - 8 : 0);
  }
  return candidate;
}

export interface RulerPlotDemoStep {
  title: string;
  narration: string;
  highlight: number[];
}

export function buildRulerPlotDemoSteps(
  rulerQuarters: number,
  datasetTitle: string,
  plotAnalysis: LinePlotAnalysis
): RulerPlotDemoStep[] {
  const minStr = formatQuarterInches(plotAnalysis.minQuarters);
  const maxStr = formatQuarterInches(plotAnalysis.maxQuarters);
  const rangeStr = formatQuarterInches(plotAnalysis.rangeQuarters);
  const modeStr = formatQuarterInches(plotAnalysis.mostCommon);
  return [
    {
      title: '1. Read quarter-inch marks from 0',
      narration: `Each whole inch is split into 4 equal quarter-inches (¼, ½, ¾, 1). Here, the ruler highlights ${formatQuarterInches(rulerQuarters)} inches, and the "${datasetTitle}" line plot shows ${plotAnalysis.totalCount} measurements.`,
      highlight: [],
    },
    {
      title: '2. Locate shortest & longest values',
      narration: `Scan the leftmost and rightmost X marks: shortest is ${minStr} in and longest is ${maxStr} in.`,
      highlight: [plotAnalysis.minQuarters, plotAnalysis.maxQuarters],
    },
    {
      title: '3. Subtract to find the range',
      narration: `Find the difference between longest and shortest: ${maxStr} − ${minStr} = ${rangeStr} inches.`,
      highlight: [plotAnalysis.minQuarters, plotAnalysis.maxQuarters],
    },
    {
      title: '4. Find the most common measurement',
      narration: `Look for the tallest stack of X marks: ${modeStr} inches appears ${plotAnalysis.counts[plotAnalysis.mostCommon] ?? 0} times!`,
      highlight: plotAnalysis.mostCommonQuarters,
    },
  ];
}
