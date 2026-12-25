import {
  formatFraction,
  formatMixed,
  fractionsEqual,
  gcd,
  lcm,
  parseFractionInput,
  simplifyFraction,
  toMixedNumber,
  type Fraction,
  type MixedNumber,
} from './fractions.ts';

export type UnlikeOp = 'add' | 'sub';

export interface MixedOperand {
  whole: number;
  num: number;
  den: number;
}

export interface UnlikeValidationResult {
  valid: boolean;
  a?: MixedOperand;
  b?: MixedOperand;
  error?: string;
}

export type UnlikeStepPhase = 'lcd' | 'convertA' | 'convertB' | 'borrow' | 'combine';

export interface UnlikeStep {
  phase: UnlikeStepPhase;
  label: string;
  promptTitle: string;
  promptTip: string;
  narration: string;
  expectedValue: number;
}

export interface UnlikeFractionSolution {
  op: UnlikeOp;
  a: MixedOperand;
  b: MixedOperand;
  aLabel: string;
  bLabel: string;
  equationLabel: string;
  lcd: number;
  aScale: number;
  bScale: number;
  aEquivNum: number;
  bEquivNum: number;
  needsBorrow: boolean;
  aAfterBorrowWhole: number;
  aAfterBorrowNum: number;
  rawWholeResult: number;
  rawFracNumResult: number;
  needsCarry: boolean;
  combinedImproper: Fraction;
  simplified: Fraction;
  mixedResult: MixedNumber;
  formattedAnswer: string;
  narration: string;
  steps: UnlikeStep[];
}

export interface UnlikePreset {
  id: string;
  label: string;
  tag: string;
  op: UnlikeOp;
  a: MixedOperand;
  b: MixedOperand;
}

export interface UnlikeWordProblem {
  id: string;
  title: string;
  story: string;
  op: UnlikeOp;
  a: MixedOperand;
  b: MixedOperand;
  unitLabel: string;
}

export interface UnlikeUserAttempt {
  whole?: number;
  num?: number;
  den?: number;
  fraction?: Fraction | null;
  rawText?: string;
  stepValue?: number | null;
}

export const UNLIKE_DENOMINATOR_POOL = [2, 3, 4, 5, 6, 8, 10, 12] as const;

export const UNLIKE_PRESETS: UnlikePreset[] = [
  {
    id: 'half-plus-third',
    label: '1/2 + 1/3',
    tag: 'Classic LCD',
    op: 'add',
    a: { whole: 0, num: 1, den: 2 },
    b: { whole: 0, num: 1, den: 3 },
  },
  {
    id: 'two-thirds-plus-three-fourths',
    label: '2/3 + 3/4',
    tag: 'Carry > 1',
    op: 'add',
    a: { whole: 0, num: 2, den: 3 },
    b: { whole: 0, num: 3, den: 4 },
  },
  {
    id: 'three-fourths-minus-one-third',
    label: '3/4 − 1/3',
    tag: 'Subtract',
    op: 'sub',
    a: { whole: 0, num: 3, den: 4 },
    b: { whole: 0, num: 1, den: 3 },
  },
  {
    id: 'mixed-add-carry',
    label: '1 2/3 + 1 3/4',
    tag: 'Mixed Carry',
    op: 'add',
    a: { whole: 1, num: 2, den: 3 },
    b: { whole: 1, num: 3, den: 4 },
  },
  {
    id: 'mixed-sub-borrow',
    label: '3 1/4 − 1 2/3',
    tag: 'Mixed Borrow',
    op: 'sub',
    a: { whole: 3, num: 1, den: 4 },
    b: { whole: 1, num: 2, den: 3 },
  },
  {
    id: 'five-sixths-minus-one-fourth',
    label: '5/6 − 1/4',
    tag: 'LCD 12',
    op: 'sub',
    a: { whole: 0, num: 5, den: 6 },
    b: { whole: 0, num: 1, den: 4 },
  },
];

export const UNLIKE_WORD_PROBLEMS: UnlikeWordProblem[] = [
  {
    id: 'trail-mix',
    title: 'Trail Mix Recipe',
    story: 'Maya mixes 1/2 cup of almonds with 1/3 cup of raisins for a hike. How many cups of trail mix does she have in all?',
    op: 'add',
    a: { whole: 0, num: 1, den: 2 },
    b: { whole: 0, num: 1, den: 3 },
    unitLabel: 'cup',
  },
  {
    id: 'ribbon-cut',
    title: 'Art Banner Ribbon',
    story: 'Leo has 3/4 yard of blue ribbon. He cuts off 1/3 yard for a poster border. How much ribbon is left?',
    op: 'sub',
    a: { whole: 0, num: 3, den: 4 },
    b: { whole: 0, num: 1, den: 3 },
    unitLabel: 'yard',
  },
  {
    id: 'weekend-walks',
    title: 'Weekend Walk',
    story: 'Sofia walks 1 2/3 miles on Saturday and 1 3/4 miles on Sunday. How many miles did she walk altogether?',
    op: 'add',
    a: { whole: 1, num: 2, den: 3 },
    b: { whole: 1, num: 3, den: 4 },
    unitLabel: 'miles',
  },
  {
    id: 'wood-board',
    title: 'Woodshop Shelf',
    story: 'A wooden board is 3 1/4 feet long. Carlos saws off a 1 2/3-foot piece for a birdhouse. How long is the remaining board?',
    op: 'sub',
    a: { whole: 3, num: 1, den: 4 },
    b: { whole: 1, num: 2, den: 3 },
    unitLabel: 'feet',
  },
];

export function formatDenomName(n: number): string {
  const named: Record<number, string> = {
    1: 'wholes',
    2: 'halves',
    3: 'thirds',
    4: 'fourths',
    5: 'fifths',
    6: 'sixths',
    7: 'sevenths',
    8: 'eighths',
    9: 'ninths',
    10: 'tenths',
    11: 'elevenths',
    12: 'twelfths',
  };
  if (named[n]) return named[n];
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}ths`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}sts`;
  if (mod10 === 2) return `${n}nds`;
  if (mod10 === 3) return `${n}rds`;
  return `${n}ths`;
}

function formatWholes(n: number): string {
  return `${n} ${n === 1 ? 'whole' : 'wholes'}`;
}

export function formatMixedOperand(m: MixedOperand): string {
  if (m.num === 0) return String(m.whole);
  if (m.whole === 0) return `${m.num}/${m.den}`;
  return `${m.whole} ${m.num}/${m.den}`;
}

export function mixedOperandToImproper(m: MixedOperand): Fraction {
  return { num: m.whole * m.den + m.num, den: m.den };
}

function validateSingleOperand(m: MixedOperand, label: string): string | null {
  if (!Number.isInteger(m.whole) || !Number.isInteger(m.num) || !Number.isInteger(m.den)) {
    return `${label} must use whole numbers only.`;
  }
  if (m.whole < 0 || m.whole > 9) {
    return `${label} whole part must be between 0 and 9.`;
  }
  if (m.den < 2 || m.den > 12) {
    return `${label} denominator must be between 2 and 12.`;
  }
  if (m.num < 1 || m.num >= m.den) {
    return `${label} numerator must be at least 1 and less than the denominator (${m.den}).`;
  }
  return null;
}

export function validateUnlikeProblem(op: UnlikeOp, a: MixedOperand, b: MixedOperand): UnlikeValidationResult {
  const errA = validateSingleOperand(a, 'First fraction');
  if (errA) return { valid: false, error: errA };

  const errB = validateSingleOperand(b, 'Second fraction');
  if (errB) return { valid: false, error: errB };

  if (a.den === b.den) {
    return {
      valid: false,
      error: 'Choose two different denominators so we can practice finding a common denominator.',
    };
  }

  if (op === 'sub') {
    const lhs = (a.whole * a.den + a.num) * b.den;
    const rhs = (b.whole * b.den + b.num) * a.den;
    if (lhs < rhs) {
      return {
        valid: false,
        error: 'For subtraction, make sure the first value is greater than or equal to the second value.',
      };
    }
  }

  return {
    valid: true,
    a: { whole: a.whole, num: a.num, den: a.den },
    b: { whole: b.whole, num: b.num, den: b.den },
  };
}

export function solveUnlikeFractions(op: UnlikeOp, a: MixedOperand, b: MixedOperand): UnlikeFractionSolution {
  const lcd = lcm(a.den, b.den);
  const aScale = lcd / a.den;
  const bScale = lcd / b.den;
  const aEquivNum = a.num * aScale;
  const bEquivNum = b.num * bScale;

  const needsBorrow = op === 'sub' && aEquivNum < bEquivNum;
  const aAfterBorrowWhole = needsBorrow ? a.whole - 1 : a.whole;
  const aAfterBorrowNum = needsBorrow ? aEquivNum + lcd : aEquivNum;

  const rawWholeResult = op === 'add' ? a.whole + b.whole : aAfterBorrowWhole - b.whole;
  const rawFracNumResult = op === 'add' ? aEquivNum + bEquivNum : aAfterBorrowNum - bEquivNum;
  const needsCarry = op === 'add' && rawFracNumResult >= lcd;

  const combinedImproper: Fraction = {
    num: rawWholeResult * lcd + rawFracNumResult,
    den: lcd,
  };
  const simplified = simplifyFraction(combinedImproper);
  const mixedResult = toMixedNumber(simplified);
  const formattedAnswer = formatMixed(simplified);

  const aLabel = formatMixedOperand(a);
  const bLabel = formatMixedOperand(b);
  const opSym = op === 'add' ? '+' : '−';
  const equationLabel = `${aLabel} ${opSym} ${bLabel}`;

  const rawFracSimplifiedGcd = gcd(rawFracNumResult, lcd);
  const wasReduced = rawFracSimplifiedGcd > 1 && simplified.den !== lcd;
  const rawCombinedStr =
    rawWholeResult > 0
      ? rawFracNumResult === 0
        ? String(rawWholeResult)
        : `${rawWholeResult} ${rawFracNumResult}/${lcd}`
      : `${rawFracNumResult}/${lcd}`;

  const lcdName = formatDenomName(lcd);
  const combineNarration =
    op === 'add'
      ? `Add the matching ${lcdName}: ${aEquivNum}/${lcd} + ${bEquivNum}/${lcd} = ${rawFracNumResult}/${lcd}${
          a.whole + b.whole > 0 ? ` (and ${a.whole} + ${b.whole} = ${formatWholes(a.whole + b.whole)} → ${rawCombinedStr})` : ''
        }${
          needsCarry
            ? `. Since ${rawFracNumResult}/${lcd} ≥ 1, regroup ${lcd}/${lcd} = 1 whole to get ${formattedAnswer}.`
            : wasReduced
              ? `, which simplifies to ${formattedAnswer}.`
              : `.`
        }`
      : `Subtract the matching ${lcdName}: ${aAfterBorrowNum}/${lcd} − ${bEquivNum}/${lcd} = ${rawFracNumResult}/${lcd}${
          aAfterBorrowWhole > 0 || b.whole > 0 ? ` (and ${aAfterBorrowWhole} − ${b.whole} = ${formatWholes(rawWholeResult)})` : ''
        }${wasReduced ? `, which simplifies to ${formattedAnswer}.` : rawCombinedStr !== formattedAnswer ? ` = ${formattedAnswer}.` : '.'}`;

  const steps: UnlikeStep[] = [
    {
      phase: 'lcd',
      label: 'Find LCD',
      promptTitle: `Find the Least Common Denominator (LCD) for ${a.den} and ${b.den}`,
      promptTip: `Skip-count by ${a.den} and ${b.den} until both lists share the same smallest number.`,
      narration: `${a.den} and ${b.den} cut the whole into different-sized pieces. Their least common denominator is ${lcd}.`,
      expectedValue: lcd,
    },
    {
      phase: 'convertA',
      label: 'Convert 1st',
      promptTitle: `Convert ${a.num}/${a.den} to an equivalent fraction out of ${lcd}`,
      promptTip: `Since ${a.den} × ${aScale} = ${lcd}, multiply the numerator ${a.num} by ${aScale}.`,
      narration: `Split each 1/${a.den} piece into ${aScale} equal parts: ${a.num}/${a.den} = ${aEquivNum}/${lcd}.`,
      expectedValue: aEquivNum,
    },
    {
      phase: 'convertB',
      label: 'Convert 2nd',
      promptTitle: `Convert ${b.num}/${b.den} to an equivalent fraction out of ${lcd}`,
      promptTip: `Since ${b.den} × ${bScale} = ${lcd}, multiply the numerator ${b.num} by ${bScale}.`,
      narration: `Split each 1/${b.den} piece into ${bScale} equal parts: ${b.num}/${b.den} = ${bEquivNum}/${lcd}.`,
      expectedValue: bEquivNum,
    },
  ];

  if (needsBorrow) {
    steps.push({
      phase: 'borrow',
      label: 'Borrow 1 Whole',
      promptTitle: `Regroup 1 whole from ${a.whole} into ${lcd}/${lcd}`,
      promptTip: `${aEquivNum}/${lcd} is smaller than ${bEquivNum}/${lcd}. Trade 1 whole (${lcd}/${lcd}) so ${a.whole} ${aEquivNum}/${lcd} becomes ${aAfterBorrowWhole} ?/${lcd}.`,
      narration: `Borrow 1 whole (${lcd}/${lcd}) from ${a.whole}: ${a.whole} ${aEquivNum}/${lcd} becomes ${aAfterBorrowWhole} ${aAfterBorrowNum}/${lcd}.`,
      expectedValue: aAfterBorrowNum,
    });
  }

  const addWholeClause =
    a.whole + b.whole > 0
      ? ` and ${a.whole} + ${b.whole} whole${a.whole + b.whole === 1 ? '' : 's'}`
      : '';
  const addTail =
    needsCarry && wasReduced
      ? ' Then regroup into wholes and simplify.'
      : needsCarry
        ? ' Then regroup into wholes.'
        : wasReduced
          ? ' Then simplify the fraction.'
          : ' The result is already in simplest form.';
  const subWholeClause =
    aAfterBorrowWhole > 0 || b.whole > 0
      ? ` and ${aAfterBorrowWhole} − ${b.whole} whole${aAfterBorrowWhole - b.whole === 1 ? '' : 's'}`
      : '';
  const subTail = wasReduced
    ? ' Then simplify the fraction.'
    : ' The result is already in simplest form.';

  const combineTip =
    op === 'add'
      ? `Add ${aEquivNum}/${lcd} + ${bEquivNum}/${lcd}${addWholeClause}.${addTail}`
      : `Subtract ${bEquivNum}/${lcd} from ${aAfterBorrowNum}/${lcd}${subWholeClause}.${subTail}`;

  const combineLabel =
    op === 'add'
      ? needsCarry || wasReduced
        ? 'Add & Simplify'
        : 'Add Fractions'
      : wasReduced
        ? 'Subtract & Simplify'
        : 'Subtract Fractions';

  steps.push({
    phase: 'combine',
    label: combineLabel,
    promptTitle: op === 'add' ? 'Add the equivalent fractions' : 'Subtract the equivalent fractions',
    promptTip: combineTip,
    narration: combineNarration,
    expectedValue: simplified.num,
  });

  const improperStr = formatFraction(combinedImproper, false);
  const fullNarration = `${equationLabel}: Use LCD ${lcd} → ${
    a.whole > 0 ? `${a.whole} ` : ''
  }${aEquivNum}/${lcd} ${opSym} ${b.whole > 0 ? `${b.whole} ` : ''}${bEquivNum}/${lcd}${
    needsBorrow ? ` → borrow 1 whole to get ${aAfterBorrowWhole} ${aAfterBorrowNum}/${lcd} − ${b.whole > 0 ? `${b.whole} ` : ''}${bEquivNum}/${lcd}` : ''
  } = ${formattedAnswer}${improperStr !== formattedAnswer && mixedResult.whole > 0 ? ` (${improperStr})` : ''}.`;

  return {
    op,
    a,
    b,
    aLabel,
    bLabel,
    equationLabel,
    lcd,
    aScale,
    bScale,
    aEquivNum,
    bEquivNum,
    needsBorrow,
    aAfterBorrowWhole,
    aAfterBorrowNum,
    rawWholeResult,
    rawFracNumResult,
    needsCarry,
    combinedImproper,
    simplified,
    mixedResult,
    formattedAnswer,
    narration: fullNarration,
    steps,
  };
}

export function makeUnlikeProblemKey(op: UnlikeOp, a: MixedOperand, b: MixedOperand): string {
  return `${op}:${a.whole}:${a.num}/${a.den}:${b.whole}:${b.num}/${b.den}`;
}

export function generateRandomUnlikeProblem(
  filter: 'proper' | 'mixed' | 'all' = 'all',
  prevKey?: string
): { key: string; op: UnlikeOp; a: MixedOperand; b: MixedOperand } {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const op: UnlikeOp = Math.random() < 0.55 ? 'add' : 'sub';
    const d1 = UNLIKE_DENOMINATOR_POOL[Math.floor(Math.random() * UNLIKE_DENOMINATOR_POOL.length)];
    const validD2Pool = UNLIKE_DENOMINATOR_POOL.filter((d) => d !== d1 && lcm(d1, d) <= 36);
    const d2 = validD2Pool[Math.floor(Math.random() * validD2Pool.length)];
    const n1 = 1 + Math.floor(Math.random() * (d1 - 1));
    const n2 = 1 + Math.floor(Math.random() * (d2 - 1));

    const useMixed = filter === 'mixed' ? true : filter === 'proper' ? false : Math.random() < 0.5;
    let w1 = 0;
    let w2 = 0;
    if (useMixed) {
      w1 = 1 + Math.floor(Math.random() * 4);
      w2 = 1 + Math.floor(Math.random() * 3);
    }

    let a: MixedOperand = { whole: w1, num: n1, den: d1 };
    let b: MixedOperand = { whole: w2, num: n2, den: d2 };

    if (op === 'sub') {
      const lhs = (a.whole * a.den + a.num) * b.den;
      const rhs = (b.whole * b.den + b.num) * a.den;
      if (lhs < rhs) {
        const tmp = a;
        a = b;
        b = tmp;
      }
      // Avoid trivial 0 result when possible
      if (lhs === rhs) continue;
    }

    const check = validateUnlikeProblem(op, a, b);
    if (!check.valid) continue;

    const key = makeUnlikeProblemKey(op, a, b);
    if (key === prevKey && attempt < 70) continue;

    return { key, op, a, b };
  }

  // Deterministic fallback
  const fallback = filter === 'mixed' ? UNLIKE_PRESETS[4] : UNLIKE_PRESETS[0];
  return {
    key: makeUnlikeProblemKey(fallback.op, fallback.a, fallback.b),
    op: fallback.op,
    a: { ...fallback.a },
    b: { ...fallback.b },
  };
}

export function isUnsimplifiedOrImproper(sol: UnlikeFractionSolution, userFrac: Fraction, rawWhole = 0): boolean {
  if (!fractionsEqual(userFrac, sol.simplified)) return false;
  if (userFrac.den !== sol.simplified.den || gcd(Math.abs(userFrac.num), userFrac.den) > 1) return true;
  if (sol.mixedResult.whole > 0 && rawWhole === 0 && userFrac.num >= userFrac.den) return true;
  return false;
}

function isFractionInput(val: unknown): val is Fraction {
  return (
    typeof val === 'object' &&
    val !== null &&
    'num' in val &&
    'den' in val &&
    !('whole' in val) &&
    !('stepValue' in val) &&
    !('fraction' in val) &&
    !('rawText' in val)
  );
}

function extractCombineFraction(
  attempt: UnlikeUserAttempt | Fraction | number | null
): { frac: Fraction | null; rawWhole: number } {
  if (attempt === null || typeof attempt === 'number') {
    return { frac: null, rawWhole: 0 };
  }
  if (isFractionInput(attempt)) {
    return { frac: attempt.den > 0 ? attempt : null, rawWhole: 0 };
  }
  if (attempt.fraction !== undefined) {
    return {
      frac: attempt.fraction && attempt.fraction.den > 0 ? attempt.fraction : null,
      rawWhole: attempt.whole ?? 0,
    };
  }
  if (attempt.rawText !== undefined) {
    const parsed = parseFractionInput(attempt.rawText);
    return { frac: parsed && parsed.den > 0 ? parsed : null, rawWhole: 0 };
  }
  if (attempt.num !== undefined && attempt.den !== undefined && attempt.den > 0) {
    const rawWhole = attempt.whole ?? 0;
    return {
      frac: { num: rawWhole * attempt.den + attempt.num, den: attempt.den },
      rawWhole,
    };
  }
  return { frac: null, rawWhole: attempt.whole ?? 0 };
}

function extractStepInteger(attempt: UnlikeUserAttempt | Fraction | number | null): number | null {
  if (attempt === null) return null;
  if (typeof attempt === 'number') return Number.isInteger(attempt) ? attempt : null;
  if (isFractionInput(attempt)) return Number.isInteger(attempt.num) ? attempt.num : null;
  if (attempt.stepValue !== undefined && attempt.stepValue !== null) {
    return Number.isInteger(attempt.stepValue) ? attempt.stepValue : null;
  }
  if (attempt.num !== undefined && Number.isInteger(attempt.num)) return attempt.num;
  if (attempt.den !== undefined && Number.isInteger(attempt.den)) return attempt.den;
  return null;
}

export function getUnlikeDiagnosticFeedback(
  sol: UnlikeFractionSolution,
  phase: UnlikeStepPhase,
  attempt: UnlikeUserAttempt | Fraction | number | null,
  options?: { requireSimplified?: boolean }
): string {
  if (phase === 'lcd') {
    const val = extractStepInteger(attempt);
    if (val === null) return 'Enter a whole number for the common denominator.';
    if (val === sol.lcd) return 'Exact match!';
    if (sol.op === 'add' && val === sol.a.den + sol.b.den) {
      return `Careful — do NOT add denominators (${sol.a.den} + ${sol.b.den} = ${val}). Find a common multiple that both ${sol.a.den} and ${sol.b.den} divide into evenly!`;
    }
    if (sol.op === 'sub' && Math.abs(sol.a.den - sol.b.den) > 0 && val === Math.abs(sol.a.den - sol.b.den)) {
      return `Careful — do NOT subtract denominators. Find a common multiple that both ${sol.a.den} and ${sol.b.den} divide into evenly!`;
    }
    if (val > 0 && val % sol.a.den === 0 && val % sol.b.den === 0) {
      return `${val} is a common multiple of ${sol.a.den} and ${sol.b.den}, so it works too — try finding an even smaller common multiple for the LCD!`;
    }
    return `List multiples of ${sol.a.den} and ${sol.b.den} and look for the smallest number that appears in both lists.`;
  }

  if (phase === 'convertA' || phase === 'convertB') {
    const orig = phase === 'convertA' ? sol.a : sol.b;
    const scale = phase === 'convertA' ? sol.aScale : sol.bScale;
    const equiv = phase === 'convertA' ? sol.aEquivNum : sol.bEquivNum;
    const val = extractStepInteger(attempt);

    if (val === null) return 'Enter the new numerator.';
    if (val === equiv) return 'Exact match!';
    if (val === orig.num) {
      return `Don't forget to multiply the numerator too! Since ${orig.den} × ${scale} = ${sol.lcd}, multiply ${orig.num} × ${scale} so the fraction stays the same size.`;
    }
    if (val === scale) {
      return `${scale} is the multiplier! Now multiply the numerator ${orig.num} × ${scale} to get the new numerator.`;
    }
    return `Multiply ${orig.num} × ${scale} so the numerator scales by the same factor as ${orig.den} × ${scale} = ${sol.lcd}.`;
  }

  if (phase === 'borrow') {
    const val = extractStepInteger(attempt);
    if (val === null) return 'Enter the regrouped numerator.';
    if (val === sol.aAfterBorrowNum) return 'Exact match!';
    if (val === sol.aEquivNum) {
      return `Trade 1 whole (${sol.lcd}/${sol.lcd}) from ${sol.a.whole} and add ${sol.lcd} to ${sol.aEquivNum} so we have enough ${formatDenomName(sol.lcd)} to subtract ${sol.bEquivNum}/${sol.lcd}.`;
    }
    if (val === sol.aEquivNum + 10) {
      return `Watch out — in fractions, 1 whole equals ${sol.lcd}/${sol.lcd} (not 10!). Add ${sol.lcd} to ${sol.aEquivNum}.`;
    }
    return `Borrow 1 whole = ${sol.lcd}/${sol.lcd} and add it to ${sol.aEquivNum}/${sol.lcd}: ${sol.aEquivNum} + ${sol.lcd}.`;
  }

  // phase === 'combine'
  const { frac: userFrac, rawWhole } = extractCombineFraction(attempt);
  if (!userFrac || userFrac.den <= 0) {
    return 'Enter a numerator and a denominator greater than 0.';
  }

  if (fractionsEqual(userFrac, sol.simplified)) {
    if (options?.requireSimplified && isUnsimplifiedOrImproper(sol, userFrac, rawWhole)) {
      return `Equivalent! Now simplify or regroup ${formatFraction(userFrac, false)} into simplest mixed-number form.`;
    }
    return 'Exact match!';
  }

  // 1. Straight-across denominator trap (proper, mixed, or improper)
  if (sol.op === 'add') {
    const sumDen = sol.a.den + sol.b.den;
    if (sumDen !== 0) {
      const aImp = mixedOperandToImproper(sol.a);
      const bImp = mixedOperandToImproper(sol.b);
      const candidates: Fraction[] = [
        { num: sol.a.num + sol.b.num, den: sumDen },
        { num: (sol.a.whole + sol.b.whole) * sumDen + (sol.a.num + sol.b.num), den: sumDen },
        { num: aImp.num + bImp.num, den: sumDen },
      ];
      if (
        candidates.some(
          (c) => (userFrac.num === c.num && userFrac.den === c.den) || fractionsEqual(userFrac, c)
        )
      ) {
        return `Careful — do NOT add denominators straight across (${sol.a.den} + ${sol.b.den} = ${sumDen})! Pieces of size 1/${sol.a.den} and 1/${sol.b.den} are different sizes. Split both fractions into ${formatDenomName(sol.lcd)} first.`;
      }
    }
  } else {
    const diffDen = Math.abs(sol.a.den - sol.b.den);
    const rawDiffDen = sol.a.den - sol.b.den;
    if (diffDen !== 0) {
      const numDiffAbs = Math.abs(sol.a.num - sol.b.num);
      const numDiffRaw = sol.a.num - sol.b.num;
      const wholeDiff = Math.max(0, sol.a.whole - sol.b.whole);
      const candidates: Fraction[] = [
        { num: numDiffAbs, den: diffDen },
        { num: wholeDiff * diffDen + numDiffAbs, den: diffDen },
      ];
      if (rawDiffDen > 0 && numDiffRaw >= 0) {
        candidates.push({ num: numDiffRaw, den: rawDiffDen });
        candidates.push({ num: wholeDiff * rawDiffDen + numDiffRaw, den: rawDiffDen });
      }
      if (
        candidates.some(
          (c) => (userFrac.num === c.num && userFrac.den === c.den) || fractionsEqual(userFrac, c)
        )
      ) {
        return `Careful — do NOT subtract denominators straight across! Convert both fractions into ${formatDenomName(sol.lcd)} first so every piece is the same size.`;
      }
    }
  }

  // 2. Forgot-to-scale-numerator trap
  const unscaledFracPart =
    sol.op === 'add' ? sol.a.num + sol.b.num : Math.abs(sol.a.num - sol.b.num);
  const unscaledWholePart =
    sol.op === 'add' ? sol.a.whole + sol.b.whole : Math.max(0, sol.a.whole - sol.b.whole);
  const unscaledCombined: Fraction = {
    num: unscaledWholePart * sol.lcd + unscaledFracPart,
    den: sol.lcd,
  };
  const unscaledOnly: Fraction = { num: unscaledFracPart, den: sol.lcd };
  if (
    (userFrac.den === sol.lcd &&
      (userFrac.num === unscaledCombined.num || userFrac.num === unscaledOnly.num)) ||
    fractionsEqual(userFrac, unscaledCombined) ||
    (unscaledWholePart > 0 && fractionsEqual(userFrac, unscaledOnly))
  ) {
    return `You found the common denominator ${sol.lcd}, but forgot to scale the numerators! Multiply top and bottom of ${sol.a.num}/${sol.a.den} by ${sol.aScale} and top and bottom of ${sol.b.num}/${sol.b.den} by ${sol.bScale} before combining.`;
  }

  // 3. Forgot-to-borrow / flipped fractional subtraction trap
  if (sol.needsBorrow) {
    const flippedFracNum = sol.bEquivNum - sol.aEquivNum;
    const unborrowedWhole = sol.a.whole - sol.b.whole;
    const flippedWithWholes: Fraction = {
      num: unborrowedWhole * sol.lcd + flippedFracNum,
      den: sol.lcd,
    };
    const flippedFracOnly: Fraction = { num: flippedFracNum, den: sol.lcd };
    const forgotDecrementWhole: Fraction = {
      num: (sol.rawWholeResult + 1) * sol.lcd + sol.rawFracNumResult,
      den: sol.lcd,
    };

    if (fractionsEqual(userFrac, forgotDecrementWhole)) {
      return `Close! After borrowing 1 whole (${sol.lcd}/${sol.lcd}) into the fraction, remember to lower ${sol.a.whole} to ${sol.aAfterBorrowWhole} before subtracting ${sol.b.whole}.`;
    }
    if (
      fractionsEqual(userFrac, flippedWithWholes) ||
      fractionsEqual(userFrac, flippedFracOnly)
    ) {
      return `Watch out — ${sol.aEquivNum}/${sol.lcd} is smaller than ${sol.bEquivNum}/${sol.lcd}, so don't flip them! Borrow 1 whole (${sol.lcd}/${sol.lcd}) from ${sol.a.whole} first.`;
    }
  }

  // 4. Carry reminder if mixed wholes weren't incremented
  if (sol.needsCarry) {
    const forgotCarryPlusOne: Fraction = {
      num: (sol.a.whole + sol.b.whole) * sol.lcd + (sol.rawFracNumResult - sol.lcd),
      den: sol.lcd,
    };
    if (
      fractionsEqual(userFrac, forgotCarryPlusOne) ||
      (rawWhole === sol.a.whole + sol.b.whole &&
        userFrac.den === sol.lcd &&
        userFrac.num > sol.simplified.num)
    ) {
      return `Almost! Your fraction sum is 1 whole or more — carry ${sol.lcd}/${sol.lcd} = 1 into the wholes.`;
    }
  }

  return `Not quite — double-check that both fractions share a common denominator, combine the numerators carefully${
    sol.needsBorrow
      ? ' (check if you need to borrow 1 whole!)'
      : sol.needsCarry
        ? ' (check if the fraction part is 1 whole or more!)'
        : ''
  }, and simplify.`;
}
