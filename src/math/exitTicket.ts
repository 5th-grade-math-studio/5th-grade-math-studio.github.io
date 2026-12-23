import { formatFraction, formatMixed, fractionsEqual, parseFractionInput, simplifyFraction } from './fractions.ts';
import { exactNumericStringsEqual, getPowerOfTenInfo, METRIC_PRESETS, shiftByPowerOfTen } from './powersOfTen.ts';
import { compareDecimals, decimalsEqual, roundDecimal } from './decimalsPlaceValue.ts';
import { solveUnlikeFractions } from './fractionsUnlike.ts';
import { PATTERN_PRESETS, SHAPE_PRESETS } from './coordinatePlane.ts';
import { generateEqualGroupsSprintProblem, getEqualGroupsFeedback } from './g3EqualGroups.ts';
import { generateScaledGraphSprintItem, getScaledGraphFeedback } from './g3ScaledGraphs.ts';
import {
  solveCompositeLShape,
  solveDistributiveArea,
  solveTilingArea,
  getCompositeFeedback,
  getDistributiveFeedback,
  getTilingFeedback,
} from './g3AreaMultiplication.ts';
import {
  getAddSprintFeedback,
  getSubSprintFeedback,
  roundWithin1000,
  solveAddWithin1000,
  solveSubtractWithin1000,
} from './g3AddSub1000.ts';
import {
  buildDivisionInterpretation,
  buildUnknownFactorProblem,
  getMultiplicationDivisionFeedback,
  SHARE_GROUP_THEME_LIST,
} from './g3MultiplicationDivision.ts';
import {
  COMPARE_PRESETS as G3_COMPARE_PRESETS,
  compareG3Fractions,
} from './g3FractionsNumberLine.ts';
import {
  addMinutes,
  analyzeLinePlot,
  checkElapsedMinutesAnswer,
  checkTimeAnswer,
  formatQuarterInches,
  formatTime,
  LINE_PLOT_DATASETS,
  parseQuarterInchInput,
  quarterInchesToMixed,
  type MeasureOp,
  type MeasureUnit,
} from './g3MeasurementTime.ts';
import {
  compareRectPair,
  RECT_COMPARE_PRESETS,
} from './g3ShapesPerimeter.ts';
import {
  getFactorPairs,
  getLcm,
  getPrimeClassificationFeedback,
  isPrime,
  MULTIPLE_PAIR_PRESETS,
  PRIME_PRESETS,
} from './g4FactorsMultiples.ts';
import {
  BENCHMARK_PRESETS,
  COMPARE_PRESETS as G4_COMPARE_PRESETS,
  compareToHalf,
  compareTwoFractions,
  getBenchmarkCompareFeedback,
  getFractionCompareFeedback,
} from './g4FractionEquivalence.ts';
import {
  checkFractionOpsAttempt,
  formatMixedLike,
  generateG4Unit3SprintProblem,
} from './g4FractionOperations.ts';
import {
  addTenthsAndHundredths,
  compareHundredthsDecimals,
  compareWholeNumbers,
  DECIMAL_PAIR_PRESETS,
  formatWholeComma,
  getHundredthsCompareFeedback,
  hundredthsEqual,
  parseHundredthsDecimal,
  roundWholeNumber,
  shiftWholeByTen,
  type RoundPlace,
} from './g4PlaceValueDecimals.ts';
import {
  checkConversionGuess,
  checkMultiplicativeComparisonGuess,
  generateComparisonProblem,
  generateConversionProblem,
} from './g4ComparisonMeasurement.ts';
import {
  formatInt,
  generateDivide1dProblem,
  generateMultiply1dProblem,
  generateMultiply2dProblem,
  getDivisionSprintFeedback,
  solveDivide1d,
  solveMultiply1d,
  solveMultiply2d,
} from './g4MultiDigitOps.ts';
import {
  classifyAngle,
  G4_SHAPES,
  getAngleSumFeedback,
  getShapeSymmetryFeedback,
  solveAngleSum,
} from './g4AnglesShapes.ts';

export type ExitTicketGrade = 3 | 4 | 5;

export type ExitTicketTopic =
  | 'g3-mixed'
  | 'g3-unit-1'
  | 'g3-unit-2'
  | 'g3-unit-3'
  | 'g3-unit-4'
  | 'g3-unit-5'
  | 'g3-unit-6'
  | 'g3-unit-7'
  | 'g4-mixed'
  | 'g4-unit-1'
  | 'g4-unit-2'
  | 'g4-unit-3'
  | 'g4-unit-4'
  | 'g4-unit-5'
  | 'g4-unit-6'
  | 'g4-unit-7'
  | 'unit-1'
  | 'unit-2'
  | 'unit-3'
  | 'unit-4'
  | 'unit-5'
  | 'unit-6'
  | 'unit-7'
  | 'mixed';

export interface ExitTicketTopicMeta {
  id: ExitTicketTopic;
  grade: ExitTicketGrade;
  label: string;
  shortLabel: string;
  standards: string;
}

export const EXIT_TICKET_TOPICS: ExitTicketTopicMeta[] = [
  { id: 'g3-mixed', grade: 3, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 3rd-Grade CCSS' },
  { id: 'g3-unit-1', grade: 3, label: 'Unit 1 · Equal Groups, Arrays & Scaled Graphs', shortLabel: 'Unit 1', standards: '3.OA.A.1–3, 3.MD.B.3' },
  { id: 'g3-unit-2', grade: 3, label: 'Unit 2 · Area & Multiplication', shortLabel: 'Unit 2', standards: '3.MD.C.5–7' },
  { id: 'g3-unit-3', grade: 3, label: 'Unit 3 · Add & Subtract Within 1,000', shortLabel: 'Unit 3', standards: '3.NBT.A.1–2' },
  { id: 'g3-unit-4', grade: 3, label: 'Unit 4 · Relating Multiplication & Division', shortLabel: 'Unit 4', standards: '3.OA.A–C' },
  { id: 'g3-unit-5', grade: 3, label: 'Unit 5 · Fractions as Numbers', shortLabel: 'Unit 5', standards: '3.NF.A.1–3' },
  { id: 'g3-unit-6', grade: 3, label: 'Unit 6 · Measurement, Time & Line Plots', shortLabel: 'Unit 6', standards: '3.MD.A–B' },
  { id: 'g3-unit-7', grade: 3, label: 'Unit 7 · Shapes & Perimeter', shortLabel: 'Unit 7', standards: '3.G.A.1, 3.MD.D.8' },
  { id: 'g4-mixed', grade: 4, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 4th-Grade CCSS' },
  { id: 'g4-unit-1', grade: 4, label: 'Unit 1 · Factors, Primes & Multiples', shortLabel: 'Unit 1', standards: '4.OA.B.4' },
  { id: 'g4-unit-2', grade: 4, label: 'Unit 2 · Fraction Equivalence & Comparison', shortLabel: 'Unit 2', standards: '4.NF.A.1–2' },
  { id: 'g4-unit-3', grade: 4, label: 'Unit 3 · Extending Operations to Fractions', shortLabel: 'Unit 3', standards: '4.NF.B.3–4' },
  { id: 'g4-unit-4', grade: 4, label: 'Unit 4 · Hundredths to Hundred Thousands', shortLabel: 'Unit 4', standards: '4.NBT.A, 4.NF.C' },
  { id: 'g4-unit-5', grade: 4, label: 'Unit 5 · Comparison & Measurement', shortLabel: 'Unit 5', standards: '4.OA.A, 4.MD.A' },
  { id: 'g4-unit-6', grade: 4, label: 'Unit 6 · Multi-Digit × and ÷', shortLabel: 'Unit 6', standards: '4.NBT.B.5–6' },
  { id: 'g4-unit-7', grade: 4, label: 'Unit 7 · Angles & Properties of Shapes', shortLabel: 'Unit 7', standards: '4.MD.C, 4.G.A' },
  { id: 'mixed', grade: 5, label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 5th-Grade CCSS' },
  { id: 'unit-1', grade: 5, label: 'Unit 1 · Volume', shortLabel: 'Unit 1', standards: '5.MD.C.3–5' },
  { id: 'unit-2', grade: 5, label: 'Unit 2 · Fractions as Division', shortLabel: 'Unit 2', standards: '5.NF.B.3–4' },
  { id: 'unit-3', grade: 5, label: 'Unit 3 · Multiply & Divide Fractions', shortLabel: 'Unit 3', standards: '5.NF.B.4–7' },
  { id: 'unit-4', grade: 5, label: 'Unit 4 · Multi-Digit Whole Numbers', shortLabel: 'Unit 4', standards: '5.NBT.B.5–6' },
  { id: 'unit-5', grade: 5, label: 'Unit 5 · Place Value & Decimals', shortLabel: 'Unit 5', standards: '5.NBT.A.3–4' },
  { id: 'unit-6', grade: 5, label: 'Unit 6 · Unlike Fractions & Powers of 10', shortLabel: 'Unit 6', standards: '5.NF.A.1–2, 5.NBT.A.2, 5.MD.A.1' },
  { id: 'unit-7', grade: 5, label: 'Unit 7 · Coordinate Plane & Patterns', shortLabel: 'Unit 7', standards: '5.G.A.1–2, 5.OA.B.3' },
];

export function getExitTicketTopicsForGrade(grade: ExitTicketGrade): ExitTicketTopicMeta[] {
  return EXIT_TICKET_TOPICS.filter((t) => t.grade === grade);
}

export function getDefaultTopicForGrade(grade: ExitTicketGrade): ExitTicketTopic {
  if (grade === 3) return 'g3-mixed';
  if (grade === 4) return 'g4-mixed';
  return 'mixed';
}

export function parseExitTicketGrade(raw?: string, fallbackTopic?: string): ExitTicketGrade {
  if (raw === '3') return 3;
  if (raw === '4') return 4;
  if (raw === '5') return 5;
  if (fallbackTopic?.startsWith('g3-')) return 3;
  if (fallbackTopic?.startsWith('g4-')) return 4;
  return 5;
}

export type ExitTicketInputKind = 'number' | 'decimal' | 'fraction' | 'pair' | 'time' | 'choice';

export interface ExitTicketQuestion {
  id: string;
  unitLabel: string;
  standard: string;
  prompt: string;
  hint: string;
  inputKind: ExitTicketInputKind;
  placeholder?: string;
  choices?: string[];
  expectedDisplay: string;
  checkAnswer: (raw: string) => { ok: boolean; feedback: string };
}

/** Deterministic PRNG so stateless hash URLs recreate the exact same ticket on every device */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 899999) + 100000;
}

function parseStrictWhole(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const n = Number.parseInt(cleaned, 10);
  return Number.isSafeInteger(n) ? n : null;
}

export function parseExitTicketTopic(raw?: string, grade?: ExitTicketGrade): ExitTicketTopic {
  if (raw) {
    const match = EXIT_TICKET_TOPICS.find((t) => t.id === raw);
    if (match && (!grade || match.grade === grade)) {
      return match.id;
    }
  }
  return grade ? getDefaultTopicForGrade(grade) : 'mixed';
}

export function parseExitTicketCount(raw?: string): 3 | 4 | 5 {
  if (raw === '3') return 3;
  if (raw === '4') return 4;
  return 5;
}

export function parseExitTicketSeed(raw?: string): number {
  const n = Number.parseInt(raw ?? '', 10);
  if (Number.isInteger(n) && n > 0 && n <= 9999999) return n;
  return 202605;
}

function buildUnit1(rng: () => number, idx: number): ExitTicketQuestion {
  const l = randInt(rng, 2, 7);
  const w = randInt(rng, 2, 5);
  const h = randInt(rng, 2, 5);
  const vol = l * w * h;
  return {
    id: `u1-${idx}`,
    unitLabel: 'Unit 1 · Volume',
    standard: '5.MD.C.5',
    prompt: `A rectangular prism is ${l} units long, ${w} units wide, and ${h} units tall. What is its volume in cubic units?`,
    hint: `Multiply base area (${l} × ${w} = ${l * w}) by height (${h}).`,
    inputKind: 'number',
    placeholder: 'cubic units',
    expectedDisplay: String(vol),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number of cubic units.' };
      if (n === vol) return { ok: true, feedback: `Exact! ${l} × ${w} × ${h} = ${vol} cubic units.` };
      if (n === l + w + h) {
        return { ok: false, feedback: `Careful — you added the side lengths! Multiply length × width × height (${l} × ${w} × ${h}).` };
      }
      return { ok: false, feedback: `Not quite. Try (${l} × ${w}) × ${h}.` };
    },
  };
}

function buildUnit2(rng: () => number, idx: number): ExitTicketQuestion {
  const variant = idx % 2;
  if (variant === 0) {
    const b = randInt(rng, 3, 8);
    let a = randInt(rng, 2, 7);
    if (a % b === 0) a += 1;
    const expected = simplifyFraction({ num: a, den: b });
    const display = `${a}/${b}`;
    return {
      id: `u2-${idx}`,
      unitLabel: 'Unit 2 · Fractions as Division',
      standard: '5.NF.B.3',
      prompt: `${a} sandwiches are shared equally among ${b} friends. Write each friend's share as a fraction (like a/b).`,
      hint: `Sharing ${a} wholes among ${b} people equals ${a} ÷ ${b}. Put the dividend on top and the divisor on the bottom.`,
      inputKind: 'fraction',
      placeholder: 'a/b',
      expectedDisplay: display,
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (parsed && fractionsEqual(parsed, expected)) {
          const mixedDisplay = formatMixed(expected);
          const extra = mixedDisplay !== display ? ` (${mixedDisplay})` : '';
          return { ok: true, feedback: `Right! ${a} ÷ ${b} = ${display}${extra}.` };
        }
        if (parsed && fractionsEqual(parsed, { num: b, den: a })) {
          return { ok: false, feedback: `Check the order: dividend (${a}) goes on TOP, divisor (${b}) goes on BOTTOM.` };
        }
        return { ok: false, feedback: `Write ${a} divided by ${b} as a fraction: numerator ÷ denominator.` };
      },
    };
  }
  const w = randInt(rng, 2, 6);
  const d = randInt(rng, 3, 8);
  const n = randInt(rng, 1, d - 1);
  const expected = simplifyFraction({ num: w * n, den: d });
  const display = formatMixed(expected);
  return {
    id: `u2-${idx}`,
    unitLabel: 'Unit 2 · Whole × Fraction',
    standard: '5.NF.B.4a',
    prompt: `Multiply: ${w} × ${n}/${d}. Enter a fraction or mixed number.`,
    hint: `Multiply the whole number (${w}) by the numerator (${n}) and keep the denominator (${d}).`,
    inputKind: 'fraction',
    placeholder: 'e.g. 6/5',
    expectedDisplay: display,
    checkAnswer: (raw) => {
      const parsed = parseFractionInput(raw);
      if (parsed && fractionsEqual(parsed, expected)) {
        return { ok: true, feedback: `Exact! ${w} × ${n}/${d} = ${w * n}/${d} = ${display}.` };
      }
      return { ok: false, feedback: `Try (${w} × ${n}) / ${d} — remember the denominator stays ${d}!` };
    },
  };
}

function buildUnit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const denA = pick(rng, [2, 3, 4, 5]);
    const numA = randInt(rng, 1, denA - 1);
    const denB = pick(rng, [2, 3, 4, 5]);
    const numB = randInt(rng, 1, denB - 1);
    const expected = simplifyFraction({ num: numA * numB, den: denA * denB });
    const display = formatFraction(expected, false);
    return {
      id: `u3-${idx}`,
      unitLabel: 'Unit 3 · Multiply Fractions',
      standard: '5.NF.B.4b',
      prompt: `Find the product: ${numA}/${denA} × ${numB}/${denB}.`,
      hint: `Multiply top × top (${numA} × ${numB}) and bottom × bottom (${denA} × ${denB}).`,
      inputKind: 'fraction',
      placeholder: 'a/b',
      expectedDisplay: display,
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (parsed && fractionsEqual(parsed, expected)) {
          return { ok: true, feedback: `Spot on! ${numA}/${denA} × ${numB}/${denB} = ${display}.` };
        }
        return { ok: false, feedback: `Multiply straight across: (${numA} × ${numB}) / (${denA} × ${denB}).` };
      },
    };
  }
  if (mode === 1) {
    const start = randInt(rng, 4, 12);
    const frac = pick(rng, [
      { num: 3, den: 4, ans: 'Less than' },
      { num: 4, den: 4, ans: 'Equal to' },
      { num: 5, den: 4, ans: 'Greater than' },
      { num: 2, den: 3, ans: 'Less than' },
      { num: 3, den: 2, ans: 'Greater than' },
    ]);
    return {
      id: `u3-${idx}`,
      unitLabel: 'Unit 3 · Fraction Scaling',
      standard: '5.NF.B.5',
      prompt: `Without calculating, ${start} × ${frac.num}/${frac.den} is ______ ${start}.`,
      hint: `Compare ${frac.num}/${frac.den} to 1 whole (< 1 shrinks, = 1 stays equal, > 1 grows).`,
      inputKind: 'choice',
      choices: ['Less than', 'Equal to', 'Greater than'],
      expectedDisplay: frac.ans,
      checkAnswer: (raw) => {
        if (raw.trim() === frac.ans) {
          return { ok: true, feedback: `Correct! Because ${frac.num}/${frac.den} is ${frac.ans.toLowerCase()} 1.` };
        }
        return { ok: false, feedback: `Check whether ${frac.num}/${frac.den} is less than, equal to, or greater than 1.` };
      },
    };
  }
  const w = randInt(rng, 2, 5);
  const d = randInt(rng, 2, 5);
  const wholeFirst = rng() < 0.5;
  if (wholeFirst) {
    const ans = w * d;
    return {
      id: `u3-${idx}`,
      unitLabel: 'Unit 3 · Unit Fraction ÷',
      standard: '5.NF.B.7',
      prompt: `Divide: ${w} ÷ 1/${d} = ?`,
      hint: `How many 1/${d} pieces fit inside ${w} wholes?`,
      inputKind: 'number',
      placeholder: 'whole #',
      expectedDisplay: String(ans),
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (parsed && fractionsEqual(parsed, { num: ans, den: 1 })) {
          return { ok: true, feedback: `Exact! ${w} wholes hold ${w} × ${d} = ${ans} pieces.` };
        }
        return { ok: false, feedback: `Each whole has ${d} pieces of size 1/${d}. Multiply ${w} × ${d}!` };
      },
    };
  }
  const ansLabel = `1/${w * d}`;
  return {
    id: `u3-${idx}`,
    unitLabel: 'Unit 3 · Unit Fraction ÷',
    standard: '5.NF.B.7',
    prompt: `Divide: 1/${d} ÷ ${w} = ?`,
    hint: `Split one 1/${d} piece into ${w} equal slices.`,
    inputKind: 'fraction',
    placeholder: '1/?',
    expectedDisplay: ansLabel,
    checkAnswer: (raw) => {
      const parsed = parseFractionInput(raw);
      if (parsed && fractionsEqual(parsed, { num: 1, den: w * d })) {
        return { ok: true, feedback: `Exact! 1/${d} ÷ ${w} = ${ansLabel}.` };
      }
      return { ok: false, feedback: `Sharing a small fraction makes an even smaller fraction: 1/(${d} × ${w}).` };
    },
  };
}

function buildUnit4(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const a = randInt(rng, 21, 89);
    const b = randInt(rng, 12, 39);
    const prod = a * b;
    return {
      id: `u4-${idx}`,
      unitLabel: 'Unit 4 · Multiplication',
      standard: '5.NBT.B.5',
      prompt: `Multiply: ${a} × ${b} = ?`,
      hint: `Break into partial products: (${a} × ${Math.floor(b / 10) * 10}) + (${a} × ${b % 10}).`,
      inputKind: 'number',
      placeholder: 'product',
      expectedDisplay: prod.toLocaleString('en-US'),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the product.' };
        if (n === prod) return { ok: true, feedback: `Awesome! ${a} × ${b} = ${prod.toLocaleString('en-US')}.` };
        return { ok: false, feedback: `Double-check your tens-row 0 placeholder when multiplying ${a} × ${b}.` };
      },
    };
  }
  const divisor = randInt(rng, 12, 34);
  const quotient = randInt(rng, 14, 42);
  const dividend = divisor * quotient;
  return {
    id: `u4-${idx}`,
    unitLabel: 'Unit 4 · Box Division',
    standard: '5.NBT.B.6',
    prompt: `Divide: ${dividend.toLocaleString('en-US')} ÷ ${divisor} = ?`,
    hint: `Check your difference < ${divisor} after subtracting in every box!`,
    inputKind: 'number',
    placeholder: 'quotient',
    expectedDisplay: String(quotient),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number for the quotient.' };
      if (n === quotient) return { ok: true, feedback: `Exact! ${quotient} × ${divisor} = ${dividend.toLocaleString('en-US')}.` };
      return { ok: false, feedback: `Not quite. Try multiplying your answer by ${divisor} to check against ${dividend}.` };
    },
  };
}

function buildUnit5(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const pairs: Array<[string, string]> = [
      ['3.4', '3.38'],
      ['5.09', '5.1'],
      ['0.7', '0.685'],
      ['4.20', '4.2'],
      ['2.54', '2.45'],
      ['6.8', '6.79'],
    ];
    const [a, b] = pick(rng, pairs);
    const cmp = compareDecimals(a, b);
    const ans = cmp.relation;
    return {
      id: `u5-${idx}`,
      unitLabel: 'Unit 5 · Compare Decimals',
      standard: '5.NBT.A.3',
      prompt: `Compare: ${a} ___ ${b}`,
      hint: `Line up the decimal points and add trailing zeros so both numbers have the same length.`,
      inputKind: 'choice',
      choices: ['<', '=', '>'],
      expectedDisplay: ans,
      checkAnswer: (raw) => {
        if (raw.trim() === ans) return { ok: true, feedback: `Correct! ${a} ${ans} ${b}.` };
        return { ok: false, feedback: `Watch out for the length trap! Compare tenths first, then hundredths.` };
      },
    };
  }
  const vals = ['4.672', '3.845', '7.259', '12.481', '9.354', '2.718'];
  const n = pick(rng, vals);
  const target = pick(rng, ['tenths', 'hundredths'] as const);
  const rounded = roundDecimal(n, target);
  return {
    id: `u5-${idx}`,
    unitLabel: 'Unit 5 · Round Decimals',
    standard: '5.NBT.A.4',
    prompt: `Round ${n} to the nearest ${target === 'tenths' ? 'tenth' : 'hundredth'}.`,
    hint: `Look one digit to the right of the ${target} place: 5 or more rounds up!`,
    inputKind: 'decimal',
    placeholder: target === 'tenths' ? '0.0' : '0.00',
    expectedDisplay: rounded.roundedStr,
    checkAnswer: (raw) => {
      if (decimalsEqual(raw, rounded.roundedStr)) {
        return { ok: true, feedback: `Exact! ${n} rounds to ${rounded.roundedStr}.` };
      }
      return { ok: false, feedback: `Look one place to the right of the ${target} place: 5 or more rounds up, less than 5 rounds down.` };
    },
  };
}

function buildUnit6(rng: () => number, idx: number): ExitTicketQuestion {
  const kind = idx % 3;
  if (kind === 0) {
    const preset = pick(rng, [
      { op: 'add' as const, w1: 0, n1: 1, d1: 2, w2: 0, n2: 1, d2: 3 },
      { op: 'add' as const, w1: 0, n1: 1, d1: 4, w2: 0, n2: 2, d2: 3 },
      { op: 'add' as const, w1: 0, n1: 2, d1: 5, w2: 0, n2: 1, d2: 2 },
      { op: 'sub' as const, w1: 0, n1: 3, d1: 4, w2: 0, n2: 1, d2: 3 },
      { op: 'sub' as const, w1: 0, n1: 5, d1: 6, w2: 0, n2: 1, d2: 2 },
    ]);
    const sol = solveUnlikeFractions(
      preset.op,
      { whole: preset.w1, num: preset.n1, den: preset.d1 },
      { whole: preset.w2, num: preset.n2, den: preset.d2 }
    );
    const sym = preset.op === 'add' ? '+' : '−';
    return {
      id: `u6-${idx}`,
      unitLabel: 'Unit 6 · Unlike Fractions',
      standard: '5.NF.A.1',
      prompt: `Solve: ${preset.n1}/${preset.d1} ${sym} ${preset.n2}/${preset.d2} = ?`,
      hint: `Find a common denominator (${sol.lcd}) first — do NOT add or subtract denominators straight across!`,
      inputKind: 'fraction',
      placeholder: 'a/b',
      expectedDisplay: sol.formattedAnswer,
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (parsed && fractionsEqual(parsed, sol.simplified)) {
          return {
            ok: true,
            feedback: `Exact! ${sol.aEquivNum}/${sol.lcd} ${sym} ${sol.bEquivNum}/${sol.lcd} = ${sol.formattedAnswer}.`,
          };
        }
        return { ok: false, feedback: `Convert both fractions to denominator ${sol.lcd} first, then ${preset.op === 'add' ? 'add' : 'subtract'}.` };
      },
    };
  }
  if (kind === 1) {
    const input = pick(rng, ['4.75', '0.62', '12.4', '540', '3.08', '82.5']);
    const op = rng() < 0.5 ? 'mul' : 'div';
    const exp = randInt(rng, 1, 3);
    const sol = shiftByPowerOfTen(input, op, exp);
    const sym = op === 'mul' ? '×' : '÷';
    const info = getPowerOfTenInfo(exp);
    return {
      id: `u6-${idx}`,
      unitLabel: 'Unit 6 · Powers of 10',
      standard: '5.NBT.A.2',
      prompt: `Solve: ${input} ${sym} ${info.symbol} = ?`,
      hint: `Shift every digit ${exp} place(s) ${op === 'mul' ? 'LEFT' : 'RIGHT'}.`,
      inputKind: 'decimal',
      placeholder: 'answer',
      expectedDisplay: sol.result,
      checkAnswer: (raw) => {
        if (exactNumericStringsEqual(raw, sol.result)) {
          return { ok: true, feedback: `Spot on! ${sol.narration}` };
        }
        return { ok: false, feedback: `Remember ${info.symbol} = ${info.valueStr}. Shift ${exp} place(s) ${op === 'mul' ? 'LEFT' : 'RIGHT'}.` };
      },
    };
  }
  const m = pick(rng, METRIC_PRESETS);
  return {
    id: `u6-${idx}`,
    unitLabel: 'Unit 6 · Metric Conversions',
    standard: '5.MD.A.1',
    prompt: `Convert ${m.value} ${m.fromUnit} to ${m.toUnit}.`,
    hint: `Use ${m.op === 'mul' ? '×' : '÷'} ${getPowerOfTenInfo(m.exponent).symbol}.`,
    inputKind: 'decimal',
    placeholder: m.toUnit,
    expectedDisplay: m.result,
    checkAnswer: (raw) => {
      if (exactNumericStringsEqual(raw, m.result)) return { ok: true, feedback: m.explanation };
      return { ok: false, feedback: `Shift every digit ${m.exponent} place(s) ${m.op === 'mul' ? 'LEFT (bigger number)' : 'RIGHT (smaller number)'}.` };
    },
  };
}

function buildUnit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    if (idx < 3) {
      const shape = pick(rng, SHAPE_PRESETS);
      const target = shape.vertices[shape.missingIndex];
      const given = shape.vertices
        .filter((_, i) => i !== shape.missingIndex)
        .map((v) => `${v.label}(${v.x}, ${v.y})`)
        .join(', ');
      return {
        id: `u7-${idx}`,
        unitLabel: 'Unit 7 · Coordinate Shapes',
        standard: '5.G.A.2',
        prompt: `A ${shape.name} has corners ${given}. What is the missing corner ${target.label}? Enter as (x, y).`,
        hint: shape.missingHint,
        inputKind: 'pair',
        placeholder: 'x, y',
        expectedDisplay: `(${target.x}, ${target.y})`,
        checkAnswer: (raw) => {
          const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
          if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 3, 6.' };
          const gx = Number.parseInt(m[1], 10);
          const gy = Number.parseInt(m[2], 10);
          if (gx === target.x && gy === target.y) {
            return { ok: true, feedback: `Exact corner! ${target.label}(${target.x}, ${target.y}).` };
          }
          if (target.x !== target.y && gx === target.y && gy === target.x) {
            return { ok: false, feedback: 'Swapped! Remember (x, y) goes across (right) first, then up.' };
          }
          return { ok: false, feedback: shape.missingHint };
        },
      };
    }

    const x0 = randInt(rng, 1, 4);
    const y0 = randInt(rng, 1, 4);
    const w = randInt(rng, 2, 5);
    const h = randInt(rng, 2, 5);
    const shapeName = w === h ? 'square' : 'rectangle';
    const vertices = [
      { label: 'A', x: x0, y: y0 },
      { label: 'B', x: x0 + w, y: y0 },
      { label: 'C', x: x0 + w, y: y0 + h },
      { label: 'D', x: x0, y: y0 + h },
    ];
    const missingIndex = randInt(rng, 0, 3);
    const target = vertices[missingIndex];
    const given = vertices
      .filter((_, i) => i !== missingIndex)
      .map((v) => `${v.label}(${v.x}, ${v.y})`)
      .join(', ');
    const hintText = `Opposite sides of a ${shapeName} align: match x with the vertical neighbor and y with the horizontal neighbor.`;

    return {
      id: `u7-${idx}`,
      unitLabel: 'Unit 7 · Coordinate Shapes',
      standard: '5.G.A.2',
      prompt: `A ${shapeName} on a coordinate grid has corners ${given}. What is the missing corner ${target.label}? Enter as (x, y).`,
      hint: hintText,
      inputKind: 'pair',
      placeholder: 'x, y',
      expectedDisplay: `(${target.x}, ${target.y})`,
      checkAnswer: (raw) => {
        const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
        if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 3, 6.' };
        const gx = Number.parseInt(m[1], 10);
        const gy = Number.parseInt(m[2], 10);
        if (gx === target.x && gy === target.y) {
          return { ok: true, feedback: `Exact corner! ${target.label}(${target.x}, ${target.y}).` };
        }
        if (target.x !== target.y && gx === target.y && gy === target.x) {
          return { ok: false, feedback: 'Swapped! Remember (x, y) goes across (right) first, then up.' };
        }
        return { ok: false, feedback: hintText };
      },
    };
  }

  if (mode === 1) {
    if (idx < 3) {
      const pat = pick(rng, PATTERN_PRESETS);
      const shown = pat.points.slice(0, pat.points.length - 1);
      const next = pat.points[pat.points.length - 1];
      const shownStr = shown.map((p) => `(${p.x}, ${p.y})`).join(', ');
      return {
        id: `u7-${idx}`,
        unitLabel: 'Unit 7 · Number Patterns',
        standard: '5.OA.B.3',
        prompt: `Find the next ordered pair in the pattern "${pat.label}": ${shownStr}, ___`,
        hint: `Rule for x: ${pat.ruleXLabel}. Rule for y: ${pat.ruleYLabel}.`,
        inputKind: 'pair',
        placeholder: 'x, y',
        expectedDisplay: `(${next.x}, ${next.y})`,
        checkAnswer: (raw) => {
          const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
          if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 5, 10.' };
          const gx = Number.parseInt(m[1], 10);
          const gy = Number.parseInt(m[2], 10);
          if (gx === next.x && gy === next.y) {
            return { ok: true, feedback: `Exact! Next point is (${next.x}, ${next.y}).` };
          }
          if (next.x !== next.y && gx === next.y && gy === next.x) {
            return { ok: false, feedback: 'Swapped! Put x first and y second.' };
          }
          return { ok: false, feedback: `Apply ${pat.ruleXLabel} to x and ${pat.ruleYLabel} to y.` };
        },
      };
    }

    const stepX = pick(rng, [1, 2]);
    const stepY = randInt(rng, 2, 4);
    const startX = randInt(rng, 0, 2);
    const startY = randInt(rng, 0, 3);
    const points = Array.from({ length: 4 }, (_, k) => ({
      x: startX + k * stepX,
      y: startY + k * stepY,
    }));
    const shown = points.slice(0, 3);
    const next = points[3];
    const shownStr = shown.map((p) => `(${p.x}, ${p.y})`).join(', ');
    const ruleXLabel = `Start ${startX}, +${stepX}`;
    const ruleYLabel = `Start ${startY}, +${stepY}`;

    return {
      id: `u7-${idx}`,
      unitLabel: 'Unit 7 · Number Patterns',
      standard: '5.OA.B.3',
      prompt: `Find the next ordered pair in the pattern (x: ${ruleXLabel}; y: ${ruleYLabel}): ${shownStr}, ___`,
      hint: `Add +${stepX} to the previous x-coordinate and +${stepY} to the previous y-coordinate.`,
      inputKind: 'pair',
      placeholder: 'x, y',
      expectedDisplay: `(${next.x}, ${next.y})`,
      checkAnswer: (raw) => {
        const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
        if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 5, 10.' };
        const gx = Number.parseInt(m[1], 10);
        const gy = Number.parseInt(m[2], 10);
        if (gx === next.x && gy === next.y) {
          return { ok: true, feedback: `Exact! Next point is (${next.x}, ${next.y}).` };
        }
        if (next.x !== next.y && gx === next.y && gy === next.x) {
          return { ok: false, feedback: 'Swapped! Put x first and y second.' };
        }
        return { ok: false, feedback: `Apply ${ruleXLabel} to x and ${ruleYLabel} to y.` };
      },
    };
  }

  // mode === 2: First-quadrant grid navigation & ordered-pair interpretation (5.G.A.1)
  if (rng() < 0.5) {
    const sx = randInt(rng, 0, 4);
    const sy = randInt(rng, 0, 4);
    const dx = randInt(rng, 1, 5);
    const dy = randInt(rng, 1, 5);
    const tx = sx + dx;
    const ty = sy + dy;
    const hintText = 'Add the rightward shift to the x-coordinate and the upward shift to the y-coordinate.';
    return {
      id: `u7-${idx}`,
      unitLabel: 'Unit 7 · Coordinate Grid',
      standard: '5.G.A.1',
      prompt: `Start at (${sx}, ${sy}) on a coordinate grid. Move ${dx} ${dx === 1 ? 'unit' : 'units'} right along the x-axis and ${dy} ${dy === 1 ? 'unit' : 'units'} up along the y-axis. What ordered pair (x, y) do you land on?`,
      hint: hintText,
      inputKind: 'pair',
      placeholder: 'x, y',
      expectedDisplay: `(${tx}, ${ty})`,
      checkAnswer: (raw) => {
        const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
        if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 4, 7.' };
        const gx = Number.parseInt(m[1], 10);
        const gy = Number.parseInt(m[2], 10);
        if (gx === tx && gy === ty) {
          return { ok: true, feedback: `Spot on! (${sx} + ${dx}, ${sy} + ${dy}) = (${tx}, ${ty}).` };
        }
        if (tx !== ty && gx === ty && gy === tx) {
          return { ok: false, feedback: 'Swapped! Remember (x, y) lists right (x) first, then up (y).' };
        }
        return { ok: false, feedback: hintText };
      },
    };
  }

  const tx = randInt(rng, 1, 9);
  let ty = randInt(rng, 1, 9);
  if (ty === tx) ty = (tx % 9) + 1;
  const hintText = 'In (x, y), the first number is distance right along the x-axis and the second number is distance up along the y-axis.';
  return {
    id: `u7-${idx}`,
    unitLabel: 'Unit 7 · Coordinate Grid',
    standard: '5.G.A.1',
    prompt: `Starting from the origin (0, 0), a point is ${tx} ${tx === 1 ? 'unit' : 'units'} right along the x-axis and ${ty} ${ty === 1 ? 'unit' : 'units'} up along the y-axis. Write its ordered pair (x, y).`,
    hint: hintText,
    inputKind: 'pair',
    placeholder: 'x, y',
    expectedDisplay: `(${tx}, ${ty})`,
    checkAnswer: (raw) => {
      const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
      if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 4, 7.' };
      const gx = Number.parseInt(m[1], 10);
      const gy = Number.parseInt(m[2], 10);
      if (gx === tx && gy === ty) {
        return { ok: true, feedback: `Exact! Right ${tx}, up ${ty} lands at (${tx}, ${ty}).` };
      }
      if (gx === ty && gy === tx) {
        return { ok: false, feedback: 'Swapped! Always move RIGHT first along the x-axis, then UP along the y-axis.' };
      }
      return { ok: false, feedback: hintText };
    },
  };
}

function buildG3Unit1(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const prob = generateEqualGroupsSprintProblem(rng);
    const prompt =
      prob.questionKind === 'array'
        ? `An array has ${prob.groups} rows with ${prob.size} tiles in each row. How many tiles are there in all?`
        : prob.storyPrompt;
    return {
      id: `g3u1-${idx}`,
      unitLabel: 'Grade 3 · Unit 1A · Equal Groups & Arrays',
      standard: '3.OA.A.1–3',
      prompt,
      hint: `Skip-count by ${prob.size} for ${prob.groups} groups instead of adding ${prob.groups} + ${prob.size}.`,
      inputKind: 'number',
      placeholder: 'Total',
      expectedDisplay: String(prob.product),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number for the total.' };
        const fb = getEqualGroupsFeedback(String(n), prob.groups, prob.size);
        if (fb.kind === 'wrong') {
          return {
            ok: false,
            feedback: `Not quite. Try skip-counting by ${prob.size} for ${prob.groups} equal groups.`,
          };
        }
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const item = generateScaledGraphSprintItem(rng);
  const scaleLine = item.dataset.categories
    .map((c) => `${c.label}: ${c.iconCount} ${c.iconCount === 1 ? 'symbol' : 'symbols'}`)
    .join(', ');
  const keyText = `Each symbol = ${item.dataset.scale} ${item.dataset.unitWord}.`;
  return {
    id: `g3u1-${idx}`,
    unitLabel: 'Grade 3 · Unit 1B · Scaled Graphs',
    standard: '3.MD.B.3',
    prompt: `Picture graph — ${item.dataset.title} (${keyText} ${scaleLine}). ${item.question.prompt}`,
    hint: 'Multiply each symbol count by the value shown in the scale key before answering.',
    inputKind: 'number',
    placeholder: item.dataset.unitWord,
    expectedDisplay: String(item.question.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number to check your answer.' };
      const fb = getScaledGraphFeedback(String(n), item.question, item.dataset.scale);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'unscaled-count') {
        return {
          ok: false,
          feedback: `Watch the scale key! ${n} is the symbol count, not the scaled total. Each symbol is worth ${item.dataset.scale}, so multiply ${n} × ${item.dataset.scale}.`,
        };
      }
      if (fb.kind === 'wrong') {
        return {
          ok: false,
          feedback: `Not quite. Check the scale key (×${item.dataset.scale}) and re-read the counts in the prompt.`,
        };
      }
      return { ok: false, feedback: fb.message };
    },
  };
}

function buildG3Unit2(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const rows = randInt(rng, 2, 9);
    const cols = randInt(rng, 2, 9);
    const sol = solveTilingArea(rows, cols);
    return {
      id: `g3u2-${idx}`,
      unitLabel: 'Grade 3 · Unit 2 · Tiling Area',
      standard: '3.MD.C.5–6',
      prompt: `A rectangle is tiled with ${sol.rows} rows and ${sol.cols} columns of unit squares. What is its area in square units?`,
      hint: `Multiply the number of rows (${sol.rows}) by the number of squares in each row (${sol.cols}).`,
      inputKind: 'number',
      placeholder: 'sq units',
      expectedDisplay: String(sol.area),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number of square units.' };
        const fb = getTilingFeedback(String(n), sol.rows, sol.cols);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const rows = randInt(rng, 3, 9);
    const cols = randInt(rng, 4, 9);
    const splitCol = randInt(rng, 2, cols - 2);
    const sol = solveDistributiveArea(rows, cols, splitCol);
    return {
      id: `g3u2-${idx}`,
      unitLabel: 'Grade 3 · Unit 2 · Distributive Area',
      standard: '3.MD.C.7c',
      prompt: `Use the distributive property to find ${sol.rows} × ${sol.cols} by splitting ${sol.cols} into ${sol.leftCols} + ${sol.rightCols}: (${sol.rows} × ${sol.leftCols}) + (${sol.rows} × ${sol.rightCols}) = ?`,
      hint: 'Multiply to find each smaller rectangle area first, then add those two areas together.',
      inputKind: 'number',
      placeholder: 'sq units',
      expectedDisplay: String(sol.totalArea),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number for the area.' };
        const fb = getDistributiveFeedback(String(n), sol.rows, sol.cols, sol.splitCol);
        if (fb.ok) return { ok: true, feedback: fb.message };
        if (fb.kind === 'single-part-trap') {
          return {
            ok: false,
            feedback: `${n} is only ONE part of the split! Compute both (${sol.rows} × ${sol.leftCols}) and (${sol.rows} × ${sol.rightCols}), then add them together.`,
          };
        }
        if (fb.kind === 'perimeter-trap') {
          return {
            ok: false,
            feedback: `${n} is the perimeter around the outside edges! Multiply (${sol.rows} × ${sol.leftCols}) and (${sol.rows} × ${sol.rightCols}), then add the two areas.`,
          };
        }
        if (fb.kind === 'addition-trap') {
          return {
            ok: false,
            feedback: `Don't add ${sol.rows} + ${sol.cols}! Multiply (${sol.rows} × ${sol.leftCols}) and (${sol.rows} × ${sol.rightCols}), then add those two products.`,
          };
        }
        return {
          ok: false,
          feedback: `Check both parts: find (${sol.rows} × ${sol.leftCols}) and (${sol.rows} × ${sol.rightCols}), then add those two products together.`,
        };
      },
    };
  }

  const outerRows = randInt(rng, 5, 9);
  const outerCols = randInt(rng, 5, 9);
  const cutRows = randInt(rng, 1, outerRows - 2);
  const cutCols = randInt(rng, 1, outerCols - 2);
  const sol = solveCompositeLShape(outerRows, outerCols, cutRows, cutCols);
  return {
    id: `g3u2-${idx}`,
    unitLabel: 'Grade 3 · Unit 2 · Composite L-Shape',
    standard: '3.MD.C.7d',
    prompt: `An L-shaped patio starts as a ${sol.outerRows} × ${sol.outerCols} rectangle with a ${sol.cutRows} × ${sol.cutCols} corner cut out. What is the total area in square units?`,
    hint: `Find the outer rectangle area (${sol.outerRows} × ${sol.outerCols}) and subtract the ${sol.cutRows} × ${sol.cutCols} cutout, or split the L-shape into two rectangles.`,
    inputKind: 'number',
    placeholder: 'sq units',
    expectedDisplay: String(sol.totalArea),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number for the total L-shape area.' };
      const fb = getCompositeFeedback(String(n), sol);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

function buildG3Unit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const nearest: 10 | 100 = rng() < 0.5 ? 10 : 100;
    const tens = randInt(rng, 12, 92);
    const ones = pick(rng, [2, 4, 5, 6, 8]);
    const value = tens * 10 + ones;
    const res = roundWithin1000(value, nearest);
    return {
      id: `g3u3-${idx}`,
      unitLabel: 'Grade 3 · Unit 3 · Rounding Within 1,000',
      standard: '3.NBT.A.1',
      prompt: `Round ${res.value} to the nearest ${res.nearest}.`,
      hint: `Look at the ${res.deciderPlaceLabel} digit to decide whether to round down or up (5 or more rounds up!).`,
      inputKind: 'number',
      placeholder: 'rounded #',
      expectedDisplay: String(res.rounded),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the rounded answer.' };
        if (n === res.rounded) return { ok: true, feedback: res.explanation };
        const otherPlace: 10 | 100 = res.nearest === 10 ? 100 : 10;
        const otherRes = roundWithin1000(res.value, otherPlace);
        if (n === otherRes.rounded && otherRes.rounded !== res.rounded) {
          return {
            ok: false,
            feedback: `Careful! ${n} rounds ${res.value} to the nearest ${otherPlace}, not the nearest ${res.nearest}.`,
          };
        }
        if (res.isExactMidpoint && n === res.lower) {
          return {
            ok: false,
            feedback: `Watch the midpoint rule! Since the ${res.deciderPlaceLabel} digit is 5, ${res.value} sits right in the middle — round UP!`,
          };
        }
        const opposite = res.direction === 'up' ? res.lower : res.upper;
        if (n === opposite) {
          return {
            ok: false,
            feedback:
              res.direction === 'up'
                ? `Close! Check the ${res.deciderPlaceLabel} digit (${res.deciderDigit}): 5 or more rounds UP to the greater benchmark.`
                : `Close! Check the ${res.deciderPlaceLabel} digit (${res.deciderDigit}): less than 5 rounds DOWN to the lesser benchmark.`,
          };
        }
        return {
          ok: false,
          feedback: `Find which two benchmark multiples sit on either side of ${res.value}, then check the ${res.deciderPlaceLabel} digit.`,
        };
      },
    };
  }

  if (mode === 1) {
    const a = randInt(rng, 145, 689);
    const b = randInt(rng, 115, 999 - a);
    const sol = solveAddWithin1000(a, b);
    return {
      id: `g3u3-${idx}`,
      unitLabel: 'Grade 3 · Unit 3 · Addition Within 1,000',
      standard: '3.NBT.A.2',
      prompt: `Add: ${a} + ${b} = ?`,
      hint: 'Add Ones → Tens → Hundreds from right to left and carry +1 whenever a column totals 10 or more.',
      inputKind: 'number',
      placeholder: 'sum',
      expectedDisplay: String(sol.sum),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the sum.' };
        const fb = getAddSprintFeedback(sol, String(n));
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const hundreds = randInt(rng, 4, 9);
  const a = rng() < 0.25 ? 1000 : hundreds * 100 + (rng() < 0.6 ? 0 : randInt(rng, 1, 7));
  const b = randInt(rng, 125, a - 115);
  const sol = solveSubtractWithin1000(a, b);
  return {
    id: `g3u3-${idx}`,
    unitLabel: 'Grade 3 · Unit 3 · Subtraction Within 1,000',
    standard: '3.NBT.A.2',
    prompt: `Subtract: ${a.toLocaleString('en-US')} − ${b} = ?`,
    hint: 'Start in Ones. When borrowing across a 0, that 0 becomes 10 first and then lends 1 to the right, leaving 9!',
    inputKind: 'number',
    placeholder: 'difference',
    expectedDisplay: String(sol.difference),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number for the difference.' };
      const fb = getSubSprintFeedback(sol, String(n));
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

function buildG3Unit4(rng: () => number, idx: number): ExitTicketQuestion {
  const factorA = randInt(rng, 2, 9);
  const factorB = randInt(rng, 2, 9);
  if (idx % 2 === 0) {
    const missing: 'factorA' | 'factorB' = rng() < 0.5 ? 'factorA' : 'factorB';
    const prob = buildUnknownFactorProblem(factorA, factorB, missing);
    return {
      id: `g3u4-${idx}`,
      unitLabel: 'Grade 3 · Unit 4 · Unknown-Factor Equations',
      standard: '3.OA.B.6',
      prompt: `Find the missing number: ${prob.multiplicationEquation}`,
      hint: 'Think multiplication and skip-count by the known factor until you reach the product.',
      inputKind: 'number',
      placeholder: 'missing #',
      expectedDisplay: String(prob.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getMultiplicationDivisionFeedback({
          userInput: String(n),
          expected: prob.answer,
          product: prob.product,
          knownValue: prob.knownFactor,
          mode: 'unknown-factor',
          isFindingProduct: false,
        });
        if (fb.ok) return { ok: true, feedback: fb.message };
        if (fb.kind === 'multiplied-instead') {
          return {
            ok: false,
            feedback: `Careful! You multiplied ${prob.product} × ${prob.knownFactor} = ${n}. ${prob.product} is already the total product — divide ${prob.product} ÷ ${prob.knownFactor} instead!`,
          };
        }
        if (fb.kind === 'subtracted-instead') {
          return {
            ok: false,
            feedback: `You subtracted ${prob.product} − ${prob.knownFactor} = ${n}. Division splits ${prob.product} into equal groups rather than subtracting ${prob.knownFactor} once.`,
          };
        }
        if (fb.kind === 'added-instead') {
          return {
            ok: false,
            feedback: `You added ${prob.product} + ${prob.knownFactor} = ${n}. ${prob.product} is already the total! Think: ? × ${prob.knownFactor} = ${prob.product}.`,
          };
        }
        if (fb.kind === 'off-by-one') {
          return {
            ok: false,
            feedback: `Very close (off by 1)! Check what number times ${prob.knownFactor} equals ${prob.product}.`,
          };
        }
        return {
          ok: false,
          feedback: `Not quite. Think multiplication: What number times ${prob.knownFactor} equals ${prob.product}?`,
        };
      },
    };
  }

  const kind = rng() < 0.5 ? 'share' : 'group';
  const theme = pick(rng, SHARE_GROUP_THEME_LIST);
  const product = factorA * factorB;
  const interp = buildDivisionInterpretation(product, factorA, kind, theme.id);
  return {
    id: `g3u4-${idx}`,
    unitLabel: 'Grade 3 · Unit 4 · Multiplication & Division Stories',
    standard: '3.OA.A.2–3',
    prompt: interp.questionPrompt,
    hint: `Think multiplication: ${interp.multiplicationLink}.`,
    inputKind: 'number',
    placeholder: kind === 'share' ? theme.plural : theme.containerPlural,
    expectedDisplay: String(interp.quotient),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getMultiplicationDivisionFeedback({
        userInput: String(n),
        expected: interp.quotient,
        product: interp.product,
        knownValue: interp.divisor,
        mode: kind,
        isFindingProduct: false,
      });
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'multiplied-instead') {
        return {
          ok: false,
          feedback: `Careful! You multiplied ${interp.product} × ${interp.divisor} = ${n}. ${interp.product} is already the total — divide ${interp.product} ÷ ${interp.divisor} instead!`,
        };
      }
      if (fb.kind === 'subtracted-instead') {
        return {
          ok: false,
          feedback: `You subtracted ${interp.product} − ${interp.divisor} = ${n}. Division splits ${interp.product} into equal groups rather than subtracting ${interp.divisor} once.`,
        };
      }
      if (fb.kind === 'added-instead') {
        return {
          ok: false,
          feedback: `You added ${interp.product} + ${interp.divisor} = ${n}. ${interp.product} is already the total! Think: ? × ${interp.divisor} = ${interp.product}.`,
        };
      }
      if (fb.kind === 'group-confusion') {
        return { ok: false, feedback: fb.message };
      }
      if (fb.kind === 'off-by-one') {
        return {
          ok: false,
          feedback: `Very close (off by 1)! Check what number times ${interp.divisor} equals ${interp.product}.`,
        };
      }
      return {
        ok: false,
        feedback: `Not quite. Think multiplication: What number times ${interp.divisor} equals ${interp.product}?`,
      };
    },
  };
}

function buildG3Unit5(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const den = pick(rng, [2, 3, 4, 6, 8]);
    const maxWhole: 1 | 2 = rng() < 0.6 ? 1 : 2;
    const num = randInt(rng, 1, maxWhole * den);
    const expectedDisplay = `${num}/${den}`;
    return {
      id: `g3u5-${idx}`,
      unitLabel: 'Grade 3 · Unit 5 · Fractions on a Number Line',
      standard: '3.NF.A.2',
      prompt: `A number line from 0 to ${maxWhole} is split into ${den} equal parts per whole. Starting at 0, you make ${num} ${num === 1 ? 'jump' : 'jumps'} of 1/${den}. What fraction do you land on?`,
      hint: `The denominator (${den}) tells how many equal spaces make 1 whole. The numerator counts how many unit jumps you made from 0.`,
      inputKind: 'fraction',
      placeholder: 'a/b',
      expectedDisplay,
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (!parsed || parsed.den <= 0 || parsed.num < 0) {
          return { ok: false, feedback: 'Enter a fraction like a/b.' };
        }
        if (fractionsEqual(parsed, { num, den })) {
          return {
            ok: true,
            feedback: `Spot on! ${num} ${num === 1 ? 'jump' : 'jumps'} of 1/${den} lands at ${expectedDisplay}.`,
          };
        }
        if (num !== den && parsed.num === den && parsed.den === num) {
          return {
            ok: false,
            feedback: `You swapped numerator and denominator! Put the jump count on top and the equal parts per whole (${den}) on the bottom.`,
          };
        }
        return {
          ok: false,
          feedback: `Count ${num} equal unit jumps starting from 0 with ${den} equal spaces per whole.`,
        };
      },
    };
  }

  if (mode === 1) {
    const baseDen = pick(rng, [2, 3, 4]);
    const baseNum = randInt(rng, 1, baseDen - 1);
    const factor = pick(rng, [2, 3]);
    const targetDen = baseDen * factor;
    const expectedNum = baseNum * factor;
    return {
      id: `g3u5-${idx}`,
      unitLabel: 'Grade 3 · Unit 5 · Equivalent Fractions',
      standard: '3.NF.A.3',
      prompt: `Complete the equivalent fraction: ${baseNum}/${baseDen} = ?/${targetDen}. Enter the missing numerator.`,
      hint: 'Multiply the numerator by the exact same scale factor that turns the first denominator into the second denominator.',
      inputKind: 'number',
      placeholder: 'numerator',
      expectedDisplay: String(expectedNum),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the missing numerator.' };
        if (n === expectedNum) {
          return {
            ok: true,
            feedback: `Equivalent! ${baseNum}/${baseDen} = ${expectedNum}/${targetDen}.`,
          };
        }
        if (n === baseNum + (targetDen - baseDen)) {
          return {
            ok: false,
            feedback: `Watch out for the additive trap! Don't add ${targetDen - baseDen} to the numerator — multiply both top and bottom by the same factor.`,
          };
        }
        return {
          ok: false,
          feedback: 'Not quite. Multiply the numerator by the same factor that turns the first denominator into the target denominator.',
        };
      },
    };
  }

  const preset = pick(rng, G3_COMPARE_PRESETS);
  const flip = rng() < 0.5;
  const fracA = flip ? preset.b : preset.a;
  const fracB = flip ? preset.a : preset.b;
  const summary = compareG3Fractions(fracA, fracB);
  return {
    id: `g3u5-${idx}`,
    unitLabel: 'Grade 3 · Unit 5 · Compare Fractions',
    standard: '3.NF.A.3d',
    prompt: `Compare: ${fracA.num}/${fracA.den} ___ ${fracB.num}/${fracB.den}`,
    hint: 'Compare piece count when denominators match, or piece size when numerators match (fewer parts per whole means larger pieces).',
    inputKind: 'choice',
    choices: ['<', '=', '>'],
    expectedDisplay: summary.symbol,
    checkAnswer: (raw) => {
      const guess = raw.trim();
      if (guess !== '<' && guess !== '=' && guess !== '>') {
        return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
      }
      if (guess === summary.symbol) {
        return { ok: true, feedback: `Correct! ${summary.explanation}` };
      }
      if (fracA.num === fracB.num && fracA.den !== fracB.den) {
        return {
          ok: false,
          feedback:
            'Watch out for the denominator trap! A larger denominator cuts the whole into more, smaller pieces — compare the piece sizes carefully.',
        };
      }
      return {
        ok: false,
        feedback: 'Compare both fractions on a 0 to 1 strip: same denominator compares piece count; same numerator compares piece size.',
      };
    },
  };
}

function buildG3Unit6(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    if (rng() < 0.5) {
      const startHour = randInt(rng, 1, 12);
      const startMinute = randInt(rng, 1, 11) * 5;
      const elapsedMinutes = randInt(rng, 3, 15) * 5;
      const end = addMinutes(startHour, startMinute, elapsedMinutes);
      const expectedStr = formatTime(end.hour, end.minute);
      return {
        id: `g3u6-${idx}`,
        unitLabel: 'Grade 3 · Unit 6 · Elapsed Time',
        standard: '3.MD.A.1',
        prompt: `Start at ${formatTime(startHour, startMinute)} and add ${elapsedMinutes} minutes. What time does it end? (h:mm)`,
        hint: 'Jump to the next whole hour mark (60 minutes = 1 hour), then add the remaining minutes.',
        inputKind: 'time',
        placeholder: 'h:mm',
        expectedDisplay: expectedStr,
        checkAnswer: (raw) => {
          const m = raw.trim().match(/^(\d{1,2})\s*:\s*(\d{2})$/);
          if (!m) {
            return {
              ok: false,
              feedback:
                expectedStr === '4:15'
                  ? 'Enter the time as h:mm (for example, 5:20).'
                  : 'Enter the time as h:mm (for example, 4:15).',
            };
          }
          const res = checkTimeAnswer(end, m[1], m[2], {
            start: { hour: startHour, minute: startMinute },
            elapsedMinutes,
          });
          return { ok: res.ok, feedback: res.message };
        },
      };
    }

    const startHour = randInt(rng, 1, 11);
    const startMinute = randInt(rng, 2, 10) * 5;
    const elapsedMinutes = randInt(rng, 4, 15) * 5;
    const end = addMinutes(startHour, startMinute, elapsedMinutes);
    return {
      id: `g3u6-${idx}`,
      unitLabel: 'Grade 3 · Unit 6 · Elapsed Time',
      standard: '3.MD.A.1',
      prompt: `From ${formatTime(startHour, startMinute)} to ${formatTime(end.hour, end.minute)}, how many minutes passed?`,
      hint: 'Jump forward to the next whole hour mark (60 minutes = 1 hour), then add the remaining minutes.',
      inputKind: 'number',
      placeholder: 'minutes',
      expectedDisplay: String(elapsedMinutes),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number of minutes.' };
        const res = checkElapsedMinutesAnswer(
          { hour: startHour, minute: startMinute },
          end,
          elapsedMinutes,
          String(n)
        );
        if (res.ok) return { ok: true, feedback: res.message };
        if (res.kind === 'misconception') {
          if (res.message.includes('base-100')) {
            return {
              ok: false,
              feedback:
                'Watch out! Treating times like ordinary base-100 numbers fails because 1 hour = 60 minutes, not 100. Jump to the next hour mark first!',
            };
          }
          return {
            ok: false,
            feedback:
              'Careful with the minutes! Do not subtract minutes backward across the hour — jump forward to the next hour mark first.',
          };
        }
        return {
          ok: false,
          feedback: 'Count the jumps from the start time to the end time (friendly 10s, whole hours, and remaining minutes).',
        };
      },
    };
  }

  if (mode === 1) {
    const base = pick(rng, LINE_PLOT_DATASETS);
    const shift = randInt(rng, -1, 1);
    const sorted = base.quarters
      .map((q) => Math.max(2, Math.min(18, q + shift)))
      .sort((a, b) => a - b);
    const listText = sorted.map(formatQuarterInches).join(', ');
    const analysis = analyzeLinePlot(sorted);

    if (rng() < 0.6) {
      const expectedStr = formatQuarterInches(analysis.rangeQuarters);
      const rangeUnit = analysis.rangeQuarters === 4 ? 'inch' : 'inches';
      return {
        id: `g3u6-${idx}`,
        unitLabel: 'Grade 3 · Unit 6 · Line Plots',
        standard: '3.MD.B.4',
        prompt: `A line plot of "${base.title}" (${base.unitLabel}) has measurements: ${listText}. What is the difference between the longest and shortest measurement?`,
        hint: 'Subtract the shortest measurement from the longest measurement (remember 1 whole inch = 4 fourths).',
        inputKind: 'fraction',
        placeholder: 'e.g. 1 1/2',
        expectedDisplay: expectedStr,
        checkAnswer: (raw) => {
          const got = parseQuarterInchInput(raw);
          if (got === null || got < 0) {
            return {
              ok: false,
              feedback: 'Enter a whole number, fraction, or mixed number using halves or fourths.',
            };
          }
          if (got === analysis.rangeQuarters) {
            return {
              ok: true,
              feedback: `Exact! The difference is ${expectedStr} ${rangeUnit}.`,
            };
          }
          const expMixed = quarterInchesToMixed(analysis.rangeQuarters);
          if (expMixed.whole > 0 && got === analysis.rangeQuarters % 4) {
            return {
              ok: false,
              feedback: 'Don\'t forget the whole inches! Check both the whole-inch difference and the quarter-inch part.',
            };
          }
          return {
            ok: false,
            feedback: 'Subtract the shortest measurement from the longest measurement (1 whole inch = 4/4).',
          };
        },
      };
    }

    const uniqueValues = Object.keys(analysis.counts).map(Number);
    const targetQuarters = pick(rng, uniqueValues);
    const expectedCount = analysis.counts[targetQuarters] ?? 0;
    const targetUnit = targetQuarters === 4 ? 'inch' : 'inches';
    return {
      id: `g3u6-${idx}`,
      unitLabel: 'Grade 3 · Unit 6 · Line Plots',
      standard: '3.MD.B.4',
      prompt: `A line plot of "${base.title}" (${base.unitLabel}) has measurements: ${listText}. How many ${base.itemLabel} measure exactly ${formatQuarterInches(targetQuarters)} ${targetUnit}?`,
      hint: 'Count how many times that exact measurement appears in the list.',
      inputKind: 'number',
      placeholder: base.itemLabel,
      expectedDisplay: String(expectedCount),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: `Enter a whole number of ${base.itemLabel}.` };
        if (n === expectedCount) {
          return {
            ok: true,
            feedback:
              expectedCount === 1
                ? `Spot on! 1 of the ${base.itemLabel} measures ${formatQuarterInches(targetQuarters)} ${targetUnit}.`
                : `Spot on! ${expectedCount} ${base.itemLabel} measure ${formatQuarterInches(targetQuarters)} ${targetUnit}.`,
          };
        }
        return {
          ok: false,
          feedback: `Recount carefully — how many entries in the list equal ${formatQuarterInches(targetQuarters)} ${targetUnit}?`,
        };
      },
    };
  }

  // Liquid volume / mass word problem (100% text-solvable)
  const opRoll = randInt(rng, 0, 3);
  let unit: MeasureUnit;
  let op: MeasureOp;
  let valueA: number;
  let valueB: number;
  let expected: number;
  let prompt: string;

  if (opRoll === 0) {
    unit = rng() < 0.5 ? 'mL' : 'g';
    op = 'add';
    valueA = randInt(rng, 3, 10) * 50;
    valueB = randInt(rng, 2, 9) * 50;
    expected = valueA + valueB;
    prompt =
      unit === 'mL'
        ? `A lab pitcher has ${valueA} mL of water and you pour in ${valueB} mL more. How many mL are in the pitcher now?`
        : `A rock has a mass of ${valueA} g and a shell has a mass of ${valueB} g. What is their combined mass in grams?`;
  } else if (opRoll === 1) {
    unit = rng() < 0.5 ? 'mL' : 'g';
    op = 'sub';
    valueB = randInt(rng, 2, 8) * 50;
    expected = randInt(rng, 2, 8) * 50;
    valueA = valueB + expected;
    prompt =
      unit === 'mL'
        ? `A beaker starts with ${valueA} mL of juice. You pour out ${valueB} mL. How many mL remain?`
        : `A bag of apples has a mass of ${valueA} g and a pear has a mass of ${valueB} g. How many more grams is the bag of apples?`;
  } else if (opRoll === 2) {
    unit = rng() < 0.5 ? 'L' : 'kg';
    op = 'mul';
    valueA = randInt(rng, 3, 7);
    valueB = randInt(rng, 2, 6);
    expected = valueA * valueB;
    prompt =
      unit === 'L'
        ? `${valueA} water jugs each hold ${valueB} L. How many liters of water is that in all?`
        : `${valueA} backpacks each have a mass of ${valueB} kg. What is the total mass in kg?`;
  } else {
    unit = rng() < 0.5 ? 'L' : 'kg';
    op = 'div';
    valueB = randInt(rng, 2, 6);
    expected = randInt(rng, 2, 7);
    valueA = valueB * expected;
    prompt =
      unit === 'L'
        ? `${valueA} L of lemonade is poured equally into ${valueB} pitchers. How many liters are in each pitcher?`
        : `${valueA} kg of flour is divided equally into ${valueB} bags. How many kg are in each bag?`;
  }

  return {
    id: `g3u6-${idx}`,
    unitLabel: 'Grade 3 · Unit 6 · Liquid Volume & Mass',
    standard: '3.MD.A.2',
    prompt,
    hint: `Identify the given measurements in the story, choose the operation (+, −, ×, or ÷), and keep the unit (${unit}).`,
    inputKind: 'number',
    placeholder: unit,
    expectedDisplay: String(expected),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: `Enter a non-negative whole number in ${unit}.` };
      if (n === expected) {
        return {
          ok: true,
          feedback: `Great measurement! The answer is ${expected} ${unit}.`,
        };
      }
      if (op === 'sub' && n === valueA + valueB) {
        return {
          ok: false,
          feedback: 'Look at what the question asks — we are finding how much more or leftover, so subtract instead of adding!',
        };
      }
      if (op === 'add' && n === Math.abs(valueA - valueB)) {
        return {
          ok: false,
          feedback: 'Look at what the question asks — we are combining both amounts, so add instead of subtracting!',
        };
      }
      if (op === 'div' && n === valueA * valueB) {
        return {
          ok: false,
          feedback: 'We are splitting the total equally into parts, so divide instead of multiplying!',
        };
      }
      if (op === 'mul' && valueB > 0 && valueA % valueB === 0 && n === valueA / valueB) {
        return {
          ok: false,
          feedback: 'Each group holds the same amount, so multiply to find the total!',
        };
      }
      return {
        ok: false,
        feedback: `Not quite — re-read the measurements in the story and check which operation (+, −, ×, or ÷) the question asks for (${unit}).`,
      };
    },
  };
}

function buildG3Unit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    if (rng() < 0.5) {
      const l = randInt(rng, 4, 14);
      const w = randInt(rng, 2, 9);
      const p = 2 * (l + w);
      return {
        id: `g3u7-${idx}`,
        unitLabel: 'Grade 3 · Unit 7 · Polygon Perimeter',
        standard: '3.MD.D.8',
        prompt: `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter in cm?`,
        hint: 'Perimeter is the distance all the way around all 4 outside sides (two lengths and two widths).',
        inputKind: 'number',
        placeholder: 'cm',
        expectedDisplay: String(p),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null || n <= 0) return { ok: false, feedback: 'Enter a whole-number perimeter greater than 0.' };
          if (n === p) return { ok: true, feedback: `Exact! ${l} + ${w} + ${l} + ${w} = ${p} cm.` };
          if (n === l + w) {
            return {
              ok: false,
              feedback: 'Half-perimeter trap! You only added 2 sides — walk all the way around all 4 outside sides.',
            };
          }
          if (n === l * w) {
            return {
              ok: false,
              feedback: 'That is the AREA (inside squares)! Perimeter adds all 4 outside side lengths.',
            };
          }
          return { ok: false, feedback: 'Add all 4 outside side lengths around the rectangle.' };
        },
      };
    }

    const s1 = randInt(rng, 4, 10);
    const s2 = randInt(rng, 4, 10);
    const minS3 = Math.max(3, Math.abs(s1 - s2) + 2);
    const maxS3 = s1 + s2 - 2;
    const s3 = randInt(rng, minS3, maxS3);
    const p = s1 + s2 + s3;
    return {
      id: `g3u7-${idx}`,
      unitLabel: 'Grade 3 · Unit 7 · Missing Side Perimeter',
      standard: '3.MD.D.8',
      prompt: `A triangle has a perimeter of ${p} cm and two sides measuring ${s1} cm and ${s2} cm. What is the missing side length in cm?`,
      hint: 'Add the two known sides first, then subtract that sum from the total perimeter.',
      inputKind: 'number',
      placeholder: 'cm',
      expectedDisplay: String(s3),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null || n <= 0) return { ok: false, feedback: 'Enter a whole-number side length greater than 0.' };
        if (n === s3) return { ok: true, feedback: `Great work! ${p} − (${s1} + ${s2}) = ${s3} cm.` };
        if (n === s1 + s2) {
          return {
            ok: false,
            feedback: `${n} is the sum of the two known sides! Now subtract that sum from the total perimeter.`,
          };
        }
        if (n === p + s1 + s2) {
          return {
            ok: false,
            feedback: "Don't add to the perimeter — the perimeter is already the total of all 3 sides. Subtract the known sides from the perimeter.",
          };
        }
        return { ok: false, feedback: 'Add the two known sides together, then subtract that sum from the total perimeter.' };
      },
    };
  }

  if (mode === 1) {
    const quadPrompts = [
      {
        prompt: 'Which quadrilateral ALWAYS has 4 equal sides AND 4 right angles?',
        hint: 'It must satisfy both rules at the same time: every side equal and every corner 90°.',
        expected: 'Square',
      },
      {
        prompt: 'Which quadrilateral has ONLY 1 pair of parallel sides?',
        hint: 'Parallelograms have 2 pairs of parallel sides; this shape has exactly 1 pair.',
        expected: 'Trapezoid',
      },
      {
        prompt: 'Which quadrilateral is defined by having 4 right angles (even when adjacent sides have different lengths)?',
        hint: 'Focus on the 4 right-angle corners without requiring all 4 sides to be equal.',
        expected: 'Rectangle',
      },
      {
        prompt: 'Which quadrilateral ALWAYS has 4 equal sides and 2 pairs of parallel sides, even when its corners are not 90°?',
        hint: 'Think of a diamond-like parallelogram with all 4 sides equal in length.',
        expected: 'Rhombus',
      },
    ] as const;
    const item = pick(rng, [...quadPrompts]);
    return {
      id: `g3u7-${idx}`,
      unitLabel: 'Grade 3 · Unit 7 · Classify Quadrilaterals',
      standard: '3.G.A.1',
      prompt: item.prompt,
      hint: item.hint,
      inputKind: 'choice',
      choices: ['Square', 'Rectangle', 'Rhombus', 'Trapezoid'],
      expectedDisplay: item.expected,
      checkAnswer: (raw) => {
        const guess = raw.trim();
        if (guess === item.expected) {
          return { ok: true, feedback: `Correct! ${item.expected} matches those exact attributes.` };
        }
        return {
          ok: false,
          feedback: 'Check both side lengths (equal vs. opposite equal) and parallel pairs/right angles carefully.',
        };
      },
    };
  }

  const sameAreaPresets = RECT_COMPARE_PRESETS.filter((p) => p.kind === 'same-area');
  const preset = pick(rng, sameAreaPresets);
  const cmp = compareRectPair(preset.rowsA, preset.colsA, preset.rowsB, preset.colsB);
  const pA = cmp.rectA.perimeter;
  const pB = cmp.rectB.perimeter;
  const expected = pA > pB ? 'Rectangle A' : pB > pA ? 'Rectangle B' : 'Equal';
  return {
    id: `g3u7-${idx}`,
    unitLabel: 'Grade 3 · Unit 7 · Same Area, Different Perimeter',
    standard: '3.MD.D.8',
    prompt: `Rectangle A is ${preset.rowsA} × ${preset.colsA} and Rectangle B is ${preset.rowsB} × ${preset.colsB}. Both have the same area (${preset.sharedValue} sq units). Which rectangle has the GREATER perimeter?`,
    hint: 'Compute 2 × (length + width) for each shape — longer, skinnier shapes stretch the outside boundary farther!',
    inputKind: 'choice',
    choices: ['Rectangle A', 'Rectangle B', 'Equal'],
    expectedDisplay: expected,
    checkAnswer: (raw) => {
      const guess = raw.trim();
      if (guess === expected) {
        return {
          ok: true,
          feedback: `Exact! Rect A has perimeter ${pA} and Rect B has perimeter ${pB}.`,
        };
      }
      return {
        ok: false,
        feedback: 'Add all 4 outside sides (rows + cols + rows + cols) for both shapes and compare the two totals.',
      };
    },
  };
}

function buildG4Unit1(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const pool = [12, 16, 18, 20, 24, 28, 30, 36];
    const n = pick(rng, pool);
    const pairs = getFactorPairs(n);
    return {
      id: `g4u1-${idx}`,
      unitLabel: 'Grade 4 · Unit 1 · Factor Pairs',
      standard: '4.OA.B.4',
      prompt: `How many different factor pairs (rectangles) can you make with an area of ${n}?`,
      hint: `Test widths 1, 2, 3, ... up to where the pairs repeat. Every rectangle that divides ${n} evenly counts as 1 pair.`,
      inputKind: 'number',
      placeholder: 'Number of pairs',
      expectedDisplay: String(pairs.length),
      checkAnswer: (raw) => {
        const g = parseStrictWhole(raw);
        if (g === null) {
          return { ok: false, feedback: 'Enter a whole number for how many factor pairs exist.' };
        }
        if (g === pairs.length) {
          return {
            ok: true,
            feedback: `Exact! ${n} has ${pairs.length} factor pairs: ${pairs.map(([a, b]) => `${a}×${b}`).join(', ')}.`,
          };
        }
        if (g === n) {
          return { ok: false, feedback: `Count the pairs (like 1×${n}), not the area itself.` };
        }
        return {
          ok: false,
          feedback: `Not quite. Try listing pairs starting with 1×${n}, then check 2, 3, 4... up to the middle.`,
        };
      },
    };
  }

  if (mode === 1) {
    const n = pick(rng, PRIME_PRESETS);
    const expected = isPrime(n) ? 'Prime' : 'Composite';
    return {
      id: `g4u1-${idx}`,
      unitLabel: 'Grade 4 · Unit 1 · Prime vs. Composite',
      standard: '4.OA.B.4',
      prompt: `Is the number ${n} prime or composite?`,
      hint: 'Check whether you can build any rectangle besides 1 × the number.',
      inputKind: 'choice',
      choices: ['Prime', 'Composite'],
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const norm = raw.trim().toLowerCase();
        if (norm !== 'prime' && norm !== 'composite') {
          return { ok: false, feedback: 'Choose either option.' };
        }
        const fb = getPrimeClassificationFeedback(n, norm);
        if (fb.ok) return { ok: true, feedback: fb.message };
        if (fb.kind === 'even-two-trap') {
          return {
            ok: false,
            feedback: 'Watch out! 2 is an even number whose ONLY rectangle is 1 × 2 (no middle factors).',
          };
        }
        if (fb.kind === 'odd-composite-trap') {
          return {
            ok: false,
            feedback: `Careful! Not every odd number has only 1 × ${n} — check if ${n} divides evenly by 3, 5, or 7.`,
          };
        }
        return {
          ok: false,
          feedback: `Check all factor pairs of ${n}: does it have only 1 × ${n} (exactly 2 factors) or more than 2 factors?`,
        };
      },
    };
  }

  const [a, b] = pick(rng, MULTIPLE_PAIR_PRESETS);
  const lcm = getLcm(a, b);
  return {
    id: `g4u1-${idx}`,
    unitLabel: 'Grade 4 · Unit 1 · Common Multiples',
    standard: '4.OA.B.4',
    prompt: `What is the smallest common multiple (LCM) of ${a} and ${b}?`,
    hint: `Skip-count by ${a} and by ${b} until both lists land on the same number.`,
    inputKind: 'number',
    placeholder: 'LCM',
    expectedDisplay: String(lcm),
    checkAnswer: (raw) => {
      const g = parseStrictWhole(raw);
      if (g === null) {
        return { ok: false, feedback: 'Enter a positive whole number.' };
      }
      if (g === lcm) {
        return { ok: true, feedback: `Spot on! ${lcm} is the first multiple that ${a} and ${b} share.` };
      }
      if (g > 0 && g < lcm && (a % g === 0 || b % g === 0)) {
        return {
          ok: false,
          feedback: `Careful — ${g} is a factor, not a common multiple! Skip-count forward by ${a} and ${b}.`,
        };
      }
      if (g > lcm && g % a === 0 && g % b === 0) {
        return {
          ok: false,
          feedback: `${g} is a common multiple, but there is a smaller one! Keep checking earlier skip-counts.`,
        };
      }
      return {
        ok: false,
        feedback: `Try listing the first few multiples of ${a} and ${b} and find the first match.`,
      };
    },
  };
}

function buildG4Unit2(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const baseDen = pick(rng, [2, 3, 4, 5, 6]);
    const baseNum = randInt(rng, 1, baseDen - 1);
    const factor = randInt(rng, 2, 5);
    const targetDen = baseDen * factor;
    const expectedNum = baseNum * factor;
    return {
      id: `g4u2-${idx}`,
      unitLabel: 'Grade 4 · Unit 2 · Equivalent Fractions',
      standard: '4.NF.A.1',
      prompt: `Find the missing numerator: ${baseNum}/${baseDen} = ?/${targetDen}`,
      hint: 'Multiply both numerator and denominator by the same scale factor that turns the first denominator into the target denominator.',
      inputKind: 'number',
      placeholder: 'numerator',
      expectedDisplay: String(expectedNum),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the missing numerator.' };
        if (n === expectedNum) {
          return {
            ok: true,
            feedback: `Exact! (${baseNum} × ${factor})/(${baseDen} × ${factor}) = ${expectedNum}/${targetDen}.`,
          };
        }
        if (n === baseNum + (targetDen - baseDen)) {
          return {
            ok: false,
            feedback: `Watch out for the additive trap! Adding ${targetDen - baseDen} changes the fraction — multiply both top and bottom by the same number.`,
          };
        }
        return {
          ok: false,
          feedback: 'Find what multiplies the first denominator to make the target denominator, then multiply the numerator by that same factor.',
        };
      },
    };
  }

  if (mode === 1) {
    const item = pick(rng, BENCHMARK_PRESETS);
    const actual = compareToHalf(item.n, item.d);
    return {
      id: `g4u2-${idx}`,
      unitLabel: 'Grade 4 · Unit 2 · Benchmark 1/2',
      standard: '4.NF.A.2',
      prompt: `Compare ${item.n}/${item.d} ___ 1/2`,
      hint: `Compare the numerator (${item.n}) to half of the denominator (${item.d}).`,
      inputKind: 'choice',
      choices: ['<', '=', '>'],
      expectedDisplay: actual,
      checkAnswer: (raw) => {
        const guess = raw.trim();
        if (guess !== '<' && guess !== '=' && guess !== '>') {
          return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
        }
        if (guess === actual) {
          return { ok: true, feedback: getBenchmarkCompareFeedback(item.n, item.d, guess).message };
        }
        return {
          ok: false,
          feedback: `Compare 2 × ${item.n} (${2 * item.n}) against ${item.d} to see if ${item.n}/${item.d} is before, right on, or past one half.`,
        };
      },
    };
  }

  const preset = pick(rng, G4_COMPARE_PRESETS);
  const flip = rng() < 0.5;
  const a = flip ? { num: preset.n2, den: preset.d2 } : { num: preset.n1, den: preset.d1 };
  const b = flip ? { num: preset.n1, den: preset.d1 } : { num: preset.n2, den: preset.d2 };
  const summary = compareTwoFractions(a, b);
  return {
    id: `g4u2-${idx}`,
    unitLabel: 'Grade 4 · Unit 2 · Compare Fractions',
    standard: '4.NF.A.2',
    prompt: `Compare: ${a.num}/${a.den} ___ ${b.num}/${b.den}`,
    hint: `Compare both fractions to 1/2 first, or rewrite both with common denominator ${summary.commonDen}.`,
    inputKind: 'choice',
    choices: ['<', '=', '>'],
    expectedDisplay: summary.symbol,
    checkAnswer: (raw) => {
      const guess = raw.trim();
      if (guess !== '<' && guess !== '=' && guess !== '>') {
        return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
      }
      const fb = getFractionCompareFeedback(a, b, guess);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'larger-den-trap') {
        return {
          ok: false,
          feedback: `Watch out for the denominator trap! A larger denominator makes smaller pieces — rewrite both fractions with common denominator ${summary.commonDen}.`,
        };
      }
      if (fb.kind === 'numerator-only-trap') {
        return {
          ok: false,
          feedback: `Don't compare only the numerators when denominators differ! Rewrite both fractions with common denominator ${summary.commonDen}.`,
        };
      }
      return {
        ok: false,
        feedback: `Rewrite both fractions with common denominator ${summary.commonDen} and compare the scaled numerators.`,
      };
    },
  };
}

function sanitizeDenomHint(msg: string, den: number): string {
  return msg.replaceAll(`1/${den} pieces`, `denominator-${den} pieces`).replaceAll(`1/${den}`, `denominator-${den}`);
}

function formatG4Unit3Feedback(
  fb: ReturnType<typeof checkFractionOpsAttempt>,
  den: number
): { ok: boolean; feedback: string } {
  if (fb.ok) return { ok: true, feedback: fb.message };
  if (fb.kind === 'invalid') {
    return {
      ok: false,
      feedback: 'Write your answer as a whole number, a fraction (a/b), or a mixed number (w a/b).',
    };
  }
  return { ok: false, feedback: sanitizeDenomHint(fb.message, den) };
}

function buildG4Unit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const prob = generateG4Unit3SprintProblem('add-sub', rng);
    if (prob.tab !== 'add-sub') throw new Error('Expected add-sub problem');
    const opSym = prob.op === 'add' ? '+' : '−';
    return {
      id: `g4u3-${idx}`,
      unitLabel: 'Grade 4 · Unit 3 · Add & Subtract Like Fractions',
      standard: '4.NF.B.3a',
      prompt: `Solve: ${prob.aNum}/${prob.den} ${opSym} ${prob.bNum}/${prob.den} = ?`,
      hint: `Keep denominator ${prob.den} the same and ${prob.op === 'add' ? 'add' : 'subtract'} only the numerators.`,
      inputKind: 'fraction',
      placeholder: 'a/b or w a/b',
      expectedDisplay: prob.formattedAnswer,
      checkAnswer: (raw) => {
        const fb = checkFractionOpsAttempt(
          {
            tab: 'add-sub',
            op: prob.op,
            w1: 0,
            n1: prob.aNum,
            d: prob.den,
            w2: 0,
            n2: prob.bNum,
            expected: prob.expected,
          },
          { rawText: raw }
        );
        return formatG4Unit3Feedback(fb, prob.den);
      },
    };
  }

  if (mode === 1) {
    const prob = generateG4Unit3SprintProblem('mixed', rng);
    if (prob.tab !== 'mixed') throw new Error('Expected mixed problem');
    const opSym = prob.op === 'add' ? '+' : '−';
    const aLabel = formatMixedLike(prob.a);
    const bLabel = formatMixedLike(prob.b);
    return {
      id: `g4u3-${idx}`,
      unitLabel: 'Grade 4 · Unit 3 · Mixed Numbers',
      standard: '4.NF.B.3c',
      prompt: `Solve: ${aLabel} ${opSym} ${bLabel} = ?`,
      hint:
        prob.op === 'add'
          ? `Add the whole numbers and add the denominator-${prob.den} pieces, regrouping ${prob.den}/${prob.den} into 1 whole when needed.`
          : `Compare the fraction parts first: if the first fraction part is smaller than the second, borrow 1 whole (${prob.den}/${prob.den}) before subtracting.`,
      inputKind: 'fraction',
      placeholder: 'w a/b',
      expectedDisplay: prob.formattedAnswer,
      checkAnswer: (raw) => {
        const fb = checkFractionOpsAttempt(
          {
            tab: 'mixed',
            op: prob.op,
            w1: prob.a.whole,
            n1: prob.a.num,
            d: prob.den,
            w2: prob.b.whole,
            n2: prob.b.num,
            expected: prob.expected,
          },
          { rawText: raw }
        );
        return formatG4Unit3Feedback(fb, prob.den);
      },
    };
  }

  const prob = generateG4Unit3SprintProblem('whole-times', rng);
  if (prob.tab !== 'whole-times') throw new Error('Expected whole-times problem');
  return {
    id: `g4u3-${idx}`,
    unitLabel: 'Grade 4 · Unit 3 · Whole × Fraction',
    standard: '4.NF.B.4',
    prompt: `Multiply: ${prob.k} × ${prob.num}/${prob.den} = ?`,
    hint: `Multiply the whole number (${prob.k}) by the numerator (${prob.num}) and keep denominator ${prob.den} the same.`,
    inputKind: 'fraction',
    placeholder: 'a/b or w a/b',
    expectedDisplay: prob.formattedAnswer,
    checkAnswer: (raw) => {
      const fb = checkFractionOpsAttempt(
        {
          tab: 'whole-times',
          op: 'mul',
          w1: 0,
          n1: prob.num,
          d: prob.den,
          w2: 0,
          n2: 0,
          k: prob.k,
          expected: prob.expected,
        },
        { rawText: raw }
      );
      return formatG4Unit3Feedback(fb, prob.den);
    },
  };
}

function buildG4Unit4(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    if (rng() < 0.5) {
      const base = pick(rng, [450, 3200, 7080, 14500, 60300, 82000, 9400]);
      const op: 'mul10' | 'div10' = rng() < 0.5 ? 'mul10' : 'div10';
      const shifted = shiftWholeByTen(base, op);
      return {
        id: `g4u4-${idx}`,
        unitLabel: 'Grade 4 · Unit 4 · 10× Place Value',
        standard: '4.NBT.A.1',
        prompt:
          op === 'mul10'
            ? `What is 10 times as much as ${formatWholeComma(base)}?`
            : `Divide: ${formatWholeComma(base)} ÷ 10 = ?`,
        hint: `Shift every digit ONE place ${op === 'mul10' ? 'LEFT (10× larger)' : 'RIGHT (1/10 as much)'} and keep all 0 placeholders.`,
        inputKind: 'number',
        placeholder: 'whole #',
        expectedDisplay: shifted.resultFormatted,
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Enter a valid whole number.' };
          if (n === shifted.result) return { ok: true, feedback: shifted.message };
          const expNZ = String(shifted.result).replace(/0/g, '');
          const gNZ = String(n).replace(/0/g, '');
          if (expNZ === gNZ) {
            return {
              ok: false,
              feedback: `Watch out for zero placeholders! Make sure every digit shifts one full place ${op === 'mul10' ? 'left' : 'right'} and empty places keep their 0s.`,
            };
          }
          return {
            ok: false,
            feedback: `Shift every digit 1 place ${op === 'mul10' ? 'left' : 'right'} on the place-value chart.`,
          };
        },
      };
    }

    const [x, y] = pick(rng, [
      [405210, 405120],
      [308410, 308140],
      [99999, 100000],
      [640050, 640500],
      [72809, 72890],
      [510004, 501004],
    ]);
    const flip = rng() < 0.5;
    const a = flip ? y : x;
    const b = flip ? x : y;
    const cmp = compareWholeNumbers(a, b);
    return {
      id: `g4u4-${idx}`,
      unitLabel: 'Grade 4 · Unit 4 · Compare Multi-Digit Wholes',
      standard: '4.NBT.A.2',
      prompt: `Compare: ${cmp.aFormatted} ___ ${cmp.bFormatted}`,
      hint: 'Compare digits left to right starting from the greatest place-value column until two digits differ.',
      inputKind: 'choice',
      choices: ['<', '=', '>'],
      expectedDisplay: cmp.relation,
      checkAnswer: (raw) => {
        const guess = raw.trim();
        if (guess !== '<' && guess !== '=' && guess !== '>') {
          return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
        }
        if (guess === cmp.relation) return { ok: true, feedback: cmp.explanation };
        return {
          ok: false,
          feedback: `Line up both numbers by place value and compare left to right starting at the ${cmp.decidingPlaceLabel ?? 'greatest'} place.`,
        };
      },
    };
  }

  if (mode === 1) {
    const item = pick(rng, [
      { value: 47682, roundTo: 1000 as RoundPlace },
      { value: 384500, roundTo: 10000 as RoundPlace },
      { value: 964200, roundTo: 100000 as RoundPlace },
      { value: 72489, roundTo: 100 as RoundPlace },
      { value: 158390, roundTo: 10000 as RoundPlace },
      { value: 49512, roundTo: 1000 as RoundPlace },
      { value: 643815, roundTo: 100000 as RoundPlace },
      { value: 8247, roundTo: 10 as RoundPlace },
    ]);
    const res = roundWholeNumber(item.value, item.roundTo);
    return {
      id: `g4u4-${idx}`,
      unitLabel: 'Grade 4 · Unit 4 · Round Multi-Digit Wholes',
      standard: '4.NBT.A.3',
      prompt: `Round ${res.formatted} to the nearest ${formatWholeComma(item.roundTo)}.`,
      hint: `Check the ${res.deciderPlaceLabel} digit (5 or more rounds up), and keep all trailing place-value zeros.`,
      inputKind: 'number',
      placeholder: 'rounded #',
      expectedDisplay: res.roundedFormatted,
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a valid whole number.' };
        if (n === res.rounded) return { ok: true, feedback: res.explanation };
        const expectedPrefix = Math.floor(res.rounded / res.roundTo);
        const lowerPrefix = Math.floor(res.lower / res.roundTo);
        if (n > 0 && (n === expectedPrefix || n === lowerPrefix)) {
          return {
            ok: false,
            feedback: `Don't drop the trailing zeros! Rounding to the nearest ${formatWholeComma(res.roundTo)} keeps place-value zeros all the way to Ones.`,
          };
        }
        const opposite = res.direction === 'up' ? res.lower : res.upper;
        if (n === opposite) {
          return {
            ok: false,
            feedback:
              res.direction === 'up'
                ? `Close! The ${res.deciderPlaceLabel} digit is ${res.deciderDigit} (5 or more), so round UP to the greater benchmark.`
                : `Close! The ${res.deciderPlaceLabel} digit is ${res.deciderDigit} (less than 5), so round DOWN to the lesser benchmark.`,
          };
        }
        return {
          ok: false,
          feedback: `Find which two multiples of ${formatWholeComma(res.roundTo)} surround ${res.formatted} and check the ${res.deciderPlaceLabel} digit.`,
        };
      },
    };
  }

  if (rng() < 0.5) {
    const [t, h] = pick(rng, [
      [3, 45],
      [3, 27],
      [4, 15],
      [6, 8],
      [2, 49],
      [5, 34],
      [7, 19],
      [1, 82],
      [8, 12],
    ]);
    const sum = addTenthsAndHundredths(t, h);
    return {
      id: `g4u4-${idx}`,
      unitLabel: 'Grade 4 · Unit 4 · Tenths + Hundredths',
      standard: '4.NF.C.5–6',
      prompt: `Add: ${t}/10 + ${h}/100 = ? (write as a decimal like 0.xx)`,
      hint: `First convert ${t}/10 into hundredths (${t * 10}/100), then add ${h}/100 and write the total as a decimal.`,
      inputKind: 'decimal',
      placeholder: '0.00',
      expectedDisplay: sum.decimalStr,
      checkAnswer: (raw) => {
        const parsed = parseHundredthsDecimal(raw);
        if (!parsed.valid) {
          return { ok: false, feedback: parsed.error ?? 'Enter a decimal up to hundredths.' };
        }
        if (hundredthsEqual(raw, sum.decimalStr)) {
          return { ok: true, feedback: sum.explanation };
        }
        if (parsed.scaledHundredths === t + h) {
          return {
            ok: false,
            feedback: `Watch out! You added ${t} + ${h} before making the denominators match. Convert ${t}/10 into ${t * 10}/100 first, then add ${h}/100.`,
          };
        }
        return {
          ok: false,
          feedback: `Convert ${t}/10 into ${t * 10}/100 on a 10×10 grid, then add ${h} more hundredths and write as a decimal.`,
        };
      },
    };
  }

  const [pa, pb] = pick(rng, DECIMAL_PAIR_PRESETS);
  const flip = rng() < 0.5;
  const a = flip ? pb : pa;
  const b = flip ? pa : pb;
  const cmp = compareHundredthsDecimals(a, b);
  return {
    id: `g4u4-${idx}`,
    unitLabel: 'Grade 4 · Unit 4 · Compare Decimals',
    standard: '4.NF.C.7',
    prompt: `Compare: ${cmp.aRaw} ___ ${cmp.bRaw}`,
    hint: 'Compare place by place (Ones, Tenths, Hundredths) or rewrite tenths with a trailing 0 in hundredths.',
    inputKind: 'choice',
    choices: ['<', '=', '>'],
    expectedDisplay: cmp.relation,
    checkAnswer: (raw) => {
      const guess = raw.trim();
      if (guess !== '<' && guess !== '=' && guess !== '>') {
        return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
      }
      const fb = getHundredthsCompareFeedback(cmp, guess);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

function buildG4Unit5(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const prob = generateComparisonProblem(rng);
    return {
      id: `g4u5-${idx}`,
      unitLabel: 'Grade 4 · Unit 5 · Multiplicative Comparison',
      standard: '4.OA.A.1–2',
      prompt: prob.storyPrompt,
      hint:
        prob.unknown === 'total'
          ? '"Times as many" means equal groups — multiply instead of adding.'
          : 'Write a multiplication or division equation for the equal groups to find the missing value.',
      inputKind: 'number',
      placeholder: 'answer',
      expectedDisplay: String(prob.expected),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null || n < 1) return { ok: false, feedback: 'Enter a whole number greater than or equal to 1.' };
        if (n === prob.expected) {
          return {
            ok: true,
            feedback: checkMultiplicativeComparisonGuess(prob.base, prob.times, prob.unknown, n).message,
          };
        }
        const fb = checkMultiplicativeComparisonGuess(prob.base, prob.times, prob.unknown, n);
        if (fb.kind === 'additive-trap') {
          return {
            ok: false,
            feedback:
              prob.unknown === 'total'
                ? 'Watch out for the additive trap! "Times as many" means equal groups — multiply instead of adding!'
                : 'Watch out for the additive trap! Use multiplication or division rather than subtracting.',
          };
        }
        return {
          ok: false,
          feedback: 'Use a bar diagram to model the equal groups and connect multiplication with division.',
        };
      },
    };
  }

  const category = rng() < 0.5 ? 'metric' : 'customary';
  const prob = generateConversionProblem(category, rng, true);
  return {
    id: `g4u5-${idx}`,
    unitLabel: 'Grade 4 · Unit 5 · Unit Conversions',
    standard: '4.MD.A.1–2',
    prompt: prob.prompt,
    hint: `1 ${prob.spec.fromUnit} = ${prob.spec.factor} ${prob.spec.toUnit}. Larger units split into MORE smaller units, so multiply!`,
    inputKind: 'number',
    placeholder: prob.spec.toUnit,
    expectedDisplay: String(prob.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number greater than or equal to 0.' };
      const fb = checkConversionGuess(prob.convId, prob.major, prob.minor, n);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'mixed-concat') {
        return {
          ok: false,
          feedback: `Watch out! Don't glue ${prob.major} and ${prob.minor} together. Convert ${prob.major} ${prob.spec.fromUnit} first, then add ${prob.minor} ${prob.spec.toUnit}.`,
        };
      }
      if (fb.kind === 'forgot-minor') {
        return {
          ok: false,
          feedback: `Close! You converted ${prob.major} ${prob.spec.fromUnit}, now don't forget to add the extra ${prob.minor} ${prob.spec.toUnit}!`,
        };
      }
      if (fb.kind === 'wrong-base10') {
        return {
          ok: false,
          feedback: `Check the conversion rule: 1 ${prob.spec.fromUnit} = ${prob.spec.factor} ${prob.spec.toUnit} (multiply by ${prob.spec.factor}).`,
        };
      }
      if (fb.kind === 'divided-or-unchanged') {
        return {
          ok: false,
          feedback: `Larger units (${prob.spec.fromUnit}) split into MORE smaller units (${prob.spec.toUnit}), so multiply by ${prob.spec.factor} instead of dividing.`,
        };
      }
      return {
        ok: false,
        feedback: `Multiply ${prob.major} × ${prob.spec.factor}${prob.minor > 0 ? `, then add ${prob.minor}` : ''}.`,
      };
    },
  };
}

function buildG4Unit6(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const sol =
      rng() < 0.5
        ? (() => {
            const { a, b } = generateMultiply1dProblem('mixed', rng);
            return solveMultiply1d(a, b);
          })()
        : (() => {
            const { a, b } = generateMultiply2dProblem(rng);
            return solveMultiply2d(a, b);
          })();
    return {
      id: `g4u6-${idx}`,
      unitLabel: 'Grade 4 · Unit 6 · Multi-Digit Multiplication',
      standard: '4.NBT.B.5',
      prompt: `Multiply: ${formatInt(sol.a)} × ${sol.b} = ?`,
      hint: 'Break each factor by place value into an area model, find all partial products, and add them carefully.',
      inputKind: 'number',
      placeholder: 'product',
      expectedDisplay: formatInt(sol.product),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the product.' };
        if (n === sol.product) return { ok: true, feedback: `Exact! ${sol.sumEquation}.` };
        if (n > 0) {
          let scaled = n;
          while (scaled < sol.product) scaled *= 10;
          if (scaled === sol.product) {
            return {
              ok: false,
              feedback: 'Watch your place-value zeros! Double-check how many trailing zeros each partial product needs.',
            };
          }
          let scaledExp = sol.product;
          while (scaledExp < n) scaledExp *= 10;
          if (scaledExp === n) {
            return {
              ok: false,
              feedback: 'Too many zeros! Check the place-value zeros on each partial product.',
            };
          }
        }
        return {
          ok: false,
          feedback:
            n < sol.product
              ? 'Too small — check each partial product by place value and line up your addition.'
              : 'Too big — check each partial product and your place-value zeros.',
        };
      },
    };
  }

  const { dividend, divisor } = generateDivide1dProblem(
    { digits: '4', remainderMode: 'exact' },
    rng
  );
  const sol = solveDivide1d(dividend, divisor);
  return {
    id: `g4u6-${idx}`,
    unitLabel: 'Grade 4 · Unit 6 · 4-Digit Division',
    standard: '4.NBT.B.6',
    prompt: `Divide: ${formatInt(dividend)} ÷ ${divisor} = ?`,
    hint: `Work left to right through Thousands, Hundreds, Tens, and Ones — write 0 whenever a box is smaller than ${divisor}!`,
    inputKind: 'number',
    placeholder: 'quotient',
    expectedDisplay: formatInt(sol.quotient),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number for the quotient.' };
      const fb = getDivisionSprintFeedback(sol, n, 0);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

function buildG4Unit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    if (rng() < 0.5) {
      const deg = pick(rng, [25, 35, 45, 75, 90, 105, 125, 135, 160, 180]);
      const cls = classifyAngle(deg);
      const expected = cls.charAt(0).toUpperCase() + cls.slice(1);
      return {
        id: `g4u7-${idx}`,
        unitLabel: 'Grade 4 · Unit 7 · Classify Angles',
        standard: '4.G.A.1',
        prompt: `An angle measures ${deg}°. Classify it.`,
        hint: `Compare ${deg}° to a 90° square corner and a 180° flat line.`,
        inputKind: 'choice',
        choices: ['Acute', 'Right', 'Obtuse', 'Straight'],
        expectedDisplay: expected,
        checkAnswer: (raw) => {
          const guess = raw.trim();
          if (guess === expected) {
            return { ok: true, feedback: `Correct! ${deg}° is ${expected.toLowerCase()}.` };
          }
          return {
            ok: false,
            feedback: `Compare ${deg}° against 90° (square corner) and 180° (flat line): less than 90° is smaller than a corner, 90° is a square corner, between 90° and 180° is wider than a corner, and 180° is a flat line.`,
          };
        },
      };
    }

    const turn = pick(rng, [
      { label: '1/4', deg: 90 },
      { label: '1/2', deg: 180 },
      { label: '3/4', deg: 270 },
      { label: '1/6', deg: 60 },
      { label: '1/3', deg: 120 },
      { label: '1/12', deg: 30 },
      { label: '1/8', deg: 45 },
    ]);
    return {
      id: `g4u7-${idx}`,
      unitLabel: 'Grade 4 · Unit 7 · Circle Angle Turns',
      standard: '4.MD.C.5',
      prompt: `An angle turns through ${turn.label} of a full circle (360°). How many degrees is that?`,
      hint: `Divide a full circle by the denominator of ${turn.label}, then multiply by the numerator.`,
      inputKind: 'number',
      placeholder: 'degrees',
      expectedDisplay: String(turn.deg),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole-number degree measure.' };
        if (n === turn.deg) {
          return { ok: true, feedback: `Spot on! ${turn.label} of 360° = ${turn.deg}°.` };
        }
        return {
          ok: false,
          feedback: `Split a full circle into equal parts matching the denominator of ${turn.label}.`,
        };
      },
    };
  }

  if (mode === 1) {
    const context = pick(rng, ['right-90', 'straight-180', 'custom'] as const);
    const partA =
      context === 'right-90'
        ? randInt(rng, 3, 14) * 5
        : context === 'straight-180'
          ? randInt(rng, 5, 28) * 5
          : randInt(rng, 4, 14) * 5;
    const partB = randInt(rng, 5, 16) * 5;
    const unknown: 'partA' | 'partB' = rng() < 0.5 ? 'partA' : 'partB';
    const solved = solveAngleSum({ partA, partB, unknown, context });
    const known = unknown === 'partA' ? solved.partB : solved.partA;
    const prompt =
      solved.context === 'right-90'
        ? `Two adjacent angles form a 90° right angle. One angle measures ${known}°. Find the missing angle in degrees.`
        : solved.context === 'straight-180'
          ? `Two adjacent angles form a 180° straight line. One angle measures ${known}°. Find the missing angle in degrees.`
          : `Two adjacent angles combine to ${solved.total}°. One angle measures ${known}°. Find the missing angle in degrees.`;

    return {
      id: `g4u7-${idx}`,
      unitLabel: 'Grade 4 · Unit 7 · Additive Angle Sums',
      standard: '4.MD.C.7',
      prompt,
      hint: 'Both adjacent angles add up to the whole angle. Subtract the given angle part from the whole.',
      inputKind: 'number',
      placeholder: 'degrees',
      expectedDisplay: String(solved.missingValue),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null || n <= 0 || n > 360) {
          return { ok: false, feedback: 'Enter a whole-number angle measure greater than 0°.' };
        }
        if (n === solved.missingValue) {
          return {
            ok: true,
            feedback: getAngleSumFeedback({
              total: solved.total,
              known,
              expected: solved.missingValue,
              guess: n,
              unknown,
            }).message,
          };
        }
        if (n === solved.total + known) {
          return {
            ok: false,
            feedback: 'You added the two angles instead of subtracting! Subtract the given part from the whole angle.',
          };
        }
        return {
          ok: false,
          feedback: 'Subtract the known angle part from the combined whole angle to find the missing part.',
        };
      },
    };
  }

  const symmetryShapes = G4_SHAPES.filter((s) =>
    [
      'square',
      'rectangle',
      'rhombus',
      'equilateral-triangle',
      'trapezoid',
      'scalene-triangle',
      'parallelogram',
      'regular-hexagon',
    ].includes(s.id)
  );
  const shape = pick(rng, symmetryShapes);
  return {
    id: `g4u7-${idx}`,
    unitLabel: 'Grade 4 · Unit 7 · Lines of Symmetry',
    standard: '4.G.A.3',
    prompt: `How many lines of symmetry does a ${shape.name} have?`,
    hint: `Imagine folding the ${shape.name.toLowerCase()} in half so both sides match corner-to-corner and edge-to-edge. Watch out for diagonals on non-square rectangles!`,
    inputKind: 'number',
    placeholder: 'lines',
    expectedDisplay: String(shape.symmetryCount),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null || n < 0 || n > 12) {
        return { ok: false, feedback: 'Enter a whole number of lines of symmetry (0 or more).' };
      }
      const fb = getShapeSymmetryFeedback(shape.id, n);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'rectangle-diagonal-trap') {
        return {
          ok: false,
          feedback:
            'Watch out for the rectangle diagonal trap! A non-square rectangle only folds evenly across its midlines — diagonals leave corners sticking out.',
        };
      }
      if (fb.kind === 'parallelogram-trap') {
        return {
          ok: false,
          feedback:
            'Careful! Even though opposite sides are equal, a slanted parallelogram does not match corner-to-corner along midlines or diagonals.',
        };
      }
      if (fb.kind === 'rhombus-trap') {
        return {
          ok: false,
          feedback:
            'Try folding a non-square rhombus along its diagonals vs. its side midlines — only the diagonal folds align!',
        };
      }
      return {
        ok: false,
        feedback: `Count how many fold lines make both halves of a ${shape.name.toLowerCase()} match edge-to-edge.`,
      };
    },
  };
}

type SingleTopic = Exclude<ExitTicketTopic, 'mixed' | 'g3-mixed' | 'g4-mixed'>;

const UNIT_BUILDERS: Record<SingleTopic, (rng: () => number, idx: number) => ExitTicketQuestion> = {
  'g3-unit-1': buildG3Unit1,
  'g3-unit-2': buildG3Unit2,
  'g3-unit-3': buildG3Unit3,
  'g3-unit-4': buildG3Unit4,
  'g3-unit-5': buildG3Unit5,
  'g3-unit-6': buildG3Unit6,
  'g3-unit-7': buildG3Unit7,
  'g4-unit-1': buildG4Unit1,
  'g4-unit-2': buildG4Unit2,
  'g4-unit-3': buildG4Unit3,
  'g4-unit-4': buildG4Unit4,
  'g4-unit-5': buildG4Unit5,
  'g4-unit-6': buildG4Unit6,
  'g4-unit-7': buildG4Unit7,
  'unit-1': buildUnit1,
  'unit-2': buildUnit2,
  'unit-3': buildUnit3,
  'unit-4': buildUnit4,
  'unit-5': buildUnit5,
  'unit-6': buildUnit6,
  'unit-7': buildUnit7,
};

function shuffleInPlace<T>(arr: T[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

export function generateExitTicket(
  topic: ExitTicketTopic,
  count: number,
  seed: number
): ExitTicketQuestion[] {
  const safeCount = Number.isFinite(count) ? Math.max(1, Math.min(20, Math.floor(count))) : 5;
  const rng = mulberry32(seed);
  const results: ExitTicketQuestion[] = [];
  const usedPrompts = new Set<string>();

  const spiralOrder: SingleTopic[] =
    topic === 'g3-mixed'
      ? ['g3-unit-1', 'g3-unit-2', 'g3-unit-3', 'g3-unit-4', 'g3-unit-5', 'g3-unit-6', 'g3-unit-7']
      : topic === 'g4-mixed'
        ? ['g4-unit-1', 'g4-unit-2', 'g4-unit-3', 'g4-unit-4', 'g4-unit-5', 'g4-unit-6', 'g4-unit-7']
        : ['unit-1', 'unit-2', 'unit-3', 'unit-4', 'unit-5', 'unit-6', 'unit-7'];

  const isMixed = topic === 'mixed' || topic === 'g3-mixed' || topic === 'g4-mixed';
  if (isMixed) {
    shuffleInPlace(spiralOrder, rng);
  }

  for (let i = 0; i < safeCount; i++) {
    const unitKey: SingleTopic = isMixed ? spiralOrder[i % spiralOrder.length] : topic;
    let q = UNIT_BUILDERS[unitKey](rng, i);
    for (let attempt = 0; attempt < 24 && usedPrompts.has(q.prompt); attempt++) {
      q = UNIT_BUILDERS[unitKey](rng, i + attempt + 1);
    }
    usedPrompts.add(q.prompt);
    results.push(q);
  }

  return results;
}
